// Transient Shift-only handling before dispatch to the input method.
// No changes to the IME context. No key generation or input history.
#include <stdint.h>
#include <node_api.h>
#include "shift-filter.h"
typedef void *H;
typedef intptr_t (__stdcall *Proc)(int,uintptr_t,intptr_t);
typedef struct { uint32_t key,scan,flags,time; uintptr_t extra; } KeyEvent;
#define API __declspec(dllimport)
API H __stdcall SetWindowsHookExW(int,Proc,H,uint32_t);
API int __stdcall UnhookWindowsHookEx(H);
API intptr_t __stdcall CallNextHookEx(H,int,uintptr_t,intptr_t);
API H __stdcall GetForegroundWindow(void);
API int __stdcall IsWindowVisible(H);
API uint32_t __stdcall GetWindowThreadProcessId(H,uint32_t*);
API uint32_t __stdcall GetCurrentThreadId(void);
API int __stdcall GetModuleHandleExW(uint32_t,const void*,H*);
API int __stdcall PostMessageW(H,unsigned int,uintptr_t,intptr_t);
API int16_t __stdcall GetAsyncKeyState(int);
enum { WH_KEYBOARD_LL=13, VK_SHIFT=16, VK_LSHIFT=160, VK_RSHIFT=161,
       WM_KEYDOWN=0x100, WM_KEYUP=0x101, WM_SYSKEYDOWN=0x104, WM_SYSKEYUP=0x105,
       LLKHF_INJECTED=16, WM_STP_SHIFT=0x8263 };
static H owner,hook;
static ShiftState state;
static unsigned generation;
static int foreground(H window){
 return window&&GetForegroundWindow()==window&&IsWindowVisible(window);
}
static void closeGuard(void){
 H old=hook;
 hook=0;owner=0;resetShift(&state);
 if(old)UnhookWindowsHookEx(old);
}
static int dispatchShift(unsigned bit,int down,int injected){
 const unsigned before=state.held;
 int consume=shiftEvent(&state,bit,down,injected);
 if((!before)!=(!state.held)){
  if(!PostMessageW(owner,WM_STP_SHIFT,state.held!=0,generation)){
   // On notification failure, leave the next stroke to Windows.
   if(down)consume=0;
   closeGuard();
  }
 }
 if(!state.picking&&!state.held)closeGuard();
 return consume;
}
static intptr_t __stdcall shift(int code,uintptr_t msg,intptr_t data){
 if(code!=0||!owner||!data)return CallNextHookEx(hook,code,msg,data);
 const KeyEvent *key=(const KeyEvent*)data;
 if(key->key!=VK_LSHIFT&&key->key!=VK_RSHIFT&&key->key!=VK_SHIFT)
  return CallNextHookEx(hook,code,msg,data);
 const int down=msg==WM_KEYDOWN||msg==WM_SYSKEYDOWN;
 if(!down&&msg!=WM_KEYUP&&msg!=WM_SYSKEYUP)return CallNextHookEx(hook,code,msg,data);
 if(!foreground(owner)){
  // Never match a release across applications, even before Electron reports blur.
  state.held=0;
  return CallNextHookEx(hook,code,msg,data);
 }
 const unsigned bit=key->key==VK_RSHIFT||(key->key==VK_SHIFT&&key->scan==0x36)?2u:1u;
 return dispatchShift(bit,down,key->flags&LLKHF_INJECTED)?1:CallNextHookEx(hook,code,msg,data);
}
static H install(void){
 H module=0;
 // GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS | UNCHANGED_REFCOUNT.
 if(!GetModuleHandleExW(6,(const void*)&shift,&module))return 0;
 return SetWindowsHookExW(WH_KEYBOARD_LL,shift,module,0);
}
static napi_value result(napi_env env,int value){
 napi_value out=0;napi_create_int32(env,value,&out);return out;
}
static napi_value begin(napi_env env,napi_callback_info info){
 size_t n=1;napi_value arg=0;int64_t handle=0;
 if(napi_get_cb_info(env,info,&n,&arg,0,0)!=napi_ok||n!=1||
    napi_get_value_int64(env,arg,&handle)!=napi_ok||!handle)return result(env,0);
 H h=(H)(uintptr_t)handle;
 if(GetWindowThreadProcessId(h,0)!=GetCurrentThreadId()||!foreground(h))return result(env,0);
 closeGuard();
 if(++generation>0x7fffffff)generation=1;
 state.prior=(GetAsyncKeyState(VK_LSHIFT)<0?1u:0u)|(GetAsyncKeyState(VK_RSHIFT)<0?2u:0u);
 state.picking=1;owner=h;
 hook=install();
 if(!hook){closeGuard();return result(env,0);}
 return result(env,(int)generation);
}
static napi_value finish(napi_env env,napi_callback_info info){
 (void)info;
 state.picking=0;
 if(!state.held||!foreground(owner))closeGuard();
 return result(env,(int)state.held);
}
static napi_value stop(napi_env env,napi_callback_info info){
 (void)info;closeGuard();return result(env,1);
}
static napi_value pressed(napi_env env,napi_callback_info info){
 (void)info;return result(env,(int)state.held);
}
static void cleanup(void* unused){(void)unused;closeGuard();}
NAPI_MODULE_INIT(){
 napi_value fn;
 if(napi_add_env_cleanup_hook(env,cleanup,0)!=napi_ok)return 0;
 if(napi_create_function(env,"begin",NAPI_AUTO_LENGTH,begin,0,&fn)!=napi_ok||napi_set_named_property(env,exports,"begin",fn)!=napi_ok)return 0;
 if(napi_create_function(env,"finish",NAPI_AUTO_LENGTH,finish,0,&fn)!=napi_ok||napi_set_named_property(env,exports,"finish",fn)!=napi_ok)return 0;
 if(napi_create_function(env,"stop",NAPI_AUTO_LENGTH,stop,0,&fn)!=napi_ok||napi_set_named_property(env,exports,"stop",fn)!=napi_ok)return 0;
 if(napi_create_function(env,"pressed",NAPI_AUTO_LENGTH,pressed,0,&fn)!=napi_ok||napi_set_named_property(env,exports,"pressed",fn)!=napi_ok)return 0;
 return exports;
}
