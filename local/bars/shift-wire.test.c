// Test-only module, never packaged. No input is synthesized or sent to the OS.
#include <node_api.h>
#undef NAPI_MODULE_INIT
#define NAPI_MODULE_INIT() static napi_value setup(napi_env env,napi_value exports)
#include "shift.c"

static napi_value pair(napi_env env,napi_callback_info info){
 size_t n=1;napi_value arg=0;int64_t handle=0;
 if(napi_get_cb_info(env,info,&n,&arg,0,0)!=napi_ok||n!=1||
    napi_get_value_int64(env,arg,&handle)!=napi_ok||!handle)return result(env,0);
 H h=(H)(uintptr_t)handle;
 if(GetWindowThreadProcessId(h,0)!=GetCurrentThreadId()||IsWindowVisible(h))return result(env,0);
 closeGuard();
 // Check registration and removal with no owner, so no input can be consumed.
 H check=install();
 if(!check||!UnhookWindowsHookEx(check))return result(env,0);
 // Only exercise private app messages on the hidden test window.
 owner=h;generation=437;state.picking=1;
 int ok=dispatchShift(1,1,0)&&dispatchShift(1,0,0);
 closeGuard();
 return result(env,ok?437:0);
}
NAPI_MODULE_EXPORT napi_value NAPI_MODULE_INITIALIZER(napi_env env,napi_value exports){
 napi_value fn;
 if(!setup(env,exports))return 0;
 if(napi_create_function(env,"pair",NAPI_AUTO_LENGTH,pair,0,&fn)!=napi_ok||napi_set_named_property(env,exports,"pair",fn)!=napi_ok)return 0;
 return exports;
}
