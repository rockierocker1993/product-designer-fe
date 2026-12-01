import "../../assets/css/three-d-preview.css"
import { useRef, useState, useEffect } from "react";
import { initialzeThreeD, loadModel } from "./controll/previewControll";

export const Viewport = ({ config }) => {
    const hostRef = useRef(null);
    const runtimeRef = useRef(null);
    const [status, setStatus] = useState({ type: "loading", message: "Loading preview..." });


    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const runtime = initialzeThreeD({ config });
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

        loadModel(runtime, config.modelUrl);
        setStatus({ type: "ready", message: "Preview loaded." });

        return () => {
            disposed = true;
            window.cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            runtime.controls.removeEventListener("change", runtime.render);
            runtime.controls.dispose();
            runtime.renderer.dispose();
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
};