import { fabric } from "fabric";
import { showMessage } from "../../../utils/showMessage.js";

const PATH_TYPES = new Set(["angle", "arch", "rise", "wave", "flag"]);
const clampCurve = (curve) => {
    const number = Number(curve);
    return Number.isFinite(number) ? Math.min(100, Math.max(0, number)) : 50;
};

function createPathData(type, width, amplitude) {
    switch (type) {
        case "angle":
            return `M 0 ${amplitude / 2} L ${width} ${-amplitude / 2}`;
        case "arch":
            return `M 0 0 Q ${width / 2} ${-amplitude * 2} ${width} 0`;
        case "rise":
            return `M 0 ${amplitude / 2} C ${width / 3} ${amplitude / 2} ${width * 2 / 3} ${-amplitude / 2} ${width} ${-amplitude / 2}`;
        case "wave":
            return `M 0 0 C ${width / 6} ${-amplitude * 4 / 3} ${width / 3} ${-amplitude * 4 / 3} ${width / 2} 0 C ${width * 2 / 3} ${amplitude * 4 / 3} ${width * 5 / 6} ${amplitude * 4 / 3} ${width} 0`;
        case "flag":
            return `M 0 0 C ${width / 4} ${amplitude * 4 / 3} ${width * 3 / 4} ${-amplitude * 4 / 3} ${width} 0`;
    }
}

function makePath(data) {
    return new fabric.Path(data, { fill: "", stroke: "", selectable: false, evented: false });
}

function createTransformPath(type, textWidth, fontSize, curve) {
    const amplitude = Math.min(fontSize * curve / 100, textWidth / 8);
    const targetLength = textWidth + 0.05;
    let low = 0;
    let high = targetLength;
    for (let i = 0; i < 24; i++) {
        const width = (low + high) / 2;
        const path = makePath(createPathData(type, width, amplitude));
        const segments = fabric.util.getPathSegmentsInfo(path.path);
        if (segments[segments.length - 1].length < targetLength) low = width;
        else high = width;
    }
    return makePath(createPathData(type, (low + high) / 2, amplitude));
}

function createCirclePath(textWidth, fontSize, directionInverted) {
    let radius = Math.max(textWidth / (2 * Math.PI), fontSize / 2);
    const sweep = directionInverted ? 0 : 1;
    const circle = () => makePath(
        `M 0 ${radius} A ${radius} ${radius} 0 1 ${sweep} ${radius * 2} ${radius} A ${radius} ${radius} 0 1 ${sweep} 0 ${radius}`,
    );
    const segments = fabric.util.getPathSegmentsInfo(circle().path);
    radius *= Math.max(1, (textWidth + 0.05) / segments[segments.length - 1].length);
    return circle();
}

function distortionScale(text, lineIndex, charIndex) {
    const line = text._textLines[lineIndex] ?? [];
    const progress = line.length > 1 ? Math.min(charIndex, line.length - 1) / (line.length - 1) : 0.5;
    const strength = clampCurve(text.textTransform?.curve ?? 50) / 100;
    return 1 + (progress * 2 - 1) * strength * 0.5;
}

/**
 * Restore the character-size distortion renderer after loading a text object.
 * @param {fabric.Text} text Text with a distortion transform.
 */
export function restoreDistortion(text) {
    if (text.__textDistortion || text.textTransform?.type !== "distort") return;
    const original = {
        getCompleteStyleDeclaration: text.getCompleteStyleDeclaration,
        getValueOfPropertyAt: text.getValueOfPropertyAt,
        isEmptyStyles: text.isEmptyStyles,
        _renderChar: text._renderChar,
    };
    text.__textDistortion = original;
    text.getCompleteStyleDeclaration = function (lineIndex, charIndex) {
        const style = original.getCompleteStyleDeclaration.call(this, lineIndex, charIndex);
        const size = style.fontSize;
        style.fontSize *= distortionScale(this, lineIndex, charIndex);
        style.deltaY = (style.deltaY || 0) + (style.fontSize - size) * 0.8;
        return style;
    };
    text.getValueOfPropertyAt = function (lineIndex, charIndex, property) {
        const value = original.getValueOfPropertyAt.call(this, lineIndex, charIndex, property);
        if (property === "fontSize") return value * distortionScale(this, lineIndex, charIndex);
        if (property === "deltaY") {
            const size = original.getValueOfPropertyAt.call(this, lineIndex, charIndex, "fontSize");
            return (value || 0) + size * (distortionScale(this, lineIndex, charIndex) - 1) * 0.8;
        }
        return value;
    };
    text.isEmptyStyles = () => false;
    text._renderChar = function (method, ctx, lineIndex, charIndex, ...args) {
        const size = original.getValueOfPropertyAt.call(this, lineIndex, charIndex, "fontSize");
        ctx.save();
        ctx.translate(0, size * (distortionScale(this, lineIndex, charIndex) - 1) * 0.8);
        original._renderChar.call(this, method, ctx, lineIndex, charIndex, ...args);
        ctx.restore();
    };
}

function clearDistortion(text) {
    const original = text.__textDistortion;
    if (!original) return;
    text.getCompleteStyleDeclaration = original.getCompleteStyleDeclaration;
    text.getValueOfPropertyAt = original.getValueOfPropertyAt;
    text.isEmptyStyles = original.isEmptyStyles;
    text._renderChar = original._renderChar;
    delete text.__textDistortion;
}

/**
 * Apply or remove a text transformation.
 * @param {fabric.Text} text Text to transform.
 * @param {object} value Transformation type and parameters.
 * @returns {boolean} Whether the transformation was applied.
 */
export function transformText(text, value) {
    if (!value || !["normal", "circle", "distort", "custom", ...PATH_TYPES].includes(value.type)) {
        console.warn("Unsupported text transformation:", value?.type);
        showMessage.warning("Unsupported text transformation.");
        return false;
    }
    if (value.type !== "normal" && text.text.includes("\n")) {
        console.warn("Text transformations currently require a single line of text.");
        showMessage.warning("Text transformations currently require a single line of text.");
        return false;
    }

    if (text.__textDistortion) {
        clearDistortion(text);
        text.initDimensions();
    }
    const width = Math.max(text.getLineWidth(0), 1);
    const fontSize = text.fontSize || 30;
    const curve = clampCurve(value.curve ?? 50);
    const previousPath = text.path;
    text.textTransform = { ...value, curve };

    let path = null;
    if (value.type === "custom") {
        // Keep the current path so it can be refined; seed one when there is none.
        const commands = value.fabricPath ?? previousPath?.path;
        path = commands
            ? makePath(JSON.parse(JSON.stringify(commands)))
            : createTransformPath("rise", width, fontSize, curve);
        text.textTransform.fabricPath = JSON.parse(JSON.stringify(path.path));
    } else if (value.type === "circle") {
        path = createCirclePath(width, fontSize, value.directionInverted);
    } else if (PATH_TYPES.has(value.type)) {
        path = createTransformPath(value.type, width, fontSize, curve);
    } else if (value.type === "distort") {
        restoreDistortion(text);
    }

    text.set({
        path,
        pathStartOffset: 0,
        pathSide: "left",
        pathAlign: path ? "center" : "baseline",
    });
    return true;
}
