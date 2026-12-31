// Elevated only by Burn. No path, hardware ID or command supplied by clients.
#include <windows.h>
#include <setupapi.h>
#include <newdev.h>
#include <devguid.h>
#include <string>
#pragma comment(lib,"setupapi.lib")
#pragma comment(lib,"newdev.lib")
#pragma comment(lib,"uuid.lib")

constexpr wchar_t hardware[] = L"ROOT\\PichetAudio\0";
constexpr wchar_t instance[] = L"ROOT\\PichetAudio\\0000";

struct Devices {
    HDEVINFO set = SetupDiCreateDeviceInfoList(&GUID_DEVCLASS_MEDIA, nullptr);
    ~Devices(){ if(set != INVALID_HANDLE_VALUE) SetupDiDestroyDeviceInfoList(set); }
};

int WINAPI wWinMain(HINSTANCE,HINSTANCE,LPWSTR args,int) {
    const bool remove = !wcscmp(args,L"/remove");
    if (!remove && wcscmp(args,L"/install")) return ERROR_INVALID_PARAMETER;
    Devices list;
    auto set = list.set;
    if(set == INVALID_HANDLE_VALUE) return GetLastError();
    SP_DEVINFO_DATA dev{sizeof(dev)};
    bool added = false;
    BOOL reboot = FALSE;
    if(SetupDiOpenDeviceInfoW(set,instance,nullptr,0,&dev)){
        wchar_t ids[256]{};
        DWORD type{}, size{};
        if(!SetupDiGetDeviceRegistryPropertyW(set,&dev,SPDRP_HARDWAREID,&type,
            reinterpret_cast<PBYTE>(ids),sizeof(ids),&size) ||
            type != REG_MULTI_SZ || size != sizeof(hardware) ||
            memcmp(ids,hardware,size)) return ERROR_INVALID_DATA;
        if(remove){
            if(!DiUninstallDevice(nullptr,set,&dev,0,&reboot)) return GetLastError();
            return reboot ? ERROR_SUCCESS_REBOOT_REQUIRED : 0;
        }
    } else {
        DWORD err = GetLastError();
        if(err != ERROR_NO_SUCH_DEVINST) return err;
        if(remove) return 0;
        if(!SetupDiCreateDeviceInfoW(set,instance,&GUID_DEVCLASS_MEDIA,nullptr,nullptr,0,&dev) ||
           !SetupDiSetDeviceRegistryPropertyW(set,&dev,SPDRP_HARDWAREID,
               reinterpret_cast<const BYTE*>(hardware),sizeof(hardware)) ||
           !SetupDiCallClassInstaller(DIF_REGISTERDEVICE,set,&dev)) return GetLastError();
        added = true;
    }
    wchar_t path[MAX_PATH]{};
    DWORD n = GetModuleFileNameW(nullptr,path,MAX_PATH);
    std::wstring inf(path,n);
    inf.resize(inf.find_last_of(L'\\')+1);
    inf += L"PichetAudio.inf";
    if(n && n < MAX_PATH && UpdateDriverForPlugAndPlayDevicesW(nullptr,hardware,inf.c_str(),
        INSTALLFLAG_NONINTERACTIVE,&reboot)) return reboot ? ERROR_SUCCESS_REBOOT_REQUIRED : 0;
    DWORD error = (!n || n >= MAX_PATH) ? ERROR_BAD_PATHNAME : GetLastError();
    if(added) DiUninstallDevice(nullptr,set,&dev,0,&reboot);
    return error;
}
