"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";

export type ModelCoverId = "somepen" | "hip-reduction-simulator";

type ModelCoverConfig = {
  modelUrl: string;
  backdrop: number;
  exposure: number;
  environmentIntensity: number;
  cameraFov: number;
  framing: number;
  cameraVector: [number, number, number];
  restYaw: number;
  entryYaw: number;
  sway: number;
  authoredCamera?: string;
};

const modelCovers: Record<ModelCoverId, ModelCoverConfig> = {
  somepen: {
    modelUrl: "/projects/somepen/somepen-v2.glb",
    backdrop: 0x20211f,
    exposure: 0.86,
    environmentIntensity: 0.12,
    cameraFov: 35,
    framing: 1.5,
    cameraVector: [0.78, 0.4, 1],
    restYaw: -0.24,
    entryYaw: -0.34,
    sway: 0.18,
  },
  "hip-reduction-simulator": {
    modelUrl: "/projects/hip-reduction-simulator/hip-dislocation-simulator-dark-canopy-studio.glb",
    backdrop: 0x181b1f,
    exposure: 0.88,
    environmentIntensity: 0.08,
    cameraFov: 38,
    framing: 1.62,
    cameraVector: [0.9, 0.42, 1.18],
    restYaw: 0.18,
    entryYaw: -0.28,
    sway: 0.12,
    authoredCamera: "Camera_Studio_Hero_34",
  },
};

type ProjectModelCoverProps = {
  projectId: ModelCoverId;
  fallbackSrc: string;
  alt: string;
  active: boolean;
  departing: boolean;
};

export function ProjectModelCover({ projectId, fallbackSrc, alt, active, departing }: ProjectModelCoverProps) {
  const stage = useRef<HTMLDivElement>(null);
  const departureStartedAt = useRef<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    departureStartedAt.current = departing ? performance.now() : null;
  }, [departing]);

  useEffect(() => {
    const host = stage.current;
    if (!host || !active) {
      setReady(false);
      return;
    }

    const config = modelCovers[projectId];
    let mounted = true;
    let animationFrame = 0;
    let disposeScene = () => {};

    const loadModel = async () => {
      try {
        const [THREE, { GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/loaders/DRACOLoader.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);
        if (!mounted) return;

        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        host.replaceChildren(canvas);

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.AgXToneMapping;
        renderer.toneMappingExposure = config.exposure;
        renderer.setClearColor(config.backdrop, 1);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(config.backdrop);
        const camera = new THREE.PerspectiveCamera(config.cameraFov, 1, 0.01, 100);
        const pmrem = new THREE.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        scene.environment = pmrem.fromScene(room).texture;
        scene.environmentIntensity = config.environmentIntensity;
        room.dispose();
        pmrem.dispose();

        const draco = new DRACOLoader();
        draco.setDecoderPath("/draco/");
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);
        const gltf = await loader.loadAsync(config.modelUrl);
        if (!mounted) {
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

        const authoredCamera = config.authoredCamera ? model.getObjectByName(config.authoredCamera) : undefined;
        const authoredPosition = authoredCamera?.getWorldPosition(new THREE.Vector3());
        if (authoredCamera instanceof THREE.PerspectiveCamera) camera.fov = authoredCamera.fov;

        const embeddedLights: THREE.Light[] = [];
        model.traverse((item) => {
          if (item instanceof THREE.Light) embeddedLights.push(item);
          if (item instanceof THREE.Mesh) {
            item.castShadow = false;
            item.receiveShadow = false;
          }
        });
        embeddedLights.forEach((light) => {
          const position = light.getWorldPosition(new THREE.Vector3());
          const quaternion = light.getWorldQuaternion(new THREE.Quaternion());
          light.parent?.remove(light);
          scene.add(light);
          light.position.copy(position);
          light.quaternion.copy(quaternion);
          if (projectId === "hip-reduction-simulator") {
            if (light instanceof THREE.DirectionalLight) light.intensity = Math.min(light.intensity * 0.0009, 1.5);
            if (light instanceof THREE.PointLight || light instanceof THREE.SpotLight) light.intensity = Math.min(light.intensity * 0.008, 6);
          }
        });

        const turntable = new THREE.Group();
        turntable.add(model);
        scene.add(turntable);
        const mixer = gltf.animations[0] ? new THREE.AnimationMixer(model) : null;
        mixer?.clipAction(gltf.animations[0]).play();

        const fallbackDistance = Math.max(size.x, size.y, size.z) * config.framing;
        const basePosition = authoredPosition ?? new THREE.Vector3(...config.cameraVector).multiplyScalar(fallbackDistance);
        const baseDistance = Math.max(basePosition.length(), fallbackDistance * 0.7);
        camera.far = Math.max(25, baseDistance * 4);
        camera.updateProjectionMatrix();

        let isVisible = true;
        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        let motionEnabled = !motionQuery.matches;
        let lastFrameTime = 0;
        let startedAt = performance.now();

        let responsiveDistance = baseDistance;
        const render = () => renderer.render(scene, camera);
        const applyCamera = (departureProgress = 0) => {
          camera.position.copy(basePosition).normalize().multiplyScalar(responsiveDistance * (1 - departureProgress * 0.35));
          camera.lookAt(0, size.y * departureProgress * 0.06, 0);
        };
        const frameModel = (elapsed: number, departureProgress = 0) => {
          const entrance = Math.min(elapsed / 1.1, 1);
          const easedEntrance = 1 - Math.pow(1 - entrance, 3);
          const loopTime = Math.max(0, elapsed - 1.1);
          turntable.rotation.y = config.restYaw + config.entryYaw * (1 - easedEntrance) + Math.sin(loopTime * 0.36) * config.sway + departureProgress * 0.16;
          turntable.position.y = Math.sin(loopTime * 0.72) * size.y * 0.006 + departureProgress * size.y * 0.02;
        };
        const fitView = () => {
          const rect = host.getBoundingClientRect();
          const aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
          responsiveDistance = baseDistance * Math.max(1, 1.25 / aspect);
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
          applyCamera();
        };
        const getDepartureProgress = (frameTime: number) => {
          const departureStart = departureStartedAt.current;
          if (!departureStart) return 0;
          const progress = Math.min(Math.max((frameTime - departureStart) / 500, 0), 1);
          return progress * progress;
        };
        const shouldAnimate = () => motionEnabled && isVisible && document.visibilityState === "visible";
        const draw = (frameTime: number) => {
          animationFrame = 0;
          if (!shouldAnimate()) return;
          const frameDelta = lastFrameTime ? Math.min((frameTime - lastFrameTime) / 1000, 0.05) : 0;
          lastFrameTime = frameTime;
          const departureProgress = getDepartureProgress(frameTime);
          frameModel((frameTime - startedAt) / 1000, departureProgress);
          applyCamera(departureProgress);
          mixer?.update(frameDelta * 0.6);
          render();
          animationFrame = requestAnimationFrame(draw);
        };
        const startAnimation = () => {
          if (shouldAnimate() && !animationFrame) {
            lastFrameTime = 0;
            animationFrame = requestAnimationFrame(draw);
          }
        };
        const renderStill = () => {
          frameModel(1.1);
          applyCamera();
          render();
        };
        const resize = () => {
          const rect = host.getBoundingClientRect();
          renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
          fitView();
          renderStill();
        };
        const resizeObserver = new ResizeObserver(resize);
        const onVisibilityChange = () => startAnimation();
        const onMotionPreferenceChange = () => {
          motionEnabled = !motionQuery.matches;
          if (!motionEnabled) {
            if (animationFrame) cancelAnimationFrame(animationFrame);
            animationFrame = 0;
            renderStill();
            return;
          }
          startedAt = performance.now();
          startAnimation();
        };
        const visibilityObserver = new IntersectionObserver(([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible) startAnimation();
        }, { threshold: 0.1 });

        resizeObserver.observe(host);
        visibilityObserver.observe(host);
        document.addEventListener("visibilitychange", onVisibilityChange);
        motionQuery.addEventListener("change", onMotionPreferenceChange);
        fitView();
        resize();
        renderStill();
        setReady(true);
        startAnimation();

        disposeScene = () => {
          if (animationFrame) cancelAnimationFrame(animationFrame);
          resizeObserver.disconnect();
          visibilityObserver.disconnect();
          document.removeEventListener("visibilitychange", onVisibilityChange);
          motionQuery.removeEventListener("change", onMotionPreferenceChange);
          mixer?.stopAllAction();
          mixer?.uncacheRoot(model);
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
        if (mounted) setReady(false);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer?.disconnect();
      void loadModel();
    }, { rootMargin: "260px 0px" });
    observer.observe(host);

    return () => {
      mounted = false;
      observer?.disconnect();
      disposeScene();
    };
  }, [active, projectId]);

  return <div className={`trio-cover trio-cover-${projectId} ${ready ? "is-model-ready" : ""}`}>
    <img src={fallbackSrc} alt={alt}/>
    <div className="trio-model-canvas" ref={stage} aria-hidden="true"/>
    <span className="trio-model-tag" aria-hidden="true">3D object</span>
  </div>;
}
