
import { fabric } from 'fabric';

/**
 * Creates a rounded rectangle with CSS-like border radius.
 *
 * @param {Object} options
 * @param {number} options.width
 * @param {number} options.height
 * @param {number|string|Array|Object} options.borderRadius
 * @returns {fabric.Path}
 */
export function createPathRoundedShape({
    width,
    height,
    borderRadius = 0,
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

    // CSS behavior: prevent overlapping corner radii.
    const ratios = [
        width / (radius.topLeft + radius.topRight || Infinity),
        width / (radius.bottomLeft + radius.bottomRight || Infinity),
        height / (radius.topLeft + radius.bottomLeft || Infinity),
        height / (radius.topRight + radius.bottomRight || Infinity),
    ];

    const scale = Math.min(1, ...ratios);

    const tl = radius.topLeft * scale;
    const tr = radius.topRight * scale;
    const br = radius.bottomRight * scale;
    const bl = radius.bottomLeft * scale;

    const path = [
        `M ${tl} 0`,
        `L ${width - tr} 0`,
        `Q ${width} 0 ${width} ${tr}`,
        `L ${width} ${height - br}`,
        `Q ${width} ${height} ${width - br} ${height}`,
        `L ${bl} ${height}`,
        `Q 0 ${height} 0 ${height - bl}`,
        `L 0 ${tl}`,
        `Q 0 0 ${tl} 0`,
        'Z',
    ].join(' ');

    return path;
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
