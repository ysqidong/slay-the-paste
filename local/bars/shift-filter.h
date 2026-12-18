// "prior" belongs to Windows. "held" contains only Shift downs that we consumed.
typedef struct { unsigned picking,prior,held; } ShiftState;
static void resetShift(ShiftState *s){s->picking=0;s->prior=0;s->held=0;}
static int shiftEvent(ShiftState *s,unsigned bit,int down,int injected){
 if(!bit||injected)return 0;
 if(s->prior&bit){
  if(!down)s->prior&=~bit;
  return 0;
 }
 if(down){
  if(!s->picking){
   // A new down after a missed up must never start another selection.
   s->held&=~bit;
   return 0;
  }
  s->held|=bit;
  return 1;
 }
 if(!(s->held&bit))return 0;
 s->held&=~bit;
 return 1;
}
