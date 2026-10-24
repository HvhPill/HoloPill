#pragma once
#include <d3d11.h>
#include <dxgi1_2.h>
#include <wrl/client.h>
#include <vector>
#include <cstring>
#pragma comment(lib,"d3d11.lib")
#pragma comment(lib,"dxgi.lib")
// Nonblocking desktop duplication: crop on GPU, read only a small region.
// Keep only the newest completed readback; never replay an older frame.
class RegionCapture {
 template<class T>using ComPtr=Microsoft::WRL::ComPtr<T>;
 ComPtr<ID3D11Device> device;ComPtr<ID3D11DeviceContext> context;ComPtr<IDXGIOutputDuplication> duplication;
 struct Slot{ComPtr<ID3D11Texture2D> texture;bool pending=false;unsigned long long sequence=0;};Slot slots[3];
 HMONITOR monitor=nullptr;int size=0;unsigned write=0;unsigned long long issued=0,displayed=0;ULONGLONG retry=0;
public:
 HRESULT error=S_OK;unsigned frames=0,waits=0;
 void Reset(){for(auto&slot:slots){slot.texture.Reset();slot.pending=false;}duplication.Reset();context.Reset();device.Reset();monitor=nullptr;size=0;write=0;issued=displayed=0;}
 bool Init(HMONITOR target,int n){Reset();Microsoft::WRL::ComPtr<IDXGIFactory1> factory;error=CreateDXGIFactory1(IID_PPV_ARGS(&factory));if(FAILED(error))return false;
  for(UINT a=0;;a++){ComPtr<IDXGIAdapter1> adapter;if(factory->EnumAdapters1(a,&adapter)==DXGI_ERROR_NOT_FOUND)break;for(UINT o=0;;o++){ComPtr<IDXGIOutput> output;if(adapter->EnumOutputs(o,&output)==DXGI_ERROR_NOT_FOUND)break;DXGI_OUTPUT_DESC desc{};output->GetDesc(&desc);if(desc.Monitor!=target)continue;
   if(desc.Rotation!=DXGI_MODE_ROTATION_IDENTITY&&desc.Rotation!=DXGI_MODE_ROTATION_UNSPECIFIED){error=E_NOTIMPL;return false;}
   error=D3D11CreateDevice(adapter.Get(),D3D_DRIVER_TYPE_UNKNOWN,nullptr,D3D11_CREATE_DEVICE_BGRA_SUPPORT,nullptr,0,D3D11_SDK_VERSION,&device,nullptr,&context);if(FAILED(error))return false;
   ComPtr<IDXGIOutput1> out;error=output.As(&out);if(FAILED(error))return false;error=out->DuplicateOutput(device.Get(),&duplication);if(FAILED(error))return false;
   D3D11_TEXTURE2D_DESC texture{};texture.Width=texture.Height=n;texture.MipLevels=texture.ArraySize=1;texture.Format=DXGI_FORMAT_B8G8R8A8_UNORM;texture.SampleDesc.Count=1;texture.Usage=D3D11_USAGE_STAGING;texture.CPUAccessFlags=D3D11_CPU_ACCESS_READ;
   for(auto&slot:slots){error=device->CreateTexture2D(&texture,nullptr,&slot.texture);if(FAILED(error))return false;}monitor=target;size=n;return true;
  }}error=DXGI_ERROR_NOT_FOUND;return false;
 }
 // Monotonic newest-ready selection is shared by the implementation and tests.
 static int Newest(const unsigned long long* sequence,const bool* eligible,int count){int best=-1;for(int i=0;i<count;i++)if(eligible[i]&&(best<0||sequence[i]>sequence[best]))best=i;return best;}
 // 1 = fresh ROI, 0 = no ready frame, -1 = unavailable. All calls are nonblocking.
 int Read(HMONITOR target,int n,std::vector<DWORD>&pixels){if(!duplication||target!=monitor||size!=n){pixels.clear();if(GetTickCount64()<retry)return -1;if(!Init(target,n)){retry=GetTickCount64()+2000;return -1;}}
  // Submit the newest desktop update before inspecting staging buffers.
  int freeSlot=-1;for(int i=0;i<3;i++)if(!slots[i].pending){freeSlot=i;break;}
  if(freeSlot>=0){DXGI_OUTDUPL_FRAME_INFO info{};ComPtr<IDXGIResource> resource;HRESULT hr=duplication->AcquireNextFrame(0,&info,&resource);
   if(SUCCEEDED(hr)){ComPtr<ID3D11Texture2D> desktop;hr=resource.As(&desktop);if(SUCCEEDED(hr)){D3D11_TEXTURE2D_DESC desc{};desktop->GetDesc(&desc);if(desc.Width>=UINT(n)&&desc.Height>=UINT(n)){UINT x=(desc.Width-n)/2,y=(desc.Height-n)/2;D3D11_BOX box{x,y,0,x+UINT(n),y+UINT(n),1};auto&next=slots[freeSlot];context->CopySubresourceRegion(next.texture.Get(),0,0,0,0,desktop.Get(),0,&box);next.pending=true;next.sequence=++issued;context->Flush();}else hr=E_INVALIDARG;}duplication->ReleaseFrame();if(FAILED(hr)){error=hr;Reset();retry=GetTickCount64()+2000;return -1;}}
   else if(hr!=DXGI_ERROR_WAIT_TIMEOUT){error=hr;Reset();retry=GetTickCount64()+2000;return -1;}
  }
  unsigned long long sequences[3];bool eligible[3];for(int i=0;i<3;i++){sequences[i]=slots[i].sequence;eligible[i]=slots[i].pending&&sequences[i]>displayed;}
  for(int attempt=0;attempt<3;attempt++){int index=Newest(sequences,eligible,3);if(index<0)break;eligible[index]=false;auto&slot=slots[index];D3D11_MAPPED_SUBRESOURCE mapped{};HRESULT hr=context->Map(slot.texture.Get(),0,D3D11_MAP_READ,D3D11_MAP_FLAG_DO_NOT_WAIT,&mapped);
   if(hr==DXGI_ERROR_WAS_STILL_DRAWING){waits++;continue;}if(FAILED(hr)){error=hr;Reset();retry=GetTickCount64()+2000;return -1;}
   pixels.resize(n*n);for(int y=0;y<n;y++)std::memcpy(pixels.data()+y*n,(BYTE*)mapped.pData+y*mapped.RowPitch,n*4);context->Unmap(slot.texture.Get(),0);displayed=slot.sequence;
   // Ordered GPU commands permit reuse of discarded staging slots.
   for(auto&old:slots)if(old.pending&&old.sequence<=displayed)old.pending=false;
   frames++;return 1;
  }return 0;
 }
};
