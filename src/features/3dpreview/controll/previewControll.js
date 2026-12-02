import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const initializeThreeD = ({ config }) => {
    const renderer = buildWebGLRender();
    if (!renderer) {
        return;
    }
    const rendererDomElement = renderer.domElement;
    const scene = buildScene();
    const camera = buildCamera(config.cameraPosition);
    const controls = buildControls(camera, rendererDomElement);
    return { renderer, rendererDomElement, scene, camera, controls, render: () => renderer.render(scene, camera) };
};

function buildWebGLRender() {
    try {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: false });
        // Mengatur pixel ratio renderer berdasarkan kepadatan pixel layar.
        // Maksimal 2 untuk menjaga keseimbangan kualitas visual dan performa GPU.
        /*
            Ini mengatur kepadatan pixel rendering berdasarkan layar perangkat.
            Contohnya:
            Device	devicePixelRatio	Yang digunakan
            Monitor biasa	1	1
            Retina display	2	2
            Smartphone high density	3	2
            Smartphone tertentu	4	2

            Kenapa menggunakan Math.min(..., 2)?

            Karena semakin tinggi pixel ratio, semakin banyak pixel yang harus dirender GPU.

            Misalnya viewport 800 × 600:
            - Pixel ratio 1 = 480.000 pixel.
            - Pixel ratio 2 = 1.920.000 pixel.
            - Pixel ratio 3 = 4.320.000 pixel.
            Pixel ratio 3 membutuhkan 9 kali pixel dibanding pixel ratio 1.

            Jadi pembatasan maksimal 2 merupakan kompromi antara kualitas visual dan performa.
        */
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // Mengatur color space output ke sRGB agar warna yang dirender
        // sesuai dengan standar warna monitor dan browser.
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        // Menonaktifkan Shadow Mapping untuk mengurangi beban rendering GPU.
        // Objek tidak akan menghasilkan bayangan melalui shadow mapping.
        renderer.shadowMap.enabled = false;

        // Menentukan algoritma Shadow Mapping menggunakan Percentage-Closer Filtering (PCF).
        // Konfigurasi ini tidak berpengaruh selama shadowMap.enabled bernilai false.
        renderer.shadowMap.type = THREE.PCFShadowMap;
        return renderer;
    } catch (error) {
        console.error("Unable to initialize the WebGL renderer:", error);
        return null;
    }
}

function buildCamera(cameraPosition) {
    // Membuat Perspective Camera untuk menampilkan objek 3D
    // menggunakan perspektif seperti pandangan mata manusia.
    const camera = new THREE.PerspectiveCamera(
        25,   // Field of View (FOV) dalam derajat.
        // Semakin kecil nilainya, semakin sempit sudut pandang kamera.
        1,    // Aspect Ratio (lebar / tinggi viewport).
        // Nilai 1 berarti viewport berbentuk persegi.
        0.1,  // Near Clipping Plane.
        // Objek yang lebih dekat dari jarak ini tidak akan dirender.
        100   // Far Clipping Plane.
        // Objek yang lebih jauh dari jarak ini tidak akan dirender.
    );
    camera.position.set(...cameraPosition);
    return camera;
}

function buildControls(camera, rendererDomElement) {
    // Membuat OrbitControls untuk mengontrol pergerakan kamera
    // melalui interaksi mouse atau touch pada HTML Canvas.
    const controls = new OrbitControls(camera, rendererDomElement);
    // Mengaktifkan efek damping (inertia) agar pergerakan kamera
    // terasa lebih smooth ketika pengguna melepas mouse atau touch.
    controls.enableDamping = true;
    // Mengatur tingkat damping.
    // Semakin besar nilainya, semakin cepat efek inertia berhenti.
    controls.dampingFactor = 0.08;
    // Menonaktifkan fitur pan agar pengguna tidak bisa
    // menggeser posisi fokus kamera dari objek 3D.
    controls.enablePan = false;
    // Mengatur jarak zoom minimum kamera terhadap target.
    // Kamera tidak dapat melakukan zoom lebih dekat dari 3.2 unit.
    controls.minDistance = 3.2;
    // Mengatur jarak zoom maksimum kamera terhadap target.
    // Kamera tidak dapat melakukan zoom lebih jauh dari 7 unit.
    controls.maxDistance = 7;
    // Mengatur batas minimum rotasi vertikal kamera (Polar Angle).
    // Kamera tidak dapat melihat objek terlalu dari atas.
    // Math.PI * 0.28 = sekitar 50.4 derajat.
    controls.minPolarAngle = Math.PI * 0.28;
    // Mengatur batas maksimum rotasi vertikal kamera (Polar Angle).
    // Kamera tidak dapat melihat objek terlalu dari bawah.
    // Math.PI * 0.72 = sekitar 129.6 derajat.
    controls.maxPolarAngle = Math.PI * 0.72;
    // Menentukan titik pusat orbit kamera pada koordinat (0, 0, 0).
    // Kamera akan selalu berputar mengelilingi titik ini.
    controls.target.set(0, -1.5, 0);
    // Memperbarui posisi dan orientasi kamera berdasarkan konfigurasi controls.
    controls.update();
    return controls;
}

function buildScene() {
    // Membuat Scene sebagai wadah utama seluruh objek 3D.
    const scene = new THREE.Scene();
    // Mengatur warna background scene menjadi putih.
    scene.background = new THREE.Color("#ffffff");
    // Membuat HemisphereLight (cahaya lingkungan).
    // Warna pertama: warna cahaya dari atas.
    // Warna kedua: warna cahaya dari bawah.
    // Intensitas: 2.2.
    // Berguna untuk memberikan pencahayaan merata pada objek.
    scene.add(new THREE.HemisphereLight("#ffffff", "#d8dde5", 2.2));
    // Membuat DirectionalLight sebagai sumber cahaya utama (Key Light).
    const keyLight = new THREE.DirectionalLight("#ffffff", 3.2);
    // Mengatur posisi sumber cahaya pada koordinat X, Y, Z.
    // Cahaya datang dari arah kanan atas depan.
    keyLight.position.set(3, 5, 6);
    // Mengaktifkan kemampuan objek ini untuk menghasilkan bayangan.
    // Renderer dan objek juga harus dikonfigurasi agar shadow berfungsi.
    keyLight.castShadow = true;
    // Menambahkan cahaya utama ke dalam scene.
    scene.add(keyLight);
    // Membuat DirectionalLight tambahan (Fill Light).
    // Warnanya sedikit kebiruan dengan intensitas 1.2.
    // Berfungsi mengurangi area gelap pada sisi objek yang tidak terkena Key Light.
    const fillLight = new THREE.DirectionalLight("#dfe9ff", 1.2);
    // Menentukan posisi Fill Light di sisi kiri objek.
    fillLight.position.set(-4, 1, 3);
    // Menambahkan Fill Light ke dalam scene.
    scene.add(fillLight);
    // Membuat lantai berbentuk lingkaran dengan radius 2.2
    // dan 64 segmen agar bentuknya terlihat halus.
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64),
        // Menggunakan ShadowMaterial agar lantai hanya menampilkan bayangan,
        // bukan permukaan dengan warna solid.
        // Opacity 0.12 berarti bayangan terlihat cukup transparan.
        new THREE.ShadowMaterial({ opacity: 0.12 }),
    );
    // Memutar lantai 90 derajat pada sumbu X.
    // CircleGeometry secara default menghadap ke arah sumbu Z.
    // Rotasi ini membuatnya menjadi lantai horizontal (sumbu X-Z).
    floor.rotation.x = -Math.PI / 2;
    // Mengatur posisi lantai pada ketinggian Y = -1.75.
    floor.position.y = -1.75;
    // Mengizinkan lantai menerima bayangan dari objek 3D.
    floor.receiveShadow = true;
    // Menambahkan lantai ke dalam scene.
    scene.add(floor);
    // Mengembalikan scene yang sudah dibuat.
    return scene;
}

export const loadModel = (runtime, modelUrl, { onLoaded, onError } = {}) => {
    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
        modelUrl,
        (gltf) => {
            const model = gltf.scene;
            if (disposed) {
                disposeModel(model);
                return;
            }

            // Transformasi model.
            model.scale.setScalar(3.746);
            model.position.set(0, -1.349, 0);

            // Konfigurasi mesh.
            model.traverse((child) => {
                if (!child.isMesh) return;
                child.visible = true;
                child.castShadow = true;
                child.receiveShadow = true;
                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                materials.forEach((material) => {
                    material.side = THREE.DoubleSide;
                    material.visible = true;
                    material.needsUpdate = true;
                });
            });
            
            // Tambahkan model ke scene.
            runtime.scene.add(model);

            // Fokus kamera ke model.
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());

            runtime.controls.target.copy(center);
            runtime.camera.position.set(
                center.x,
                center.y,
                center.z + 6
            );

            runtime.controls.update();
            runtime.render();
            onLoaded?.();

            console.log("Garment loaded:", model);
        },
        undefined,
        (error) => {
            if (disposed) return;
            console.error("Unable to load garment:", error);
            onError?.(error);
        }
    );

    return () => {
        disposed = true;
    };
};

function disposeModel(root) {
    root.traverse((child) => {
        child.geometry?.dispose();
        const materials = Array.isArray(child.material)
            ? child.material
            : [child.material];
        materials.forEach((material) => material?.dispose());
    });
}