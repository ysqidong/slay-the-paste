// Per-session, point-bound vertical wheel delivery. Does not move the cursor or click the page.
#include <node_api.h>
#include <stdint.h>
typedef void* H;
typedef struct {int32_t x,y;} Point;
#define API __declspec(dllimport) __stdcall
API H SetThreadDpiAwarenessContext(H);
API H WindowFromPoint(Point);
API H GetAncestor(H,unsigned);
API uint32_t GetWindowThreadProcessId(H,uint32_t*);
API uint32_t GetCurrentProcessId(void);
API int PostMessageW(H,unsigned,uintptr_t,intptr_t);
static H root=NULL;
static uint32_t targetPid=0;
static Point anchor;
static int used=0;
static napi_value answer(napi_env env,int value){
 napi_value v;napi_get_boolean(env,value!=0,&v);return v;
}
static H locate(H *parent,uint32_t *id){
 H prev=SetThreadDpiAwarenessContext((H)(intptr_t)-4);
 if(!prev)return NULL;
 H hit=WindowFromPoint(anchor);
 if(hit){
   *parent=GetAncestor(hit,2);
   GetWindowThreadProcessId(hit,id);
 }
 SetThreadDpiAwarenessContext(prev);
 return hit;
}
static napi_value begin(napi_env env,napi_callback_info info){
 size_t n=2;napi_value args[2];root=NULL;targetPid=0;used=0;
 if(napi_get_cb_info(env,info,&n,args,NULL,NULL)!=napi_ok||n!=2||
    napi_get_value_int32(env,args[0],&anchor.x)!=napi_ok||
    napi_get_value_int32(env,args[1],&anchor.y)!=napi_ok||
    anchor.x<-32768||anchor.x>32767||anchor.y<-32768||anchor.y>32767)return answer(env,0);
 H hit=locate(&root,&targetPid);
 if(!hit||!root||!targetPid||targetPid==GetCurrentProcessId()){root=NULL;return answer(env,0);}
 return answer(env,1);
}
static napi_value step(napi_env env,napi_callback_info info){
 (void)info; H now=NULL;uint32_t pid=0;
 if(!root||++used>180)return answer(env,0);
 H hit=locate(&now,&pid);
 if(!hit||now!=root||pid!=targetPid){root=NULL;return answer(env,0);}
 uintptr_t delta=(uintptr_t)(uint16_t)-120<<16;
 intptr_t xy=((uint32_t)(uint16_t)anchor.y<<16)|(uint16_t)anchor.x;
 return answer(env,PostMessageW(hit,0x020A,delta,xy));
}
NAPI_MODULE_INIT(){
 napi_value f;
 if(napi_create_function(env,"begin",NAPI_AUTO_LENGTH,begin,NULL,&f)!=napi_ok||
    napi_set_named_property(env,exports,"begin",f)!=napi_ok||
    napi_create_function(env,"step",NAPI_AUTO_LENGTH,step,NULL,&f)!=napi_ok||
    napi_set_named_property(env,exports,"step",f)!=napi_ok)return NULL;
 return exports;
}
