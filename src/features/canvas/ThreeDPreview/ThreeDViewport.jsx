import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GarmentTextureManager } from "./GarmentTextureManager";

const createFallbackGarment = (color) => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.72, 1.45);
  shape.lineTo(-1.32, 1.12);
  shape.lineTo(-1.58, 0.38);
  shape.lineTo(-1.12, 0.22);
  shape.lineTo(-0.92, 0.82);
  shape.lineTo(-0.82, -1.48);
  shape.lineTo(0.82, -1.48);
  shape.lineTo(0.92, 0.82);
  shape.lineTo(1.12, 0.22);
  shape.lineTo(1.58, 0.38);
  shape.lineTo(1.32, 1.12);
  shape.lineTo(0.72, 1.45);
  shape.quadraticCurveTo(0, 1.72, -0.72, 1.45);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 5,
    bevelSize: 0.035,
    bevelThickness: 0.025,
  });
  geometry.center();
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.72,
    clearcoat: 0.05,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "FallbackGarment";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

const ThreeDViewport = forwardRef(function ThreeDViewport(
  { fabricCanvas, productConfig, garmentColor, className = "" },
  ref,
) {
  const hostRef = useRef(null);
  const runtimeRef = useRef(null);
  const textureManagerRef = useRef(new GarmentTextureManager());
  const garmentColorRef = useRef(garmentColor);
  garmentColorRef.current = garmentColor;
  const [status, setStatus] = useState({ type: "loading", message: "Loading preview..." });

  useImperativeHandle(ref, () => ({
    reset: () => {
      const runtime = runtimeRef.current;
      if (!runtime) return;
      runtime.controls.reset();
      runtime.camera.position.set(...productConfig.cameraPosition);
      runtime.controls.update();
      runtime.render();
    },
  }), [productConfig.cameraPosition]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let frameId = 0;
    let model = null;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#ffffff");

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
    } catch (error) {
      setStatus({ type: "error", message: "WebGL is unavailable in this browser." });
      console.error(error);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    host.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(...productConfig.cameraPosition);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 7;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.set(0, 0, 0);
    controls.update();

    scene.add(new THREE.HemisphereLight("#ffffff", "#d8dde5", 2.2));
    const keyLight = new THREE.DirectionalLight("#ffffff", 3.2);
    keyLight.position.set(3, 5, 6);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#dfe9ff", 1.2);
    fillLight.position.set(-4, 1, 3);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 64),
      new THREE.ShadowMaterial({ opacity: 0.12 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.75;
    floor.receiveShadow = true;
    scene.add(floor);

    const textureManager = textureManagerRef.current;
    textureManager.createTexture();

    const runtime = {
      scene,
      camera,
      renderer,
      controls,
      render: () => renderer.render(scene, camera),
    };
    runtimeRef.current = runtime;

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      runtime.render();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const applyColorAndTexture = (root) => {
      root.traverse((child) => {
        if (!child.isMesh) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        child.material = materials.map((original) => {
          const material = new THREE.MeshBasicMaterial({
            color: garmentColorRef.current,
            side: THREE.DoubleSide,
          });
          material.name = original.name;
          return material;
        });
        child.castShadow = true;
        child.receiveShadow = true;
      });
    };

    const loadModel = () => {
      if (!productConfig.modelUrl) {
        model = createFallbackGarment(garmentColorRef.current);
        model.add(new THREE.Mesh(
          new THREE.CapsuleGeometry(0.34, 0.04, 4, 16),
          new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.8 }),
        ));
        applyColorAndTexture(model);
        scene.add(model);
        setStatus({ type: "ready", message: "" });
        runtime.render();
        return;
      }

      const loader = new GLTFLoader();
      const fallbackModel = createFallbackGarment(garmentColorRef.current);
      applyColorAndTexture(fallbackModel);
      scene.add(fallbackModel);
      loader.load(
        productConfig.modelUrl,
        (gltf) => {
          if (disposed) {
            gltf.scene.traverse((child) => child.geometry?.dispose());
            return;
          }
          model = gltf.scene;
          model.scale.setScalar(3.7460820619932376);
          model.position.set(0, -1.349, 0);
          applyColorAndTexture(model);
          scene.add(model);
          setStatus({ type: "ready", message: "" });
          runtime.render();
        },
        undefined,
        (error) => {
          if (disposed) return;
          console.error("Unable to load 3D garment:", error);
          setStatus({ type: "error", message: "Garment model could not be loaded." });
        },
      );
    };
    loadModel();

    const animate = () => {
      if (disposed) return;
      frameId = window.requestAnimationFrame(animate);
      const changed = controls.update();
      if (changed) runtime.render();
    };
    frameId = window.requestAnimationFrame(animate);
    controls.addEventListener("change", runtime.render);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("change", runtime.render);
      controls.dispose();
      textureManager.dispose();
      scene.traverse((child) => {
        child.geometry?.dispose();
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      runtimeRef.current = null;
    };
  }, [productConfig.modelUrl, productConfig.cameraPosition]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime) return;
    runtime.scene.traverse((child) => {
      if (!child.isMesh) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        material.color.set(garmentColor);
        material.needsUpdate = true;
      });
    });
    runtime.render();
  }, [garmentColor]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime || !fabricCanvas) return;

    let timer = 0;
    const updateTexture = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const boundary = fabricCanvas.designArea ?? fabricCanvas.getObjects().find((object) => object.isDesignBoundary);
        const bounds = boundary && typeof boundary.left === "number"
          ? { left: boundary.left, top: boundary.top, width: boundary.width * (boundary.scaleX ?? 1), height: boundary.height * (boundary.scaleY ?? 1) }
          : null;
        if (textureManagerRef.current.updateFromFabric(fabricCanvas, bounds)) {
          const texture = textureManagerRef.current.texture;
          runtime.scene.traverse((child) => {
            if (!child.isMesh) return;
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            materials.forEach((material) => {
              material.map = texture;
              material.needsUpdate = true;
            });
          });
          runtime.render();
        }
      }, 80);
    };

    updateTexture();
    fabricCanvas.on("after:render", updateTexture);
    fabricCanvas.on("object:modified", updateTexture);
    fabricCanvas.on("object:moving", updateTexture);
    fabricCanvas.on("object:scaling", updateTexture);
    fabricCanvas.on("object:rotating", updateTexture);
    fabricCanvas.on("text:changed", updateTexture);

    return () => {
      window.clearTimeout(timer);
      fabricCanvas.off("after:render", updateTexture);
      fabricCanvas.off("object:modified", updateTexture);
      fabricCanvas.off("object:moving", updateTexture);
      fabricCanvas.off("object:scaling", updateTexture);
      fabricCanvas.off("object:rotating", updateTexture);
      fabricCanvas.off("text:changed", updateTexture);
    };
  }, [fabricCanvas]);

  return (
    <div className={`three-d-viewport ${className}`} ref={hostRef}>
      {status.type !== "ready" && (
        <div className={`three-d-status ${status.type}`} role={status.type === "error" ? "alert" : "status"}>
          {status.message}
        </div>
      )}
    </div>
  );
});

export default ThreeDViewport;
