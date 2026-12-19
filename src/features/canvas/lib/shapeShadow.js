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
