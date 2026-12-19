import { fabric } from "fabric";

const EFFECTS = new Set(["drop", "extrude", "outline", "double-outline"]);

function getEffectPadding(shadow) {
    if (shadow.type === "drop") return shadow.offset + shadow.blur * 3;
    if (shadow.type === "extrude") return shadow.offset;
    return shadow.outlineWidth * (shadow.type === "double-outline" ? 3 : 1);
}

function createEffectLayer(width, height, scale) {
    const canvas = fabric.util.createCanvasElement();
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    return canvas;
}

function renderTextShadow(text, ctx, shadow) {
    const padding = getEffectPadding(shadow) + (text.strokeWidth || 0) + 4;
    const width = Math.max(1, text.width + padding * 2);
    const height = Math.max(1, text.height + padding * 2);
    const matrix = ctx.getTransform();
    const scale = Math.min(4, Math.max(1, Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d)));
    let layer = createEffectLayer(width, height, scale);
    let layerCtx = layer.getContext("2d");
    layerCtx.scale(scale, scale);
    layerCtx.translate(width / 2, height / 2);
    text._setTextStyles(layerCtx);

    const originalStyle = text.getCompleteStyleDeclaration;
    const hadOwnStyle = Object.prototype.hasOwnProperty.call(text, "getCompleteStyleDeclaration");
    let strokeWidth = 0;
    text.getCompleteStyleDeclaration = function (lineIndex, charIndex) {
        return {
            ...originalStyle.call(this, lineIndex, charIndex),
            fill: "#fff",
            stroke: "#fff",
            strokeWidth,
        };
    };

    try {
        const draw = (method) => text._renderTextCommon(layerCtx, method);
        const radians = shadow.angle * Math.PI / 180;
        const dx = Math.cos(radians) * shadow.offset;
        const dy = Math.sin(radians) * shadow.offset;

        if (shadow.type === "outline" || shadow.type === "double-outline") {
            if (shadow.outlineWidth > 0) {
                strokeWidth = shadow.outlineWidth * (shadow.type === "double-outline" ? 6 : 2);
                draw("strokeText");
                if (shadow.type === "double-outline") {
                    layerCtx.globalCompositeOperation = "destination-out";
                    strokeWidth = shadow.outlineWidth * 4;
                    draw("strokeText");
                    layerCtx.globalCompositeOperation = "source-over";
                    strokeWidth = shadow.outlineWidth * 2;
                    draw("strokeText");
                }
            }
        } else if (shadow.type === "extrude") {
            const steps = Math.ceil(shadow.offset);
            for (let step = steps; step > 0; step--) {
                layerCtx.save();
                layerCtx.translate(dx * step / steps, dy * step / steps);
                draw("fillText");
                layerCtx.restore();
            }
        } else {
            draw("fillText");
            const blurred = createEffectLayer(width, height, scale);
            const blurCtx = blurred.getContext("2d");
            blurCtx.filter = `blur(${shadow.blur * scale}px)`;
            blurCtx.drawImage(layer, dx * scale, dy * scale);
            layer = blurred;
            layerCtx = blurCtx;
        }
    } finally {
        if (hadOwnStyle) text.getCompleteStyleDeclaration = originalStyle;
        else delete text.getCompleteStyleDeclaration;
    }

    layerCtx.setTransform(1, 0, 0, 1, 0, 0);
    layerCtx.filter = "none";
    layerCtx.globalCompositeOperation = "source-in";
    layerCtx.fillStyle = shadow.color;
    layerCtx.fillRect(0, 0, layer.width, layer.height);
    ctx.drawImage(layer, -width / 2, -height / 2, width, height);
}

/** Install shadow rendering and cache sizing once on Fabric's text prototype. */
export function registerTextShadowRendering() {
    const prototype = fabric.Text.prototype;
    const marker = Symbol.for("product-designer.text-shadow");
    if (prototype[marker]) return;

    const render = prototype._render;
    const cacheDimensions = prototype._getCacheCanvasDimensions;
    const willDrawShadow = prototype.willDrawShadow;
    prototype.cacheProperties = [...prototype.cacheProperties, "textShadow"];
    prototype._render = function (ctx) {
        if (EFFECTS.has(this.textShadow?.type)) {
            renderTextShadow(this, ctx, this.textShadow);
        }
        render.call(this, ctx);
    };
    prototype._getCacheCanvasDimensions = function () {
        const dimensions = cacheDimensions.call(this);
        if (EFFECTS.has(this.textShadow?.type)) {
            const padding = getEffectPadding(this.textShadow) + 4;
            dimensions.x += padding * 2 * dimensions.zoomX;
            dimensions.y += padding * 2 * dimensions.zoomY;
            dimensions.width = Math.ceil(dimensions.x + 2);
            dimensions.height = Math.ceil(dimensions.y + 2);
        }
        return dimensions;
    };
    prototype.willDrawShadow = function () {
        return EFFECTS.has(this.textShadow?.type) || willDrawShadow.call(this);
    };
    Object.defineProperty(prototype, marker, { value: true });
}
