
import { fabric } from 'fabric';

/**
 * Creates a rounded rectangle with CSS-like border radius.
 *
 * @param {Object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number|string|Array|Object} options.borderRadius
 * @returns {string} SVG path data.
 */
export function createPathRoundedShape({
    width,
    height,
    borderRadius = 0,
    left = 0,
    top = 0,
    scaleX = 1,
    scaleY = 1,
}) {
    const normalizeRadius = (radius) => {
        if (typeof radius === 'number') {
            return {
                topLeft: radius,
                topRight: radius,
                bottomRight: radius,
                bottomLeft: radius,
            };
        }

        if (typeof radius === 'string' && radius.endsWith('%')) {
            const percentage = parseFloat(radius) / 100;
            const value = Math.min(width, height) * percentage;

            return normalizeRadius(value);
        }

        if (Array.isArray(radius)) {
            const [tl = 0, tr = tl, br = tl, bl = tr] = radius;

            return {
                topLeft: tl,
                topRight: tr,
                bottomRight: br,
                bottomLeft: bl,
            };
        }

        return {
            topLeft: radius?.topLeft ?? 0,
            topRight: radius?.topRight ?? 0,
            bottomRight: radius?.bottomRight ?? 0,
            bottomLeft: radius?.bottomLeft ?? 0,
        };
    };

    const radius = normalizeRadius(borderRadius);
    const x = Object.fromEntries(Object.entries(radius).map(([corner, value]) => [corner, Math.max(0, value) / scaleX]));
    const y = Object.fromEntries(Object.entries(radius).map(([corner, value]) => [corner, Math.max(0, value) / scaleY]));

    // CSS behavior: prevent overlapping corner radii.
    const ratios = [
        x.topLeft + x.topRight ? width / (x.topLeft + x.topRight) : Infinity,
        x.bottomLeft + x.bottomRight ? width / (x.bottomLeft + x.bottomRight) : Infinity,
        y.topLeft + y.bottomLeft ? height / (y.topLeft + y.bottomLeft) : Infinity,
        y.topRight + y.bottomRight ? height / (y.topRight + y.bottomRight) : Infinity,
    ];

    const scale = Math.min(1, ...ratios);
    const right = left + width;
    const bottom = top + height;

    const path = [
        `M ${left + x.topLeft * scale} ${top}`,
        `L ${right - x.topRight * scale} ${top}`,
        `Q ${right} ${top} ${right} ${top + y.topRight * scale}`,
        `L ${right} ${bottom - y.bottomRight * scale}`,
        `Q ${right} ${bottom} ${right - x.bottomRight * scale} ${bottom}`,
        `L ${left + x.bottomLeft * scale} ${bottom}`,
        `Q ${left} ${bottom} ${left} ${bottom - y.bottomLeft * scale}`,
        `L ${left} ${top + y.topLeft * scale}`,
        `Q ${left} ${top} ${left + x.topLeft * scale} ${top}`,
        'Z',
    ].join(' ');

    return path;
}

function getRoundedRectPath(rect) {
    return createPathRoundedShape({
        width: rect.width,
        height: rect.height,
        left: -rect.width / 2,
        top: -rect.height / 2,
        borderRadius: rect.shapeRadius
    });
}

/** Render and export per-corner radii without replacing the selected rectangle. */
export function registerRoundedRectRendering() {
    const prototype = fabric.Rect.prototype;
    const marker = Symbol.for("product-designer.rounded-rect");
    if (prototype[marker]) return;

    const render = prototype._render;
    const toSVG = prototype._toSVG;
    prototype.cacheProperties = [...prototype.cacheProperties, "shapeRadius"];
    prototype.stateProperties = [...prototype.stateProperties, "shapeRadius"];
    prototype._render = function (ctx) {
        if (!this.shapeRadius) return render.call(this, ctx);

        const path = fabric.util.parsePath(getRoundedRectPath(this));
        ctx.beginPath();
        path.forEach(([command, ...args]) => {
            if (command === "M") ctx.moveTo(...args);
            else if (command === "L") ctx.lineTo(...args);
            else if (command === "Q") ctx.quadraticCurveTo(...args);
            else if (command === "Z") ctx.closePath();
        });
        this._renderPaintInOrder(ctx);
    };
    prototype._toSVG = function () {
        if (!this.shapeRadius) return toSVG.call(this);
        return ['<path ', 'COMMON_PARTS', 'd="', getRoundedRectPath(this), '" />\n'];
    };
    Object.defineProperty(prototype, marker, { value: true });
}


export function getShapeShadow(object, defaults) {
    const shadow = object.get("shadow");
    if (!shadow) return { ...defaults };

    const offsetX = shadow.offsetX ?? 0;
    const offsetY = shadow.offsetY ?? 0;
    const vectorOffset = Math.hypot(offsetX, offsetY);
    const vectorAngle = (Math.atan2(offsetY, offsetX) * 180 / Math.PI + 360) % 360;
    const savedAngle = object.get("shapeShadowAngle");
    const matchingAngle = Number.isFinite(savedAngle) &&
        (vectorOffset === 0 || Math.abs(((savedAngle - vectorAngle + 540) % 360) - 180) < 1e-8);

    return {
        color: shadow.color ?? defaults.color,
        offset: shadow.offset ?? Number(vectorOffset.toFixed(6)),
        angle: shadow.angle ?? (matchingAngle ? savedAngle : vectorOffset ? Number(vectorAngle.toFixed(6)) : defaults.angle),
        blur: shadow.blur ?? defaults.blur,
    };
}

export function toFabricShapeShadow(value, previousShadow) {
    const radians = value.angle * Math.PI / 180;
    return {
        ...(previousShadow?.toObject?.() ?? {}),
        color: value.color,
        blur: value.blur,
        offsetX: Math.cos(radians) * value.offset,
        offsetY: Math.sin(radians) * value.offset,
    };
}
