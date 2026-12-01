"use client";

import { useEffect, useRef, useState } from "react";

type ModelId = "torn" | "rebuilt";

type ModelOption = {
  label: string;
  name: string;
  detail: string;
  url: string;
};

const models: Record<ModelId, ModelOption> = {
  torn: {
    label: "01 / Torn ACL",
    name: "Torn ACL",
    detail: "Injury state / anatomy study",
    url: "/projects/visual-bridge/acl-torn-web.glb",
  },
  rebuilt: {
    label: "02 / Rebuilt ACL",
    name: "Rebuilt ACL",
    detail: "Reconstruction state / anatomy study",
    url: "/projects/visual-bridge/acl-rebuilt-web.glb",
  },
};

export function VisionProModelViewer() {
  const stage = useRef<HTMLDivElement>(null);
  const [modelId, setModelId] = useState<ModelId>("torn");
  const [status, setStatus] = useState("");
  const selectedModel = models[modelId];

  useEffect(() => {
    const host = stage.current;
    if (!host) return;

    let active = true;
    let started = false;
    let disposeScene = () => {};
    setStatus("");

    const loadModel = async () => {
      if (started) return;
      started = true;

      try {
        const [THREE, { GLTFLoader }, { DRACOLoader }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/loaders/DRACOLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);
        if (!active) return;

        const canvas = document.createElement("canvas");
        canvas.tabIndex = 0;
        canvas.setAttribute("aria-label", `Interactive three-dimensional ${selectedModel.name} model`);
        canvas.setAttribute("aria-describedby", "vision-model-instructions");
        host.replaceChildren(canvas);

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.AgXToneMapping;
        renderer.toneMappingExposure = 1.05;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xe8ebe9);
        const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
        const controls = new OrbitControls(camera, canvas);
        controls.enablePan = false;
        controls.enableZoom = true;
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.minPolarAngle = Math.PI * 0.12;
        controls.maxPolarAngle = Math.PI * 0.88;

        const pmrem = new THREE.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        scene.environment = pmrem.fromScene(room).texture;
        scene.environmentIntensity = 0.58;
        room.dispose();
        pmrem.dispose();
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
        keyLight.position.set(4, 6, 5);
        scene.add(keyLight, new THREE.HemisphereLight(0xffffff, 0x8c928d, 1.1));

        const draco = new DRACOLoader();
        draco.setDecoderPath("/draco/");
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);
        const gltf = await loader.loadAsync(selectedModel.url);
        if (!active) {
          gltf.scene.traverse((item) => {
            if (item instanceof THREE.Mesh) item.geometry.dispose();
          });
          renderer.dispose();
          draco.dispose();
          canvas.remove();
          return;
        }

        const model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const centre = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        model.position.sub(centre);
        model.updateMatrixWorld(true);
        model.traverse((item) => {
          if (item instanceof THREE.Mesh) {
            item.castShadow = false;
            item.receiveShadow = false;
          }
        });

        const turntable = new THREE.Group();
        turntable.add(model);
        scene.add(turntable);
        const frameSize = Math.max(size.x, size.y, size.z);
        const baseDistance = Math.max(frameSize * 1.72, 1.4);
        const baseVector = new THREE.Vector3(0.92, 0.38, 1).normalize();
        camera.far = Math.max(25, baseDistance * 5);
        camera.updateProjectionMatrix();

        let animationFrame = 0;
        let resumeTimer = 0;
        let sectionInView = true;
        let previousFrameTime = 0;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let motionEnabled = !reducedMotion.matches;
        const render = () => renderer.render(scene, camera);
        const fitView = () => {
          const rect = host.getBoundingClientRect();
          const aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
          const distance = baseDistance * Math.max(1, 1.34 / aspect);
          turntable.rotation.set(0.05, -0.48, 0);
          camera.position.copy(baseVector).multiplyScalar(distance);
          camera.lookAt(0, 0, 0);
          controls.target.set(0, 0, 0);
          controls.minDistance = distance * 0.62;
          controls.maxDistance = distance * 2.6;
          controls.update();
          render();
        };
        const shouldAnimate = () => motionEnabled && sectionInView && document.visibilityState === "visible";
        const animate = (frameTime: number) => {
          animationFrame = 0;
          if (!shouldAnimate()) return;
          const frameDelta = previousFrameTime ? Math.min((frameTime - previousFrameTime) / 1000, 0.05) : 0;
          previousFrameTime = frameTime;
          turntable.rotation.y = (turntable.rotation.y + frameDelta * 0.14) % (Math.PI * 2);
          controls.update();
          render();
          animationFrame = requestAnimationFrame(animate);
        };
        const startAnimation = () => {
          if (shouldAnimate() && !animationFrame) {
            previousFrameTime = 0;
            animationFrame = requestAnimationFrame(animate);
          }
        };
        const pauseMotion = () => {
          motionEnabled = false;
          if (animationFrame) cancelAnimationFrame(animationFrame);
          animationFrame = 0;
          render();
        };
        const resumeMotion = () => {
          if (reducedMotion.matches) return;
          motionEnabled = true;
          startAnimation();
          render();
        };
        const pauseForInput = () => {
          window.clearTimeout(resumeTimer);
          if (motionEnabled) pauseMotion();
        };
        const resumeAfterInput = () => {
          if (reducedMotion.matches) return;
          window.clearTimeout(resumeTimer);
          resumeTimer = window.setTimeout(resumeMotion, 1200);
        };
        const rotateWithKeyboard = (event: KeyboardEvent) => {
          if (event.key === "Home") {
            event.preventDefault();
            fitView();
            return;
          }
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          pauseForInput();
          turntable.rotation.y += event.key === "ArrowLeft" ? 0.22 : -0.22;
          render();
          resumeAfterInput();
        };
        const resize = () => {
          const rect = host.getBoundingClientRect();
          renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
          camera.aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
          camera.updateProjectionMatrix();
          render();
        };
        const resizeObserver = new ResizeObserver(resize);
        const modelVisibilityObserver = new IntersectionObserver(([entry]) => {
          sectionInView = entry.isIntersecting;
          startAnimation();
        }, { threshold: 0.1 });
        const onVisibilityChange = () => startAnimation();
        const onMotionPreferenceChange = () => {
          if (reducedMotion.matches) pauseMotion();
          else resumeMotion();
        };

        resizeObserver.observe(host);
        modelVisibilityObserver.observe(host);
        controls.addEventListener("change", render);
        controls.addEventListener("start", pauseForInput);
        controls.addEventListener("end", resumeAfterInput);
        canvas.addEventListener("dblclick", fitView);
        canvas.addEventListener("keydown", rotateWithKeyboard);
        document.addEventListener("visibilitychange", onVisibilityChange);
        reducedMotion.addEventListener("change", onMotionPreferenceChange);
        fitView();
        resize();
        startAnimation();

        disposeScene = () => {
          window.clearTimeout(resumeTimer);
          if (animationFrame) cancelAnimationFrame(animationFrame);
          resizeObserver.disconnect();
          modelVisibilityObserver.disconnect();
          controls.removeEventListener("change", render);
          controls.removeEventListener("start", pauseForInput);
          controls.removeEventListener("end", resumeAfterInput);
          canvas.removeEventListener("dblclick", fitView);
          canvas.removeEventListener("keydown", rotateWithKeyboard);
          document.removeEventListener("visibilitychange", onVisibilityChange);
          reducedMotion.removeEventListener("change", onMotionPreferenceChange);
          controls.dispose();
          scene.traverse((item) => {
            if (item instanceof THREE.Mesh) {
              item.geometry.dispose();
              const materials = Array.isArray(item.material) ? item.material : [item.material];
              materials.forEach((material) => {
                Object.values(material).forEach((value) => {
                  if (value && typeof value === "object" && "isTexture" in value) (value as THREE.Texture).dispose();
                });
                material.dispose();
              });
            }
          });
          scene.environment?.dispose();
          renderer.dispose();
          draco.dispose();
          canvas.remove();
        };
      } catch {
        if (!active) return;
        setStatus(`The ${selectedModel.name} preview could not load. The project boards below remain available.`);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void loadModel();
    }, { rootMargin: "500px 0px" });
    observer.observe(host);

    return () => {
      active = false;
      observer.disconnect();
      disposeScene();
    };
  }, [modelId, selectedModel]);

  return <section className="vision-model" aria-labelledby="vision-model-title">
    <div className="vision-model-copy">
      <p className="label">Interactive anatomy models</p>
      <h2 id="vision-model-title">See injury and reconstruction.</h2>
      <p>Two of George Ma’s ACL study models bring the Visual Bridge journey into the same spatial frame: first the injury, then the reconstructed state. They are educational visualisations, not diagnostic tools.</p>
      <div className="vision-model-options" role="group" aria-label="Choose an ACL anatomy model">
        {(Object.keys(models) as ModelId[]).map((id) => <button className="vision-model-option" type="button" key={id} aria-pressed={modelId === id} onClick={() => setModelId(id)}>{models[id].label}</button>)}
      </div>
      <p className="vision-model-selection" aria-live="polite"><strong>{selectedModel.name}</strong><span>{selectedModel.detail}</span></p>
      <p className="vision-model-instructions" id="vision-model-instructions">Drag to orbit. Scroll or pinch to zoom. Arrow keys rotate. Home or double-click resets.</p>
    </div>
    <div className="vision-model-stage" ref={stage} role="group" aria-label={`Interactive ${selectedModel.name} model viewer`}>
      {status && <p className="vision-model-status" role="status">{status}</p>}
    </div>
  </section>;
}
