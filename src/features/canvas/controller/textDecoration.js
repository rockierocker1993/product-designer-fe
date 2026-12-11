import { fabric } from "fabric";

const EFFECTS = new Set(["color-cut", "fading-color-cut", "horizontal-line", "oblique-line"]);
const isColorCut = (type) => type === "color-cut" || type === "fading-color-cut";

function renderDecoratedFill(text, ctx, decoration) {
    const padding = (text.strokeWidth || 0) + 4;
    const width = Math.max(1, text.width + padding * 2);
    const height = Math.max(1, text.height + padding * 2);
    const matrix = ctx.getTransform();
    const corners = [
        [-width / 2, -height / 2], [width / 2, -height / 2],
        [-width / 2, height / 2], [width / 2, height / 2],
    ].map(([x, y]) => ({
        x: matrix.a * x + matrix.c * y + matrix.e,
        y: matrix.b * x + matrix.d * y + matrix.f,
    }));
    const left = Math.max(0, Math.floor(Math.min(...corners.map((point) => point.x))));
    const top = Math.max(0, Math.floor(Math.min(...corners.map((point) => point.y))));
    const right = Math.min(ctx.canvas.width, Math.ceil(Math.max(...corners.map((point) => point.x))));
    const bottom = Math.min(ctx.canvas.height, Math.ceil(Math.max(...corners.map((point) => point.y))));
    if (right <= left || bottom <= top) return;
    const layer = fabric.util.createCanvasElement();
    layer.width = right - left;
    layer.height = bottom - top;
    const layerCtx = layer.getContext("2d");
    // Render in the destination pixel grid, including rotation, to preserve glyph edges.
    layerCtx.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e - left, matrix.f - top);
    text._setTextStyles(layerCtx);
    text._renderTextCommon(layerCtx, "fillText");
    layerCtx.globalCompositeOperation = "source-atop";

    if (isColorCut(decoration.type)) {
        const boundary = -text.height / 2 + text.height * decoration.position / 100;
        if (decoration.type === "fading-color-cut" && decoration.weight > 0) {
            const gradient = layerCtx.createLinearGradient(0, boundary - decoration.weight / 2, 0, boundary + decoration.weight / 2);
            gradient.addColorStop(0, "transparent");
            gradient.addColorStop(1, decoration.color);
            layerCtx.fillStyle = gradient;
            layerCtx.fillRect(-width / 2, -height / 2, width, height);
        } else {
            layerCtx.fillStyle = decoration.color;
            layerCtx.fillRect(-width / 2, boundary, width, height / 2 - boundary);
        }
    } else if (decoration.weight > 0) {
        layerCtx.fillStyle = decoration.color;
        const extent = Math.hypot(width, height);
        if (decoration.type === "oblique-line") layerCtx.rotate(-Math.PI / 4);
        for (let y = -extent; y <= extent; y += decoration.weight + decoration.spacing) {
            layerCtx.fillRect(-extent, y, extent * 2, decoration.weight);
        }
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, left, top);
    ctx.restore();
}

/** Install the text decoration renderer once on Fabric's text prototype. */
export function registerTextDecorationRendering() {
    const prototype = fabric.Text.prototype;
    const marker = Symbol.for("product-designer.text-decoration");
    if (prototype[marker]) return;

    const renderFill = prototype._renderTextFill;
    prototype.cacheProperties = [...prototype.cacheProperties, "textDecorationEffect"];
    prototype._renderTextFill = function (ctx) {
        const decoration = this.textDecorationEffect;
        if (!EFFECTS.has(decoration?.type) || (!this.fill && !this.styleHas("fill"))) {
            return renderFill.call(this, ctx);
        }
        const isCut = isColorCut(decoration.type);
        const invalidWeight = decoration.type !== "color-cut" && (!Number.isFinite(decoration.weight) || decoration.weight < 0);
        const invalidDistance = isCut
            ? !Number.isFinite(decoration.position) || decoration.position < 0 || decoration.position > 100
            : !Number.isFinite(decoration.spacing) || decoration.spacing <= 0;
        if (typeof decoration.color !== "string" || invalidWeight || invalidDistance) {
            console.warn("Invalid text decoration:", decoration);
            return renderFill.call(this, ctx);
        }
        if (/^#[0-9a-f]{6}00$/i.test(decoration.color) ||
            (!isCut && decoration.weight === 0) ||
            (decoration.type === "color-cut" && decoration.position === 100)) {
            return renderFill.call(this, ctx);
        }
        renderDecoratedFill(this, ctx, decoration);
    };
    Object.defineProperty(prototype, marker, { value: true });
}
