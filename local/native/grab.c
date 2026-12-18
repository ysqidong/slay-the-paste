// Windows x64, Node-API. Capture once per explicit request. No retained desktop frame.
#include <node_api.h>
#include <stdint.h>

#if !defined(_WIN64) || !defined(__x86_64__)
#error win64 x86 target required
#endif
// Minimal x64 Win32 declarations for the freestanding build linked to Windows SDK import libraries.
typedef void *Handle;
typedef struct {
    uint32_t size; int32_t width,height; uint16_t planes,bpp;
    uint32_t compression,bytes; int32_t xppm,yppm; uint32_t used,important;
} Header;
typedef struct { Header head; uint32_t color; } Info;
_Static_assert(sizeof(Header)==40 && sizeof(Info)==44,"BITMAPINFO layout");
#define API __declspec(dllimport) __stdcall
API Handle GetProcessHeap(void);
API void *HeapAlloc(Handle,uint32_t,size_t);
API int HeapFree(Handle,uint32_t,void *);
API Handle SetThreadDpiAwarenessContext(Handle);
API int GetSystemMetrics(int);
API Handle GetDC(Handle);
API int ReleaseDC(Handle,Handle);
API Handle CreateCompatibleDC(Handle);
API Handle CreateDIBSection(Handle,const Info *,uint32_t,void **,Handle,uint32_t);
API Handle SelectObject(Handle,Handle);
API int BitBlt(Handle,int,int,int,int,Handle,int,int,uint32_t);
API int GdiFlush(void);
API int DeleteObject(Handle);
API int DeleteDC(Handle);
enum { SM_CXSCREEN=0, SM_CYSCREEN=1, SM_CMONITORS=80, SRCCOPY=0xcc0020, CAPTUREBLT=0x40000000 };

typedef struct {
    napi_async_work work;
    napi_deferred deferred;
    int w,h;
    Handle bitmap;
    void *pixels;
    int done;
#ifdef GRAB_TEST
    int fixture;
#endif
} Request;

static Handle topDown(Handle dc,int w,int h,void **pixels){
    Info info={{sizeof(Header),w,-h,1,32,0,0,0,0,0,0},0};
    return CreateDIBSection(dc,&info,0,pixels,NULL,0);
}

static void execute(napi_env env,void *opaque){
    (void)env;
    Request *r=opaque;
    Handle oldDpi=SetThreadDpiAwarenessContext((Handle)(intptr_t)-4);
    if(!oldDpi)return;
    Handle src=NULL,dst=NULL,old=NULL;
    int w=r->w,h=r->h;
#ifdef GRAB_TEST
    Handle inputDC=NULL,inputBitmap=NULL,inputOld=NULL;
    if(r->fixture){
        inputDC=CreateCompatibleDC(NULL);
        if(!inputDC)goto finish;
        void *p=NULL;
        inputBitmap=topDown(inputDC,w,h,&p);
        if(!inputBitmap||!p)goto finish;
        inputOld=SelectObject(inputDC,inputBitmap);
        if(!inputOld)goto finish;
        uint8_t *b=p;
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            *b++=(uint8_t)(x+2*y);*b++=(uint8_t)(y*3+11);
            *b++=(uint8_t)(x*5+7);*b++=(uint8_t)(x^y);
        }
        src=inputDC;
    }else
#endif
    {
        if(GetSystemMetrics(SM_CMONITORS)!=1 || w!=GetSystemMetrics(SM_CXSCREEN)
           || h!=GetSystemMetrics(SM_CYSCREEN))goto finish;
        src=GetDC(NULL);
    }
    if(!src)goto finish;
    dst=CreateCompatibleDC(src);
    if(!dst)goto finish;
    r->bitmap=topDown(dst,w,h,&r->pixels);
    if(!r->bitmap||!r->pixels)goto finish;
    old=SelectObject(dst,r->bitmap);
    if(!old)goto finish;
    uint32_t op=SRCCOPY|CAPTUREBLT;
#ifdef GRAB_TEST
    if(r->fixture)op=SRCCOPY;
#endif
    r->done=BitBlt(dst,0,0,w,h,src,0,0,op) && GdiFlush();
finish:
    if(old)SelectObject(dst,old);
    if(dst)DeleteDC(dst);
#ifdef GRAB_TEST
    if(inputOld)SelectObject(inputDC,inputOld);
    if(inputBitmap)DeleteObject(inputBitmap);
    if(inputDC)DeleteDC(inputDC);
    if(!r->fixture)
#endif
    if(src)ReleaseDC(NULL,src);
    SetThreadDpiAwarenessContext(oldDpi);
}

// BGRA -> opaque RGBA in a single pass. The high byte of a GDI BI_RGB pixel is unspecified.
static void convert(uint32_t *restrict dst,const uint32_t *restrict src,size_t n){
    for(size_t i=0;i<n;i++){
        uint32_t p=src[i];
        dst[i]=0xff000000u|((p&0xff)<<16)|(p&0xff00)|((p>>16)&0xff);
    }
}
static void dispose(napi_env env,Request *r){
    if(r->bitmap)DeleteObject(r->bitmap);
    if(env && r->work)napi_delete_async_work(env,r->work);
    HeapFree(GetProcessHeap(),0,r);
}
static void complete(napi_env env,napi_status status,void *opaque){
    Request *r=opaque;
    if(!env){dispose(NULL,r);return;}
    size_t count=(size_t)r->w*r->h;
    napi_value value=NULL;
    void *dest=NULL;
    if(status==napi_ok && r->done && napi_create_arraybuffer(env,count*4,&dest,&value)==napi_ok && dest){
        convert(dest,r->pixels,count);
        napi_resolve_deferred(env,r->deferred,value);
    }else{
        napi_value msg=NULL;
        if(napi_create_string_utf8(env,"Desktop frame unavailable",NAPI_AUTO_LENGTH,&msg)==napi_ok)
            napi_reject_deferred(env,r->deferred,msg);
    }
    dispose(env,r);
}
static napi_value capture(napi_env env,napi_callback_info info){
    size_t argc=2;
    napi_value args[2],name,promise;
    int32_t w,h;
    void *hint=NULL;
    if(napi_get_cb_info(env,info,&argc,args,NULL,&hint)!=napi_ok || argc!=2 ||
       napi_get_value_int32(env,args[0],&w)!=napi_ok || napi_get_value_int32(env,args[1],&h)!=napi_ok ||
       w<1 || h<1 || w>16384 || h>16384 || (size_t)w*h>33554432){
        napi_throw_range_error(env,NULL,"Invalid desktop geometry");return NULL;
    }
    Request *r=HeapAlloc(GetProcessHeap(),8,sizeof(Request));
    if(!r){napi_throw_error(env,NULL,"Allocation failed");return NULL;}
    r->w=w;r->h=h;
#ifdef GRAB_TEST
    r->fixture=hint!=NULL;
#endif
    if(napi_create_string_utf8(env,"eSearchCapture",NAPI_AUTO_LENGTH,&name)!=napi_ok ||
       napi_create_promise(env,&r->deferred,&promise)!=napi_ok ||
       napi_create_async_work(env,NULL,name,execute,complete,r,&r->work)!=napi_ok ||
       napi_queue_async_work(env,r->work)!=napi_ok){
        dispose(env,r);napi_throw_error(env,NULL,"Cannot queue desktop capture");return NULL;
    }
    return promise;
}
NAPI_MODULE_INIT(){
    napi_value fn;
    if(napi_create_function(env,"capture",NAPI_AUTO_LENGTH,capture,NULL,&fn)!=napi_ok ||
       napi_set_named_property(env,exports,"capture",fn)!=napi_ok)return NULL;
#ifdef GRAB_TEST
    if(napi_create_function(env,"testPattern",NAPI_AUTO_LENGTH,capture,(void*)1,&fn)!=napi_ok ||
       napi_set_named_property(env,exports,"testPattern",fn)!=napi_ok)return NULL;
#endif
    return exports;
}
