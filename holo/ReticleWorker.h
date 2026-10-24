#pragma once
#include <thread>
#include <mutex>
#include <atomic>
// Owns the overlay, D3D context and capture buffers on a dedicated thread.
// The UI publishes value snapshots; it never waits for capture or GPU initialization.
class ReticleWorker {
 std::mutex mutex;Settings config;bool enabled=false;std::thread thread;HANDLE quit=nullptr,wake=nullptr,timer=nullptr;
 std::atomic<HRESULT> lastError{S_OK};
 struct Buffers{HDC screen=nullptr,input=nullptr,output=nullptr;HBITMAP in=nullptr,out=nullptr,oldIn=nullptr,oldOut=nullptr;DWORD*source=nullptr,*result=nullptr;int n=0;
  ~Buffers(){Reset();}void Reset(){if(input){if(oldIn)SelectObject(input,oldIn);if(in)DeleteObject(in);DeleteDC(input);}if(output){if(oldOut)SelectObject(output,oldOut);if(out)DeleteObject(out);DeleteDC(output);}if(screen)ReleaseDC(nullptr,screen);screen=input=output=nullptr;in=out=oldIn=oldOut=nullptr;n=0;}
  bool Ensure(int size){if(n==size)return true;Reset();screen=GetDC(nullptr);input=CreateCompatibleDC(screen);output=CreateCompatibleDC(screen);BITMAPINFO info{};info.bmiHeader.biSize=sizeof(BITMAPINFOHEADER);info.bmiHeader.biWidth=size;info.bmiHeader.biHeight=-size;info.bmiHeader.biPlanes=1;info.bmiHeader.biBitCount=32;info.bmiHeader.biCompression=BI_RGB;in=CreateDIBSection(screen,&info,DIB_RGB_COLORS,(void**)&source,nullptr,0);out=CreateDIBSection(screen,&info,DIB_RGB_COLORS,(void**)&result,nullptr,0);if(!in||!out){Reset();return false;}oldIn=(HBITMAP)SelectObject(input,in);oldOut=(HBITMAP)SelectObject(output,out);n=size;return true;}};
 static COLORREF ColorNow(const Settings&s,ULONGLONG epoch){return AnimationColor(s,GetTickCount64()-epoch);}
 void Run(HINSTANCE instance){CoInitializeEx(nullptr,COINIT_MULTITHREADED);HWND overlay=CreateWindowExW(WS_EX_LAYERED|WS_EX_TRANSPARENT|WS_EX_TOPMOST|WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW,L"ChromaOverlay",L"",WS_POPUP,0,0,96,96,nullptr,nullptr,instance,nullptr);bool excluded=false;RegionCapture capture;Buffers buffers;std::vector<DWORD> pixels,last;int lastX=0,lastY=0,lastMode=-1,lastSize=0;HMONITOR lastMonitor=nullptr;ULONGLONG epoch=GetTickCount64();bool shown=false;COLORREF previousColor=0;int previousSource=-1,previousThreshold=-1;LARGE_INTEGER frequency;QueryPerformanceFrequency(&frequency);LONGLONG deadline=0;int scheduledHz=0,autoHz=60;HMONITOR rateMonitor=nullptr;ULONGLONG rateChecked=0;HANDLE events[]={quit,wake,timer};
  auto waitFrame=[&](int rate){LARGE_INTEGER now;QueryPerformanceCounter(&now);if(scheduledHz!=rate){deadline=0;scheduledHz=rate;}LONGLONG interval=std::max<LONGLONG>(1,frequency.QuadPart/rate);deadline=NextDeadline(deadline,now.QuadPart,interval);LONGLONG remaining=deadline-now.QuadPart;if(timer){LARGE_INTEGER due;due.QuadPart=-std::max<LONGLONG>(1,remaining*10000000/frequency.QuadPart);SetWaitableTimer(timer,&due,0,nullptr,nullptr,FALSE);WaitForMultipleObjects(3,events,FALSE,DWORD(1000/rate+10));}else WaitForMultipleObjects(2,events,FALSE,DWORD(std::max<LONGLONG>(1,(remaining*1000+frequency.QuadPart-1)/frequency.QuadPart)));};
  while(WaitForSingleObject(quit,0)!=WAIT_OBJECT_0){MSG message;while(PeekMessageW(&message,nullptr,0,0,PM_REMOVE)){TranslateMessage(&message);DispatchMessageW(&message);}Settings s;bool active;{std::lock_guard<std::mutex>lock(mutex);s=config;active=enabled;}
   POINT ratePoint{};GetCursorPos(&ratePoint);auto rateTarget=MonitorFromPoint(ratePoint,MONITOR_DEFAULTTOPRIMARY);auto tick=GetTickCount64();if(!s.hz&&(rateTarget!=rateMonitor||tick-rateChecked>=1000)){autoHz=MonitorRate(rateTarget);rateMonitor=rateTarget;rateChecked=tick;}int targetHz=s.hz?s.hz:autoHz;
   bool aiming=active&&s.key&&(!s.aim||(GetAsyncKeyState(VK_RBUTTON)&0x8000));
   if(!aiming){if(excluded){SetWindowDisplayAffinity(overlay,WDA_NONE);excluded=false;}if(shown){ShowWindow(overlay,SW_HIDE);shown=false;}
    if(!active||!s.key){if(lastMode!=-1){capture.Reset();buffers.Reset();pixels.clear();last.clear();lastMode=-1;lastMonitor=nullptr;lastSize=0;}}
    else if(s.mode==1){POINT cursor;GetCursorPos(&cursor);auto target=MonitorFromPoint(cursor,MONITOR_DEFAULTTOPRIMARY);if(lastMode!=1||lastMonitor!=target||lastSize!=s.area){pixels.clear();last.clear();if(!capture.Init(target,s.area))lastError.store(capture.error);lastMode=1;lastMonitor=target;lastSize=s.area;}}
    if(active&&s.key)waitFrame(targetHz);else{deadline=0;WaitForMultipleObjects(2,events,FALSE,50);}continue;}

   if(s.mode==2){if(excluded){SetWindowDisplayAffinity(overlay,WDA_NONE);excluded=false;}}else if(!excluded){excluded=SetWindowDisplayAffinity(overlay,0x11)!=FALSE;}
   if(s.mode!=2&&!excluded){lastError.store(E_NOTIMPL);WaitForMultipleObjects(2,events,FALSE,100);continue;}
   POINT point;GetCursorPos(&point);HMONITOR monitor=MonitorFromPoint(point,MONITOR_DEFAULTTOPRIMARY);MONITORINFO info{sizeof(info)};GetMonitorInfoW(monitor,&info);int n=s.area,x=info.rcMonitor.left+(info.rcMonitor.right-info.rcMonitor.left-n)/2,y=info.rcMonitor.top+(info.rcMonitor.bottom-info.rcMonitor.top-n)/2;
   if(lastMode!=s.mode||lastSize!=n||lastMonitor!=monitor){capture.Reset();pixels.clear();last.clear();lastMode=s.mode;lastSize=n;lastMonitor=monitor;}
   bool good=buffers.Ensure(n),fresh=false;const DWORD*source=nullptr;
   if(good&&s.mode==2){source=buffers.source;fresh=true;}
   else if(good&&s.mode==1){int ready=capture.Read(monitor,n,pixels);if(ready<0){lastError.store(capture.error);good=false;}else if(pixels.size()==size_t(n*n)){source=pixels.data();fresh=ready==1;}}
   else if(good){good=BitBlt(buffers.input,0,0,n,n,buffers.screen,x,y,SRCCOPY)!=FALSE;if(good){GdiFlush();source=buffers.source;fresh=true;}else lastError.store(HRESULT_FROM_WIN32(GetLastError()));}
   if(good&&source){lastError.store(S_OK);COLORREF color=ColorNow(s,epoch);if(!fresh&&shown&&color==previousColor&&s.source==previousSource&&s.threshold==previousThreshold&&x==lastX&&y==lastY){waitFrame(targetHz);continue;}previousColor=color;previousSource=s.source;previousThreshold=s.threshold;for(int i=0;i<n*n;i++)buffers.result[i]=s.mode==2?OverlayPixel(i%n,i/n,n,color):Recolor(source[i],color,s.threshold,s.source);
    bool changed=!shown||x!=lastX||y!=lastY||last.size()!=size_t(n*n)||std::memcmp(last.data(),buffers.result,n*n*4)!=0;
    if(changed){POINT destination{x,y},origin{0,0};SIZE size{n,n};BLENDFUNCTION blend{AC_SRC_OVER,0,255,AC_SRC_ALPHA};if(UpdateLayeredWindow(overlay,buffers.screen,&destination,&size,buffers.output,&origin,0,&blend,ULW_ALPHA)){if(!shown||x!=lastX||y!=lastY)SetWindowPos(overlay,HWND_TOPMOST,x,y,n,n,SWP_NOACTIVATE|SWP_SHOWWINDOW);shown=true;lastX=x;lastY=y;last.assign(buffers.result,buffers.result+n*n);}}
   }else if(!good&&shown){ShowWindow(overlay,SW_HIDE);shown=false;}
   waitFrame(targetHz);
  }
  if(overlay)DestroyWindow(overlay);CoUninitialize();
 }
public:
 static DWORD OverlayPixel(int x,int y,int n,COLORREF color){double dx=x-(n-1)*.5,dy=y-(n-1)*.5,r=std::sqrt(dx*dx+dy*dy),radius=n/6.0;double coverage=std::max(0.0,1.0-std::abs(r-radius));coverage=std::max(coverage,std::clamp(1.3-r,0.0,1.0));unsigned a=unsigned(coverage*255);return (a<<24)|((GetRValue(color)*a/255)<<16)|((GetGValue(color)*a/255)<<8)|(GetBValue(color)*a/255);}
 static LONGLONG NextDeadline(LONGLONG previous,LONGLONG now,LONGLONG interval){auto next=previous?previous+interval:now+interval;return next>now?next:now+interval;}
 ~ReticleWorker(){Stop();}
 void Start(HINSTANCE instance){quit=CreateEventW(nullptr,TRUE,FALSE,nullptr);wake=CreateEventW(nullptr,FALSE,FALSE,nullptr);timer=CreateWaitableTimerExW(nullptr,nullptr,0x2,TIMER_ALL_ACCESS);thread=std::thread([this,instance]{Run(instance);});}
 void Set(const Settings&s,bool active){bool changed;{std::lock_guard<std::mutex>lock(mutex);changed=enabled!=active||std::memcmp(&config,&s,sizeof(s))!=0;config=s;enabled=active;}if(changed&&wake)SetEvent(wake);}
 HRESULT Error()const{return lastError.load();}
 void Stop(){if(quit)SetEvent(quit);if(thread.joinable())thread.join();if(timer)CloseHandle(timer);if(wake)CloseHandle(wake);if(quit)CloseHandle(quit);timer=wake=quit=nullptr;}
};
