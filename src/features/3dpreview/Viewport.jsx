import "../../assets/css/three-d-preview.css"
import {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from "react";
import { initializeThreeD, loadModel } from "./controll/previewControll";

export const Viewport = forwardRef(function Viewport({ config }, ref) {
    const hostRef = useRef(null);
    const runtimeRef = useRef(null);
    const [status, setStatus] = useState({ type: "loading", message: "Loading preview..." });

    useImperativeHandle(ref, () => ({
        reset() {
            const runtime = runtimeRef.current;
            if (!runtime) return;
            runtime.controls.reset();
            runtime.controls.update();
            runtime.render();
        },
    }), []);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        setStatus({ type: "loading", message: "Loading preview..." });
        const runtime = initializeThreeD({ config });
        if (!runtime) {
            setStatus({ type: "error", message: "WebGL is unavailable in this browser." });
            return;
        }

        let disposed = false;
        let frameId;
        const render = runtime.render;
        runtime.render = () => {
            if (!disposed) render();
        };
        runtimeRef.current = runtime;
        host.appendChild(runtime.rendererDomElement);

        const resize = () => {
            const width = host.clientWidth;
            const height = host.clientHeight;
            if (!width || !height) return;
            runtime.renderer.setSize(width, height, false);
            runtime.camera.aspect = width / height;
            runtime.camera.updateProjectionMatrix();
            runtime.render();
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
        resize();

        const animate = () => {
            runtime.controls.update();
            frameId = window.requestAnimationFrame(animate);
        };
        runtime.controls.addEventListener("change", runtime.render);
        frameId = window.requestAnimationFrame(animate);

        const cancelModelLoad = loadModel(runtime, config.modelUrl, {
            onLoaded: () => setStatus({ type: "ready", message: "Preview loaded." }),
            onError: () => setStatus({ type: "error", message: "Garment model could not be loaded." }),
        });

        return () => {
            disposed = true;
            cancelModelLoad();
            window.cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            runtime.controls.removeEventListener("change", runtime.render);
            runtime.controls.dispose();
            runtime.renderer.dispose();
            runtime.renderer.forceContextLoss();
            if (runtime.rendererDomElement.parentNode === host) {
                host.removeChild(runtime.rendererDomElement);
            }
            runtimeRef.current = null;
        };
    }, [config]);
    return (
        <div className="three-d-viewport" ref={hostRef}>
            {status.type !== "ready" && (
                <div className={`three-d-status ${status.type}`} role={status.type === "error" ? "alert" : "status"}>
                    {status.message}
                </div>
            )}
        </div>
    );
});