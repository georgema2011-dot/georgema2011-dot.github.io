"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { PhotoOrbit, type OrbitPhoto } from "./photo-orbit";

import { FlapReveal } from "./flap-reveal";
import { Solari } from "./solari";

const archiveFiles=[
 "archive-gm-1-2.webp","archive-gm-1-3.webp","archive-gm-1.webp","archive-gm-10-2.webp","archive-gm-10.webp","archive-gm-11-2.webp","archive-gm-11.webp","archive-gm-12-2.webp","archive-gm-12.webp","archive-gm-13-2.webp","archive-gm-13.webp","archive-gm-14-2.webp","archive-gm-14.webp","archive-gm-15-2.webp","archive-gm-15.webp","archive-gm-17.webp","archive-gm-18.webp","archive-gm-2-2.webp","archive-gm-2-3.webp","archive-gm-2.webp","archive-gm-3-2.webp","archive-gm-3-3.webp","archive-gm-3.webp","archive-gm-4-2.webp","archive-gm-4-3.webp","archive-gm-4.webp","archive-gm-5-2.webp","archive-gm-5-3.webp","archive-gm-5.webp","archive-gm-6-2.webp","archive-gm-6-3.webp","archive-gm-6.webp","archive-gm-7-2.webp","archive-gm-7-3.webp","archive-gm-7.webp","archive-gm-8-2.webp","archive-gm-8-3.webp","archive-gm-8.webp","archive-gm-9-2.webp","archive-gm-9.webp","archive-gm-chunartboard-11.webp","archive-gm-chunartboard-12.webp","archive-gm-chunartboard-3.webp","archive-gm-chunartboard-5.webp","archive-gm-chunartboard-6.webp","archive-gm-chunartboard-8.webp","archive-gm-chunartboard-9.webp"
] as const;

const photographs:OrbitPhoto[]=[
 {file:"scandinavia-van.webp",place:"Norway",title:"Roadside pause"},{file:"scandinavia-pass.webp",place:"Norway",title:"Open distance"},{file:"scandinavia-road.webp",place:"Norway",title:"Through the valley"},
 {file:"copenhagen-arcade.webp",place:"Copenhagen",title:"After hours"},{file:"copenhagen-street.webp",place:"Copenhagen",title:"Corner study"},{file:"copenhagen-shore.webp",place:"Copenhagen",title:"The quiet edge"},
 {file:"hong-kong-motion.webp",place:"Hong Kong",title:"Velocity"},{file:"hong-kong-temple.webp",place:"Hong Kong",title:"Threshold"},{file:"hong-kong-reflection.webp",place:"Hong Kong",title:"Passing image"},
 {file:"hong-kong-courtyard.webp",place:"Hong Kong",title:"Gathering"},{file:"hong-kong-market.webp",place:"Hong Kong",title:"Street room"},{file:"hong-kong-density.webp",place:"Hong Kong",title:"Compression"},
 ...archiveFiles.map((file,index)=>({file,place:"Personal archive",title:`Photo study ${String(index+1).padStart(2,"0")}`}))
];

function Label({children}:{children:React.ReactNode}){return <p className="label">{children}</p>}

function BlobIntro(){
 const canvas=useRef<HTMLCanvasElement>(null);
 const stage=useRef<HTMLDivElement>(null);
 const feed=useRef<(()=>void)|null>(null);
 const pauseScene=useRef<((paused:boolean)=>void)|null>(null);
 const [ready,setReady]=useState(false);
 const [reaction,setReaction]=useState("");
 const [spark,setSpark]=useState<{x:number;y:number;id:number}|null>(null);
 const [paused,setPaused]=useState(false);
 const [reducedMotion,setReducedMotion]=useState(false);
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  const element=canvas.current;
  const host=stage.current;
  if(!element||!host)return;
  let disposed=false;
  let cleanup:(()=>void)|undefined;
  import("./symbiote-scene").then(({createSymbioteScene})=>{
   if(disposed)return;
   const scene=createSymbioteScene(element,host,count=>setReaction(["a little spark.","ooh. an idea.","that's the spirit.","keep it curious."][count%4]));
   cleanup=scene.dispose;
   feed.current=scene.feed;
   pauseScene.current=scene.setPaused;
   setPaused(scene.reducedMotion);
   setReducedMotion(scene.reducedMotion);
   setReady(true);
  }).catch(()=>{if(!disposed)setUnavailable(true)});
  return()=>{disposed=true;feed.current=null;pauseScene.current=null;cleanup?.()};
 },[]);
 useEffect(()=>{
  if(!reaction&&!spark)return;
  const timeout=setTimeout(()=>{setReaction("");setSpark(null)},1600);
  return()=>clearTimeout(timeout);
 },[reaction,spark]);
 return <section className="idea-playground" aria-labelledby="idea-title">
  <div className="idea-copy"><p className="label">A thought in progress</p><h2 id="idea-title">Every design starts with an idea.</h2><p>Give it a little curiosity. Let it take shape.</p></div>
  <div className="idea-play"><div className="idea-stage" ref={stage} role="button" tabIndex={ready?0:-1} aria-label="Play with the idea. Tap or press Enter or Space to give it a little spark." aria-disabled={!ready} onPointerDown={event=>{if(!ready||event.button!==0)return;const rect=event.currentTarget.getBoundingClientRect();setSpark({x:event.clientX-rect.left,y:event.clientY-rect.top,id:performance.now()})}} onKeyDown={event=>{if(ready&&(event.key==="Enter"||event.key===" ")){event.preventDefault();if(!event.repeat){feed.current?.();setSpark({x:event.currentTarget.clientWidth/2,y:event.currentTarget.clientHeight*.45,id:performance.now()})}}}}><canvas ref={canvas} aria-hidden="true"/>{spark&&<span key={spark.id} className="idea-spark" aria-hidden="true" style={{left:spark.x,top:spark.y}}>✳</span>}<span className="idea-hint">{unavailable?"This little idea is taking a break.":!ready?"a thought is forming…":reaction||"psst. try a little tap."}</span></div><span className="idea-live" role="status">{reaction}</span><button type="button" className="idea-pause" disabled={!ready||reducedMotion} aria-label={reducedMotion?"Reduced motion enabled":paused?"Resume animation":"Pause animation"} aria-pressed={paused} onClick={()=>{const next=!paused;pauseScene.current?.(next);setPaused(next)}}>{reducedMotion?"still":paused?"play":"pause"}</button></div>
 </section>
}

export default function Home(){
 const [panel,setPanel]=useState("");
 const back=useRef<HTMLAnchorElement>(null);
 const origin=useRef<HTMLElement|null>(null);
 useEffect(()=>{
  function sync(){
   const name=location.hash.slice(1);
   const next=["about","experience","press","photography","contact"].includes(name)?name:"";
   if(next && !origin.current)origin.current=document.activeElement as HTMLElement;
   setPanel(next);
   requestAnimationFrame(()=>{
    window.scrollTo(0,0);
    if(next)back.current?.focus({preventScroll:true});
    else if(origin.current){
     origin.current.focus({preventScroll:true});
     origin.current=null;
    }
   });
  }
  function escape(e:KeyboardEvent){
   if(e.key==="Escape"&&!document.querySelector(".photo-lightbox")&&back.current)location.hash="work";
  }
  sync();
  window.addEventListener("hashchange",sync);
  window.addEventListener("keydown",escape,true);
  return ()=>{
   window.removeEventListener("hashchange",sync);
   window.removeEventListener("keydown",escape,true);
  };
 },[]);
 return <main id="top">
  <FlapReveal key={"flip-"+panel}/>
  <div hidden={!!panel}>
   <Solari active={!panel}>
    <nav className="sb-nav" aria-label="Primary navigation">
     <a href="#about">About</a><a href="#experience">Experience</a><a href="#photography">Photography</a><a href="#press">Press</a>
     <a href="#contact">Contact</a><a href="/george-ma-portfolio.pdf" download>PDF ↓</a>
    </nav>
   </Solari>
  </div>
  <div hidden={!panel} className="sb-detail" key={panel}>
   {panel&&<div className="sb-return"><a ref={back} href="#work">← Board</a><span>George Ma / {panel}</span></div>}
  <div hidden={panel!=="about"}>
  <section className="about-grid" id="about"><Label>Profile / 00</Label><h2>Designing across scales.</h2><div><p>I design spaces, products and services around real behaviour. I am Ma Shun Ngai George, an interdisciplinary spatial and industrial designer interested in how planning, material choices and human behaviour reshape everyday experience.</p><blockquote className="profile-quote">“The idea begins as a small form in your head. It becomes real when you draw it, test it and share it.”</blockquote></div><ul><li>Spatial design</li><li>Industrial design</li><li>Inclusive design</li><li>Photography</li></ul></section>
  {panel==="about"&&<BlobIntro/>}
  </div>
  <div hidden={panel!=="experience"}>
  <section className="experience" id="experience" aria-labelledby="experience-title"><header><Label>Experience / 02</Label><h2 id="experience-title">Industry practice.</h2></header><ol><li><span>01</span><strong>SpaceLogic</strong><span>Design internship<br/>3 months</span></li><li><span>02</span><strong>M Moser Associates</strong><span>Design internship<br/>8 months</span></li></ol></section>
  </div>
  <div hidden={panel!=="press"}>
  <section className="press-feature" id="press" aria-labelledby="press-title">
   <div className="press-meta"><Label>Press / 01</Label><span>The Straits Times</span><time dateTime="2023-09-08">08.09.2023</time></div>
   <div className="press-story"><Label>Now Is Not The Time / Mirror Maze</Label><h2 id="press-title">A young designer’s view of legacy.</h2><p>The Straits Times featured Mr George Ma as one of 10 NYP students involved in creating the exhibition’s mirror-maze installation.</p></div>
   <blockquote className="press-quote">“After this project, through the research and all, it made me realise that what he did in the past influenced whatever that happens now.”<cite>Mr George Ma</cite></blockquote>
   <a className="press-link" href="https://www.straitstimes.com/singapore/immersive-exhibition-shares-lee-kuan-yew-s-life-and-legacy-with-the-young" target="_blank" rel="noreferrer">Read the article <span aria-hidden="true">↗</span></a>
   <div className="press-visuals">
    <figure><img src="https://cassette.sphdigital.com.sg/image/straitstimes/0ef02c706a6b15fefc55cf03585f9351cebed67ce1114edd68362e53698faf56" alt="Now Is Not The Time immersive exhibition in Singapore" referrerPolicy="no-referrer" loading="lazy" decoding="async"/><figcaption><span>01</span>Exhibition overview <cite>ST Photo: Ng Sor Luan</cite></figcaption></figure>
    <figure><img src="https://cassette.sphdigital.com.sg/image/straitstimes/edac579e3c78c6b0eee02337a7cc5f1b3ad707660c7c9d2aa977a1c96bdc72d7" alt="Mirror maze installation at the Now Is Not The Time exhibition" referrerPolicy="no-referrer" loading="lazy" decoding="async"/><figcaption><span>02</span>Mirror maze installation <cite>ST Photo: Ng Sor Luan</cite></figcaption></figure>
   </div>
  </section>
  </div>
  {panel==="photography"&&<PhotoOrbit photos={photographs}/>}
  <div hidden={panel!=="contact"}>
  <footer className="site-footer" id="contact"><div><Label>Contact / Singapore</Label><h2>Let’s discuss a role or project.</h2></div><a className="email" href="mailto:georgema2011@gmail.com">georgema2011@gmail.com ↗</a><div className="footer-line"><span>© 2026 Ma Shun Ngai George</span><a href="https://github.com/georgema2011-dot">GitHub</a><a href="/george-ma-portfolio.pdf" download>Portfolio PDF ↓</a></div></footer>
  </div>
  </div>
 </main>
}
