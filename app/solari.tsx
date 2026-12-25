"use client";
/* eslint-disable @next/next/no-img-element */
import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { projects } from "./projects-data";
import { ProjectModelCover } from "./project-model-cover";
import "./solari.css";
import { flapStyle } from "./flap-reveal";

const records = [
 ["japandi","Japandi Retreat","Interior"],
 ["somepen","SOMEPEN","Product"],
 ["union","The Union","Architecture","/projects/union/sweep.webp"],
 ["visual-bridge","Visual Bridge","Spatial computing"],
 ["sca-lab","SCA-Lab","Interaction"],
 ["hip-reduction-simulator","Hip Reductor","Product","/projects/hip-reduction-simulator/exploded.webp"],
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
type View = {mode:Mode; index:number; order:number[]};
const initial:View={mode:"Grid",index:0,order:records.map((_,i)=>i)};
const number=(i:number)=>String(i+1).padStart(2,"0");

function Face({view,slot}:{view:View;slot:number}){
 if(view.mode==="Focus"){
  const p=records[view.index];
  return <span className="sb-panorama" data-project={p.id}><img src={p.src} alt=""/></span>;
 }
 if(slot>=6 && slot<=8)return <span className="sb-name">GEORGE MA</span>;
 const i=view.order[slot<6?slot:slot-3];
 const p=records[i];
 return view.mode==="Titles"?
  <span className="sb-title"><small>{number(i)} / {p.kind}</small><strong>{p.title}</strong><small>{p.year}</small></span>:
  <span className={"sb-photo sb-"+p.id}><img key={p.id} alt="" src={p.src}/><span>{p.title}</span></span>;
}

// The upper leaf falls toward the viewer. Its reverse becomes the new lower half.
const Flap=memo(function Flap({slot,view,from}:{slot:number;view:View;from:View|null}){
 const layer=(side:string,state:View)=><span className={"sb-half "+side}><span className="sb-art"><span className="sb-slice"><Face view={state} slot={slot}/></span></span></span>;
 return <span key={view.mode+view.index} className="sb-matrix" aria-hidden="true">
  {[0,1,2,3].map(part=>{
   const style=flapStyle(slot,part);
   return <span key={part} className="sb-mechanism" style={style}>
  {layer("sb-top",view)}
  {/* Keep the landed leaf mounted so cleanup cannot restart the image zoom. */}
  {from && layer("sb-bottom",from)}
  {from && layer("sb-top sb-out",from)}
  {layer(from ? "sb-bottom sb-in" : "sb-bottom",view)}
  <span className="sb-axis"/>
  </span>;
  })}
 </span>;
},(a,b)=>{
 const position=b.slot<6?b.slot:b.slot-3;
 const same=(v:View|null,w:View|null)=>v===w||!!(v&&w&&v.mode===w.mode&&v.mode!=="Focus"&&v.order[position]===w.order[position]);
 return same(a.view,b.view)&&same(a.from,b.from);
});
export function Solari({active,children}:{active:boolean;children:React.ReactNode}){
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
 const [paused,setPaused]=useState(false);
 const cursor=useRef(0);
 const focus=view.mode==="Focus";
 const p=records[view.index];
 const modelId=p.id==="somepen"||p.id==="hip-reduction-simulator"?p.id:null;
 useEffect(()=>{
  if(!from)return;
  const timer=setTimeout(()=>setFrom(null),920);
  return ()=>clearTimeout(timer);
 },[from]);
 // Permute two cells without hiding a project or moving the photography shortcut.
 useEffect(()=>{
  if(!active||paused||focus)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const timer=setInterval(()=>{
   const wall=board.current;
   if(!wall||document.hidden||reduced.matches||wall.querySelector(":focus-visible")||wall.querySelector(":active"))return;
   const free=view.order.map((_,i)=>i).filter(i=>i<records.length-1&&!wall.children[i<6?i:i+3].matches(":hover"));
   if(free.length<2)return;
   const a=free[cursor.current%free.length];
   const b=free[(cursor.current+Math.ceil(free.length/2))%free.length];
   cursor.current++;
   const order=[...view.order];
   [order[a],order[b]]=[order[b],order[a]];
   setFrom(view);
   setView({...view,order});
  },2450);
  return ()=>clearInterval(timer);
 },[active,paused,focus,view]);
 function change(mode:Mode,index=view.index){
  if(mode===view.mode && index===view.index)return;
  if(!focus)setPrevious(view.mode);
  setModel(false);setFit(false);
  if(sound)playFlaps();
  setFrom(matchMedia("(prefers-reduced-motion: reduce)").matches?null:view);
  setView({mode,index,order:view.order});
 }
 function step(delta:number){change("Focus",(view.index+delta+records.length)%records.length)}
 function keys(e:KeyboardEvent){
  if(!focus)return;
  if(e.key==="Escape"){change(previous);requestAnimationFrame(()=>board.current?.querySelectorAll("a")[view.order.indexOf(view.index)]?.focus({preventScroll:true}))}
  if(e.key==="ArrowRight")step(1);
  if(e.key==="ArrowLeft")step(-1);
 }
 return <section className="sb" id="work" aria-label="Selected work">
  <h1 className="sr-only">George Ma — Spatial + Industrial Designer</h1>
  <div className="sb-wall" data-fit={fit} ref={board}>
   {Array.from({length:15},(_,slot)=>{
    const pos=slot<6?slot:slot<9?-1:slot-3;
    const i=view.order[pos];
    const item=records[i];
    const style={"--x":slot%5,"--y":Math.floor(slot/5),"--mx":slot%3,"--my":Math.floor(slot/3),"--part":slot-6} as CSSProperties;
    const changed=from && (from.mode!==view.mode||focus||from.order[pos]!==i);
    const flap=<Flap slot={slot} view={view} from={changed?from:null}/>;
    return <div key={slot} className="sb-slot" style={style}>
     {item?<a aria-label={item.id==="photography"?item.title:"Preview "+item.title} href={item.href} inert={focus} onClick={e=>{
      if(item.id==="photography"||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();change("Focus",i);requestAnimationFrame(()=>board.current?.querySelector<HTMLAnchorElement>(".sb-link")?.focus({preventScroll:true}));
     }}>{flap}</a>:flap}
    </div>;
   })}
   {!focus&&<div className="sb-role">Spatial + Industrial Designer · Singapore</div>}
   {!focus&&children}
   {focus && <a onKeyDown={keys} className="sb-link" href={p.href} aria-label={"Open "+p.title}>
    {model && modelId && <ProjectModelCover key={modelId} projectId={modelId} fallbackSrc={p.src} alt={p.title} active departing={false}/>}
   </a>}
  </div>
  <div className="sb-console">
   <div className="sb-modes">{(["Grid","Titles"] as const).map(mode=><button onKeyDown={keys} type="button" key={mode} aria-label={mode} title={mode} aria-pressed={view.mode===mode} onClick={()=>change(mode)}>
     <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" style={{display:"block",margin:"auto"}}>
      {mode==="Grid" ? <path d="M2 2h7v7H2zM11 2h7v7h-7zM2 11h7v7H2zM11 11h7v7h-7z"/> :
       <path d="M1 3h3v3H1zM6 3.5h13v2H6zM1 8.5h3v3H1zM6 9h13v2H6zM1 14h3v3H1zM6 14.5h13v2H6z"/>}
     </svg>
    </button>)}</div>
   {focus?<div className="sb-status" aria-live="polite"><span>{number(view.index)}</span><a onKeyDown={keys} href={p.href}>{p.title} ↗</a>{!model&&p.id!=="union"&&p.id!=="hip-reduction-simulator"&&<button onKeyDown={keys} aria-pressed={fit} onClick={()=>setFit(!fit)}>Fit</button>}{modelId&&<button onKeyDown={keys} aria-pressed={model} onClick={()=>setModel(!model)}>3D</button>}</div>:null}
   <div className="sb-steps">
    {!focus&&<button className="sb-pause" aria-label={paused?"Resume tile movement":"Pause tile movement"} onClick={()=>setPaused(!paused)}>{paused?"▶":"Ⅱ"}</button>}
    <button className="sb-audio" onKeyDown={keys} aria-label="Board sound" title={sound?"Mute board":"Enable sound"} aria-pressed={sound} onClick={toggleSound}>
     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/>
      <path d={sound?"M15 9q3 3 0 6M18 6q6 6 0 12":"M16 9l6 6m0-6-6 6"}/>
     </svg>
    </button>{focus&&<><button onKeyDown={keys} aria-label="Previous project" onClick={()=>step(-1)}>←</button><button onKeyDown={keys} aria-label="Next project" onClick={()=>step(1)}>→</button></>}</div>
  </div>
 </section>;
}
