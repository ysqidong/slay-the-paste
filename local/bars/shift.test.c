// Freestanding test of only the Shift state machine. Never generates keyboard input.
#include "shift-filter.h"
__declspec(dllimport) void __stdcall ExitProcess(unsigned);
#define CHECK(c) do { if(!(c))ExitProcess(__LINE__); }while(0)
void run(void){
 ShiftState s;resetShift(&s);
 CHECK(!shiftEvent(&s,1,1,0)); // idle
 s.picking=1;
 CHECK(!shiftEvent(&s,0,1,0)); // other keys
 CHECK(!shiftEvent(&s,1,0,0)); // no corresponding press
 CHECK(!shiftEvent(&s,1,1,1)); // injected
 CHECK(shiftEvent(&s,1,1,0)&&s.held==1);
 CHECK(shiftEvent(&s,1,1,0)&&s.held==1);
 CHECK(shiftEvent(&s,2,1,0)&&s.held==3);
 CHECK(shiftEvent(&s,1,0,0)&&s.held==2);
 CHECK(shiftEvent(&s,2,0,0)&&!s.held);
 CHECK(!shiftEvent(&s,2,0,0));
 s.prior=1; // already held when capture opened
 CHECK(!shiftEvent(&s,1,1,0));
 CHECK(!shiftEvent(&s,1,0,0)&&!s.prior);
 CHECK(shiftEvent(&s,1,1,0)&&s.held==1);
 s.picking=0; // accept only the release of this Shift in the editor
 CHECK(!shiftEvent(&s,2,1,0)&&s.held==1);
 CHECK(!shiftEvent(&s,2,0,0)&&s.held==1);
 CHECK(shiftEvent(&s,1,0,0)&&!s.held);
 CHECK(!shiftEvent(&s,1,1,0));
 CHECK(!shiftEvent(&s,1,0,0));
 s.held=1; // missing release: never steal another press after finishing
 CHECK(!shiftEvent(&s,1,1,0)&&!s.held);
 CHECK(!shiftEvent(&s,1,0,0));
 s.picking=1;
 CHECK(shiftEvent(&s,2,1,0));
 resetShift(&s); // cancel, blur, hide or quit while held
 CHECK(!shiftEvent(&s,2,0,0));
 CHECK(!shiftEvent(&s,2,1,0));
 CHECK(!shiftEvent(&s,2,0,0));
 ExitProcess(0);
}
