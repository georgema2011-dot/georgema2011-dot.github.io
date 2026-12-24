"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { projects } from "./projects-data";
import { ProjectModelCover } from "./project-model-cover";
import "./solari.css";

const records = [
 ["japandi","Japandi Retreat","Interior"],
 ["somepen","SOMEPEN","Product"],
 ["union","The Union","Architecture","/portfolio/page-19.jpg"],
 ["visual-bridge","Visual Bridge","Spatial computing"],
 ["sca-lab","SCA-Lab","Interaction"],
 ["hip-reduction-simulator","Hip Reductor","Product"],
 ["watergrounds","Watergrounds","Public space","/portfolio/page-21.jpg"],
 ["masks","Masks of the City","Urban study","/portfolio/page-06.jpg"],
 ["eye-accessories","Eye Accessories","Product","/projects/eye-accessories/page-01.webp"],
 ["asda","ASDA","Interior","/portfolio/page-22.jpg"],
 ["nus-coop","NUS Co-op","Service","/projects/nus-coop/page-27.webp"],
 ["photography","Photography","Archive","/photo-dump/web/scandinavia-van.webp"]
].map(([id,title,kind,image])=>({
 id,title,kind,src:image || "/projects/"+id+"/preview.webp",
 href:id==="photography"?"#photography":"/projects/"+id+"/",
 year:projects.find(p=>p.id===id)?.year
}));
type Mode = "Grid" | "Titles" | "Focus";
type View = {mode:Mode; index:number};
const initial:View={mode:"Grid",index:0};
const number=(i:number)=>String(i+1).padStart(2,"0");

function Face({view,slot}:{view:View;slot:number}){
 if(view.mode==="Focus"){
  const p=records[view.index];
  return <span className="sb-panorama"><img src={p.src} alt=""/></span>;
 }
 if(slot>=6 && slot<=8)return <span className="sb-name">GEORGE MA</span>;
 const i=slot<6?slot:slot-3;
 const p=records[i];
 return view.mode==="Titles"?
  <span className="sb-title"><small>{number(i)} / {p.kind}</small><strong>{p.title}</strong><small>{p.year}</small></span>:
  <span className={"sb-photo sb-"+p.id}><img alt="" src={p.src}/><span>{p.title}</span></span>;
}

// The upper leaf falls toward the viewer. Its reverse becomes the new lower half.
function Flap({slot,view,from}:{slot:number;view:View;from:View|null}){
 const layer=(side:string,state:View)=><span className={"sb-half "+side}><span className="sb-art"><span className="sb-slice"><Face view={state} slot={slot}/></span></span></span>;
 return <span key={view.mode+view.index} className="sb-matrix" aria-hidden="true">
  {[0,1,2,3].map(part=>{
   const col=part%2,row=part>>1;
   // Sweep along the board, letting neighbours settle at slightly different times.
   const jitter=(slot*43+part*29)%71;
   const delay=(columns:number)=>(slot%columns*2+col)*37+(Math.floor(slot/columns)*2+row)*21+jitter+"ms";
   const style={"--col":col,"--row":row,"--delay":delay(5),"--portrait":delay(3)} as CSSProperties;
   return <span key={part} className="sb-mechanism" style={style}>
  {layer("sb-top",view)}
  {layer("sb-bottom",from??view)}
  {from && <>{layer("sb-top sb-out",from)}{layer("sb-bottom sb-in",view)}</>}
  <span className="sb-axis"/>
  </span>;
  })}
 </span>;
}
export function Solari(){
 const [view,setView]=useState(initial);
 const [from,setFrom]=useState<View|null>(null);
 const audio=useRef<HTMLAudioElement>(null);
 const [sound,setSound]=useState(true);
 useEffect(()=>{
  const clip=new Audio("/flaps.wav");
  audio.current=clip;
  const frame=requestAnimationFrame(()=>{
   try{setSound(localStorage.getItem("solari-audio")!=="off")}catch{/* storage unavailable */}
  });
  return ()=>{cancelAnimationFrame(frame);clip.pause();audio.current=null};
 },[]);
 function playFlaps(){
  const clip=audio.current;
  if(!clip)return;
  clip.volume=.38;
  clip.currentTime=0;
  void clip.play().catch(()=>{/* browser blocked playback */});
 }
 function toggleSound(){
  if(sound)audio.current?.pause();
  else playFlaps();
  setSound(!sound);
  try{localStorage.setItem("solari-audio",sound?"off":"on")}catch{/* session only */}
 }
 const [fit,setFit]=useState(false);
 const [model,setModel]=useState(false);
 const [previous,setPrevious]=useState<Mode>("Grid");
 const board=useRef<HTMLDivElement>(null);
 const focus=view.mode==="Focus";
 const p=records[view.index];
 const modelId=p.id==="somepen"||p.id==="hip-reduction-simulator"?p.id:null;
 useEffect(()=>{
  if(!from)return;
  const timer=setTimeout(()=>setFrom(null),920);
  return ()=>clearTimeout(timer);
 },[from]);
 function change(mode:Mode,index=view.index){
  if(mode===view.mode && index===view.index)return;
  if(!focus)setPrevious(view.mode);
  setModel(false);setFit(false);
  if(sound)playFlaps();
  setFrom(matchMedia("(prefers-reduced-motion: reduce)").matches?null:view);
  setView({mode,index});
 }
 function step(delta:number){change("Focus",(view.index+delta+records.length)%records.length)}
 function keys(e:KeyboardEvent){
  if(!focus)return;
  if(e.key==="Escape"){change(previous);requestAnimationFrame(()=>board.current?.querySelectorAll("a")[view.index]?.focus({preventScroll:true}))}
  if(e.key==="ArrowRight")step(1);
  if(e.key==="ArrowLeft")step(-1);
 }
 return <section className="sb" id="work" aria-label="Selected work">
  <h1 className="sr-only">George Ma — Spatial + Industrial Designer</h1>
  <div className="sb-wall" data-fit={fit} ref={board}>
   {Array.from({length:15},(_,slot)=>{
    const i=slot<6?slot:slot<9?-1:slot-3;
    const item=records[i];
    const style={"--x":slot%5,"--y":Math.floor(slot/5),"--mx":slot%3,"--my":Math.floor(slot/3),"--part":slot-6} as CSSProperties;
    const flap=<Flap slot={slot} view={view} from={from}/>;
    return <div key={slot} className="sb-slot" style={style}>
     {item?<a aria-label={"Preview "+item.title} href={item.href} inert={focus} onClick={e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();change("Focus",i);requestAnimationFrame(()=>board.current?.querySelector<HTMLAnchorElement>(".sb-link")?.focus({preventScroll:true}));
     }}>{flap}</a>:flap}
    </div>;
   })}
   {focus && <a onKeyDown={keys} className="sb-link" href={p.href} aria-label={"Open "+p.title}>
    {model && modelId && <ProjectModelCover key={modelId} projectId={modelId} fallbackSrc={p.src} alt={p.title} active departing={false}/>}
   </a>}
  </div>
  <div className="sb-console">
   <div className="sb-modes">{(["Grid","Titles","Focus"] as const).map(mode=><button onKeyDown={keys} type="button" key={mode} aria-pressed={view.mode===mode} onClick={()=>change(mode)}>{mode}</button>)}</div>
   <div className="sb-status" aria-live="polite">
    {focus?<><span>{number(view.index)}</span><a onKeyDown={keys} href={p.href}>{p.title} ↗</a>{!model&&<button onKeyDown={keys} aria-pressed={fit} onClick={()=>setFit(!fit)}>Fit</button>}{modelId&&<button onKeyDown={keys} aria-pressed={model} onClick={()=>setModel(!model)}>3D</button>}</>:<><span>11 projects + photography</span><em>Select a tile to preview</em></>}
   </div>
   <div className="sb-steps">
    <button className="sb-audio" onKeyDown={keys} aria-label="Board sound" title={sound?"Mute board":"Enable sound"} aria-pressed={sound} onClick={toggleSound}>
     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/>
      <path d={sound?"M15 9q3 3 0 6M18 6q6 6 0 12":"M16 9l6 6m0-6-6 6"}/>
     </svg>
    </button><button onKeyDown={keys} aria-label="Previous project" onClick={()=>step(-1)}>←</button><button onKeyDown={keys} aria-label="Next project" onClick={()=>step(1)}>→</button></div>
  </div>
 </section>;
}
