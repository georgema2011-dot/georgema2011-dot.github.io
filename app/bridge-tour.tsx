"use client";
import {useRef,useState} from "react";
import {BoardImage} from "./board-image";

const steps = [
 "Place the knee model","Start the guided tour","Inspect the knee","Reveal the layers",
 "Read the anatomy labels","Locate the ACL","Explore the ligament’s role","See the tear",
 "Examine the surgical view","Inspect the reconstruction","Return to activity",
 "Compare three knee models","Prepare questions for the care team","Explore the healthy knee",
 "Explore the torn ACL","Explore the reconstructed ACL","Return to comparison"
];
const number = (i:number)=>String(i+1).padStart(2,"0");

export function BridgeTour(){
 const track=useRef<HTMLDivElement>(null);
 const [index,setIndex]=useState(0);
 function move(delta:number){
  const el=track.current;
  if(el)el.scrollBy({left:delta*el.clientWidth,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <section id="walkthrough" aria-label="Vision Pro simulator walkthrough" onKeyDown={e=>{
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1)}
 }}>
  <header><h2>App walkthrough</h2>
   <button aria-label="Previous snapshot" disabled={!index} onClick={()=>move(-1)}>←</button>
   <button aria-label="Next snapshot" disabled={index===steps.length-1} onClick={()=>move(1)}>→</button>
  </header>
  <div className="tour-track" ref={track} onScroll={({currentTarget:t})=>setIndex(Math.max(0,Math.min(steps.length-1,Math.round(t.scrollLeft/t.clientWidth))))}>
   {steps.map((caption,i)=><div key={caption} inert={i!==index}>
    <BoardImage src={"/projects/visual-bridge/tour/"+number(i)+".webp"} alt={caption} caption={caption} width={3840} height={2160} eager={false}/>
   </div>)}
  </div>
  <p aria-live="polite">{number(index)} / {steps.length}　{steps[index]}</p>
 </section>
}
