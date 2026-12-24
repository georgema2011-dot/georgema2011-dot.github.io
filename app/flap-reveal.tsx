import type { CSSProperties } from "react";

// Shared plate layout and timing for the board and the information views.
export function flapStyle(slot:number,part:number) {
  const col=part%2,row=part>>1;
  const jitter=(slot*43+part*29)%71;
  const delay=(columns:number)=>(slot%columns*2+col)*37+(Math.floor(slot/columns)*2+row)*21+jitter+"ms";
  return {"--col":col,"--row":row,"--delay":delay(5),"--portrait":delay(3)} as CSSProperties;
}

export function FlapReveal(){
  return <div aria-hidden="true" className="flap-reveal">
    {Array.from({length:15},(_,slot)=>
      <div key={slot}>{[0,1,2,3].map(part=>
        <i key={part} style={flapStyle(slot,part)}/>
      )}</div>
    )}
  </div>;
}
