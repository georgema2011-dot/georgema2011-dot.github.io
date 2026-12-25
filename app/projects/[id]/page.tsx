/* eslint-disable @next/next/no-html-link-for-pages */
import { BridgeTour } from "../../bridge-tour";
import { Fragment } from "react";
import type { Metadata } from "next";
import { FlapReveal } from "../../flap-reveal";
import { notFound } from "next/navigation";
import { projects } from "../../projects-data";
import { boardDimensions } from "../../board-dimensions";
import { BoardImage } from "../../board-image";
import { HipReductionModelViewer } from "../../hip-reduction-model-viewer";
import { SomepenModelViewer } from "../../somepen-model-viewer";
import { VisionProModelViewer } from "../../vision-pro-model-viewer";

export function generateStaticParams() {
  return projects.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = projects.find((item) => item.id === id);
  if (!project) return {};
  const preview = id==="visual-bridge" ? {src:"/projects/visual-bridge/tour/15.webp",alt:"Annotated torn ACL in Visual Bridge"} : project.boards[0];
  return {
    title: `${project.title} | Ma Shun Ngai George`,
    description: project.description,
    alternates: { canonical: `/projects/${project.id}/` },
    keywords: [project.title, project.discipline, "design case study", "Ma Shun Ngai George", "Singapore design portfolio"],
    robots: { index: true, follow: true },
    openGraph: {
      title: `${project.title} | Ma Shun Ngai George`,
      description: project.description,
      type: "article",
      url: `/projects/${project.id}/`,
      images: [{ url: preview.src, alt: preview.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} | Ma Shun Ngai George`,
      description: project.description,
      images: [preview.src],
    },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const index = projects.findIndex((item) => item.id === id);
  const project = projects[index];
  if (!project) notFound();
  const cover = project.id === "sca-lab" ? project.boards[0] : null;
  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  const publicationYear = /^\d{4}$/.test(project.year) ? project.year : undefined;
  const creativeWork = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `https://georgema2011-dot.github.io/projects/${project.id}/#creativework`,
    name: project.title,
    description: project.description,
    ...(publicationYear ? { dateCreated: publicationYear } : {}),
    creator: { "@id": "https://georgema2011-dot.github.io/#person", "@type": "Person", name: "Ma Shun Ngai George" },
    author: { "@id": "https://georgema2011-dot.github.io/#person", "@type": "Person", name: "Ma Shun Ngai George" },
    isPartOf: { "@id": "https://georgema2011-dot.github.io/#website", "@type": "WebSite", name: "Ma Shun Ngai George — Design Portfolio" },
    mainEntityOfPage: `https://georgema2011-dot.github.io/projects/${project.id}/`,
    genre: "Design case study",
    keywords: [project.title, project.discipline, "design portfolio"],
    about: project.discipline,
    inLanguage: "en",
    url: `https://georgema2011-dot.github.io/projects/${project.id}/`,
    image: project.boards.map((board) => `https://georgema2011-dot.github.io${board.src}`),
  };

  return <main className="project-page" id="top">
    <FlapReveal key={project.id}/>
    <a className="skip-link" href="#case-study">Skip to case study</a>
    <nav className="site-nav" aria-label="Primary navigation">
      <a className="brand" href="/">Ma / George</a>
      <span className="nav-role">{project.discipline} / {project.year}</span>
      <div className="nav-links"><a href="/#work" aria-current="page">Projects</a><a href="/#photography">Photography</a><a href="/#contact">Contact</a></div>
    </nav>
    <article className="dossier project-case" id="case-study">
      {cover && <figure className="board" style={{margin:0}}>
        <BoardImage {...cover} {...boardDimensions[cover.src]} eager/>
      </figure>}
      <header className="dossier-head">
        <div className="dossier-number"><p className="label">Project</p><span>{project.number}</span></div>
        <div className="dossier-title"><p className="label">{project.discipline} / {project.year}</p><h1 style={project.id==="visual-bridge"?{lineHeight:1.08}:undefined}>{project.title}</h1></div>
        <div className="dossier-copy"><p className="statement">{project.statement}</p><div><p>{project.description}</p>{project.facts&&<dl className="project-facts">{project.facts.map((fact)=><div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}{project.game&&<a className="deck-link" href="#play">Play the game ↓</a>}{project.document&&<a className="deck-link" href={project.document.href} target="_blank" rel="noreferrer">{project.document.label} ↗</a>}</div></div>
      </header>
      {project.game && <section id="play" aria-label="Play Lost in the Crowd" style={{scrollMarginTop:80,borderBottom:"var(--rule)"}}>
        <div style={{padding:"18px 3vw",display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:12}}>
          <h2 style={{margin:0,fontSize:"clamp(1.5rem,3vw,2.5rem)"}}>Play the game</h2>
          <a className="deck-link" style={{marginTop:0}} href={project.game} target="_blank" rel="noreferrer">Open for tilt controls ↗</a>
        </div>
        <iframe id="game" title={project.title+" – playable game"} src={project.game} loading="lazy" allowFullScreen
          style={{display:"block",width:"100%",height:"min(78svh,850px)",border:0,background:"#10292a"}}/>
      </section>}
      {project.id==="visual-bridge" && <BridgeTour/>}
      {project.demo&&<section aria-label="Project video demonstration" style={{borderBottom:"var(--rule)"}}>
        <div style={{padding:"20px 3vw",display:"flex",justifyContent:"space-between",alignItems:"center",gap:16}}><h2 style={{margin:0,fontSize:"clamp(1.5rem,3vw,2.5rem)"}}>Project demo</h2><a className="deck-link" style={{marginTop:0}} href={project.demo.href} target="_blank" rel="noreferrer">Watch on YouTube ↗</a></div>
        <iframe src={`${project.demo.href.replace("https://youtu.be/","https://www.youtube-nocookie.com/embed/")}?playsinline=1`} title={`${project.title} - project demo`} width="1280" height="720" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{display:"block",width:"100%",height:"auto",aspectRatio:"16 / 9",minHeight:200,border:0}}/>
      </section>}
      {project.id === "somepen" && <SomepenModelViewer/>}
      {project.id === "visual-bridge" && <VisionProModelViewer/>}
      <div className={`board-grid ${project.boards.length > 3 ? "board-grid-many" : `board-grid-${project.boards.length}`}`}>
        {project.boards.map((board, boardIndex) => board === cover ? null : <Fragment key={board.src}>
        <figure className={`board board-${boardIndex + 1}`}>
          <BoardImage src={board.src} alt={board.alt} caption={board.caption} width={boardDimensions[board.src].width} height={boardDimensions[board.src].height} eager={boardIndex===0}/>
          <figcaption><span>{project.number}.{String(boardIndex + 1).padStart(2, "0")}</span><span>{board.caption}</span></figcaption>
          {board.note&&<p className="board-note">{board.note}</p>}
        </figure>
        {project.id === "hip-reduction-simulator" && boardIndex === 0 && <div style={{gridColumn:"1 / -1"}}><HipReductionModelViewer/></div>}
        </Fragment>)}
      </div>
    </article>
    <nav className="project-pagination" aria-label="Project navigation">
      <a href={`/projects/${previous.id}/`}><span>Previous</span><strong>← {previous.title}</strong></a>
      <a href="/#work"><span>Index</span><strong>All projects</strong></a>
      <a href={`/projects/${next.id}/`}><span>Next</span><strong>{next.title} →</strong></a>
    </nav>
    <section className="project-contact"><p className="label">Interested in this work?</p><h2>Let’s discuss a role or project.</h2><a href="mailto:georgema2011@gmail.com">Email George ↗</a></section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(creativeWork)}}/>
  </main>;
}
