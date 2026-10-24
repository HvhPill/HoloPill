cmake_minimum_required(VERSION 3.20)
project(HoloPill LANGUAGES CXX RC)
add_executable(HoloPill WIN32 main.cpp holo_bridge.cpp app.rc)
target_compile_features(HoloPill PRIVATE cxx_std_17)
target_compile_definitions(HoloPill PRIVATE UNICODE _UNICODE NOMINMAX _CRT_SECURE_NO_WARNINGS)
target_compile_options(HoloPill PRIVATE /utf-8 /EHsc)
set_property(TARGET HoloPill PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
target_link_libraries(HoloPill PRIVATE ole32 oleaut32 wbemuuid shell32 user32 advapi32 dwmapi uuid gdiplus Magnification comdlg32 gdi32 d3d11 dxgi)
# Place the executable beside ui.html and assets after building.
