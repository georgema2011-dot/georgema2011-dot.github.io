import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

async function renderPath(pathname) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test-project", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the redesigned portfolio", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /Ma Shun Ngai George/i);
  assert.match(html, /I design spaces, products and services around real behaviour/);
  assert.match(html, /The idea begins as a small form/);
  assert.equal((html.match(/class="sb-slot"/g) ?? []).length, 15);
  assert.equal(new Set(html.match(/href="\/projects\/[^"]+\/"/g)).size, 12);
  assert.equal((html.match(/class="sb-mechanism"/g) ?? []).length, 60);
  assert.match(html, /aria-label="Board sound"/);
  assert.match(html, /Selected work/);
  for(const section of ["about","experience","press","photography","contact"]){
    assert.ok(html.includes('href="#'+section+'"'));
  }
  assert.match(html, /Pause tile movement/);
  assert.doesNotMatch(html,/Select a tile to preview|class="proof-strip"/);
  assert.doesNotMatch(html, /class="index-list"/);
  assert.match(html, /Photography/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site/i);
});

test("keeps the portfolio semantic, responsive and image-led", async () => {
  const [page, orbit, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/photo-orbit.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /<main id="top">/);
  assert.match(page, /aria-label="Primary navigation"/);
  const board=await readFile(new URL("../app/solari.tsx",import.meta.url),"utf8");
  assert.match(board,/prefers-reduced-motion/);
  assert.match(board,/Escape/);
  assert.match(board,/ArrowRight/);
  assert.match(board,/aria-pressed/);
  assert.match(orbit, /Pause orbit/);
  assert.match(orbit, /aria-modal="true"/);
  const projectResponse = await renderPath("/projects/japandi");
  assert.equal(projectResponse.status, 200);
  const projectHtml = await projectResponse.text();
  assert.match(projectHtml, /Japandi Retreat/);
  assert.match(projectHtml, /All projects/);
  assert.match(projectHtml, /loading=.*lazy/);
  const somepenResponse = await renderPath("/projects/somepen");
  assert.equal(somepenResponse.status, 200);
  const somepenHtml = await somepenResponse.text();
  assert.match(somepenHtml, /Four colours\. One movement\./);
  assert.match(somepenHtml, /Interactive model/);
  const gameHtml = await (await renderPath("/projects/lost-in-the-crowd")).text();
  assert.match(gameHtml, /<iframe[^>]*id="game"[^>]*src="https:\/\/editor\.p5js\.org\/georgema2011\/full\/lQBtJcsRA"/);
  assert.ok(gameHtml.includes('href="#play"'));
  const hipResponse = await renderPath("/projects/hip-reduction-simulator");
  assert.equal(hipResponse.status, 200);
  const hipHtml = await hipResponse.text();
  assert.match(hipHtml, /Hip Reduction Simulator/);
  assert.match(hipHtml, /Interactive model/);
  assert.match(hipHtml, /hip-reduction-simulator-presentation\.pdf/);
  assert.ok(hipHtml.includes("/projects/hip-reduction-simulator/exploded.webp"));
  assert.equal((hipHtml.match(/class="board-view"/g) ?? []).length, 10);
  const coopResponse = await renderPath("/projects/nus-coop");
  assert.equal(coopResponse.status, 200);
  const coopHtml = await coopResponse.text();
  assert.match(coopHtml, /Turning retail touchpoints into a campus service\./);
  assert.match(coopHtml, /Unimplemented concept proposal/);
  assert.match(coopHtml, /View full proposal/);
  const bridgeResponse = await renderPath("/projects/visual-bridge");
  assert.equal(bridgeResponse.status, 200);
  const bridgeHtml = await bridgeResponse.text();
  assert.match(bridgeHtml, /ACL Visualisation through the Visio Pro/);
  assert.match(bridgeHtml, /https:\/\/youtu.be\/hFE74-Hjoec/);
  assert.match(bridgeHtml, /Academic prototype/);
  assert.match(bridgeHtml, /Interactive anatomy models/);
  assert.match(bridgeHtml, /Torn ACL/);
  assert.match(bridgeHtml, /Rebuilt ACL/);
  assert.doesNotMatch(bridgeHtml, /ARLOOPA|Knee Anatomy by/);
  assert.equal((bridgeHtml.match(/class="board-view"/g) ?? []).length, 23);
  assert.match(css, /grid-template-columns:repeat\(12/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /border-radius:0/);
  assert.doesNotMatch(css, /box-shadow|linear-gradient|radial-gradient/i);
});

test("ships the SOMPEN model as a lazy, locally decoded interactive asset", async () => {
  const viewer = await readFile(new URL("../app/somepen-model-viewer.tsx", import.meta.url), "utf8");
  const model = await stat(new URL("../public/projects/somepen/somepen-v2.glb", import.meta.url));
  assert.match(viewer, /IntersectionObserver/);
  assert.match(viewer, /DRACOLoader/);
  assert.match(viewer, /somepen-v2\.glb/);
  assert.match(viewer, /autoRotate/);
  assert.match(viewer, /prefers-reduced-motion/);
  assert.match(viewer, /enableZoom = false/);
  assert.match(viewer, /resumeAfterInput/);
  assert.doesNotMatch(viewer, /Pause motion/);
  assert.match(viewer, /embeddedLights/);
  assert.match(viewer, /turntable\.rotation\.y/);
  assert.match(viewer, /AgXToneMapping/);
  assert.match(viewer, /environmentIntensity = 0\.12/);
  assert.match(viewer, /toneMappingExposure = 0\.86/);
  assert.ok(model.size > 1_000_000);
});

test("ships the Hip Reduction Simulator model as a lazy, touch-friendly interactive asset", async () => {
  const viewer = await readFile(new URL("../app/hip-reduction-model-viewer.tsx", import.meta.url), "utf8");
  const model = await stat(new URL("../public/projects/hip-reduction-simulator/hip-dislocation-simulator-dark-canopy-studio.glb", import.meta.url));
  assert.match(viewer, /IntersectionObserver/);
  assert.match(viewer, /DRACOLoader/);
  assert.match(viewer, /hip-dislocation-simulator-dark-canopy-studio\.glb/);
  assert.match(viewer, /enableZoom = true/);
  assert.match(viewer, /gltf\.animations\[0\]/);
  assert.match(viewer, /prefers-reduced-motion/);
  assert.match(viewer, /embeddedLights/);
  assert.match(viewer, /dblclick/);
  assert.ok(model.size > 1_000_000);
});

test("ships George's ACL models as lazy Visual Bridge previews", async () => {
  const viewer = await readFile(new URL("../app/vision-pro-model-viewer.tsx", import.meta.url), "utf8");
  const [tornModel, rebuiltModel] = await Promise.all([
    stat(new URL("../public/projects/visual-bridge/acl-torn-web.glb", import.meta.url)),
    stat(new URL("../public/projects/visual-bridge/acl-rebuilt-web.glb", import.meta.url)),
  ]);
  assert.match(viewer, /IntersectionObserver/);
  assert.match(viewer, /OrbitControls/);
  assert.match(viewer, /DRACOLoader/);
  assert.match(viewer, /acl-torn-web\.glb/);
  assert.match(viewer, /acl-rebuilt-web\.glb/);
  assert.match(viewer, /prefers-reduced-motion/);
  assert.match(viewer, /ArrowLeft/);
  assert.match(viewer, /vision-model-comparison/);
  assert.match(viewer, /Side-by-side ACL anatomy comparison/);
  assert.match(viewer, /Compare injury and reconstruction/);
  assert.doesNotMatch(viewer, /ARLOOPA|knee-anatomy/);
  assert.ok(tornModel.size > 1_000_000);
  assert.ok(rebuiltModel.size > 1_000_000);
});

test("uses the supplied GLB models as lazy project-cover previews", async () => {
  const [page, cover] = await Promise.all([
    readFile(new URL("../app/solari.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/project-model-cover.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(page, /ProjectModelCover/);
  assert.match(page, /hip-reduction-simulator/);
  assert.match(page, /somepen/);
  assert.match(cover, /IntersectionObserver/);
  assert.match(cover, /DRACOLoader/);
  assert.match(cover, /prefers-reduced-motion/);
  assert.match(cover, /somepen-v2\.glb/);
  assert.match(cover, /hip-dislocation-simulator-dark-canopy-studio\.glb/);
  assert.match(cover, /trio-model-tag/);
  assert.match(page, /sb-link/);
  assert.match(page, /href={p.href}/);
  assert.match(cover, /departureStartedAt/);
  assert.match(cover, /applyCamera/);
});

test("keeps exactly twelve unique project records", async () => {
  const projectData = await readFile(new URL("../app/projects-data.ts", import.meta.url), "utf8");
  const ids = [...projectData.matchAll(/\{ id:"([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 12);
  assert.equal(new Set(ids).size, 12);
});

test("publishes recruiter and project metadata with production URLs", async () => {
  const [layout, projectPage, projectData, robots, sitemap, llms] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/projects/[id]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/projects-data.ts", import.meta.url), "utf8"),
    readFile(new URL("../public/robots.txt", import.meta.url), "utf8"),
    readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8"),
    readFile(new URL("../public/llms.txt", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /https:\/\/georgema2011-dot\.github\.io/);
  assert.match(layout, /Spatial and Industrial Designer/);
  assert.match(layout, /application\/ld\+json/);
  assert.match(layout, /WebSite/);
  assert.match(layout, /max-image-preview/);
  assert.match(projectPage, /generateMetadata/);
  assert.match(projectPage, /CreativeWork/);
  assert.match(projectPage, /summary_large_image/);
  assert.match(projectPage, /mainEntityOfPage/);
  assert.match(robots, /Sitemap: https:\/\/georgema2011-dot\.github\.io\/sitemap\.xml/);
  const ids = [...projectData.matchAll(/\{ id:"([^"]+)"/g)].map((match) => match[1]);
  for (const id of ids) {
    assert.match(sitemap, new RegExp(`/projects/${id}/`));
    assert.match(llms, new RegExp(`/projects/${id}/`));
  }
  assert.match(llms, /georgema2011@gmail\.com/);
});

test("reserves image space across every case study and publishes the clarified Japandi brief", async () => {
  const data = await readFile(new URL("../app/projects-data.ts", import.meta.url), "utf8");
  const ids = [...data.matchAll(/\{ id:"([^"]+)"/g)].map(match => match[1]);
  for (const id of ids) {
    const response = await renderPath(`/projects/${id}`);
    assert.equal(response.status, 200, id);
    const html = await response.text();
    const images = html.match(/<img\b[^>]*>/g) ?? [];
    assert.ok(images.length > 0, `${id} must show project boards`);
    for (const image of images) {
      assert.match(image, /\bwidth="[1-9]\d*"/, `${id} image width`);
      assert.match(image, /\bheight="[1-9]\d*"/, `${id} image height`);
    }
    if (id === "japandi") {
      assert.match(html, /one-room apartment study/);
      assert.match(html, /adjacent area for reading and studying/);
      assert.doesNotMatch(html, /resort room|Hospitality interior/);
    }
  }
});
