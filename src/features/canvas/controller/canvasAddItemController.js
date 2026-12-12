import { fabric } from "fabric";
import { showLoading, hideLoading } from "../../../utils/loading";

/**
 * Load a cross-origin image through Fabric.
 * @param {string} url Image URL.
 * @returns {Promise<fabric.Image|null>} Loaded image, or null on load failure.
 */
export const loadFabricImage = (url) =>
    new Promise((resolve) => {
        if (!url) return resolve(null);
        fabric.Image.fromURL(
            url,
            (image, isError) => resolve(isError ? null : image),
            { crossOrigin: "anonymous" },
        );
    });

/**
 * Load and add an image, unless the canvas is no longer current.
 * @param {fabric.Canvas} canvas Target canvas.
 * @param {string} id Object identifier.
 * @param {string} url Image URL.
 * @param {object} [options] Boundary, size limits and lifecycle guards.
 * @returns {Promise<fabric.Image|null>} Added image, or null if cancelled.
 */
export const addImage = async (
    canvas,
    id = "generated-" + crypto.randomUUID(),
    designType,
    url,
    options = {}
) => {
    if (!canvas || !url) throw new Error("Canvas and image URL are required");

    showLoading();
    try {
        const image = await loadFabricImage(url);
        if (!image) throw new Error("Failed to load image from URL");
        if (options.shouldAdd && !options.shouldAdd()) return null;

        const scale = calculateImageScale(canvas, options, image.width, image.height);
        const { left, top } = getMiddleCenterBoundary(image.width, image.height, options.boundary);
        image.set({
            id,
            left,
            top,
            originX: "center",
            originY: "center",
            scaleX: scale,
            scaleY: scale,
            selectable: true,
            evented: true,
            hasControls: true,
            hasBorders: true,
            designType,
        });
        addCanvasObject(canvas, image, options.shouldSelect);
        return image;
    } finally {
        hideLoading();
    }
};

const TEXT_CLASS_MAP = {
    text: fabric.Text,
    "i-text": fabric.IText,
    textbox: fabric.Textbox,
};
/**
 * Load the font and add a text object using the configured defaults.
 * @param {fabric.Canvas} canvas Target canvas.
 * @param {string} id Object identifier.
 * @param {string} textValue Initial text.
 * @param {object} [options] Text configuration, boundary and lifecycle guards.
 * @param {string} [type] Fabric text type.
 * @returns {Promise<fabric.Text|null>} Added text, or null if cancelled.
 */
export const addText = async (
    canvas,
    id = "generated-" + crypto.randomUUID(),
    designType,
    textValue = "Your Design",
    options = {},
    type = "text"
) => {
    if (!canvas) return null;

    const TextClass = TEXT_CLASS_MAP["i-text"];

    if (!TextClass) {
        throw new Error(`Unsupported text type: ${type}`);
    }

    const {
        shouldAdd,
        shouldSelect,
        config = {},
        ...textOptions
    } = options;

    const fontFamily = config.fontFamily ?? "Arial";
    const fontSize = config.fontSize ?? 40;
    const fontWeight = config.fontWeight ?? "normal";

    await document.fonts.load(
        `${fontWeight} ${fontSize}px "${fontFamily}"`
    );

    if (shouldAdd && !shouldAdd()) return null;

    const { left, top } = getMiddleCenterBoundary(
        100,
        30,
        options.boundary
    );

    const text = new TextClass(textValue, {
        id,
        left,
        top,
        originX: "center",
        originY: "center",

        fontFamily,
        fontSize,
        fontWeight,
        fontStyle: config.fontStyle ?? "normal",
        fill: config.textColor ?? "#000000",
        textAlign: config.textAlign ?? "center",

        selectable: true,
        editable: true,
        evented: true,

        fontStyleList: config.fontStyles,
        fontWeightList: config.fontWeights,

        designType,
        ...textOptions,
    });

    addCanvasObject(canvas, text, shouldSelect);
    return text;
};

/**
 * Parse an SVG and add it as one selectable canvas object.
 * @param {fabric.Canvas} canvas Target canvas.
 * @param {string} svg SVG markup.
 * @param {object} [options] Boundary, Fabric properties and lifecycle guards.
 * @returns {Promise<fabric.Object|null>} Added object, or null if cancelled.
 */
export const addSvg = async (
    canvas, 
    id = "generated-" + crypto.randomUUID(),
    designType,
    svg, 
    options = {}) => {
    if (!canvas) return null;
    if (typeof svg !== "string" || !svg.trim()) {
        throw new Error("SVG markup is required");
    }

    const { boundary, shouldAdd, shouldSelect, ...objectOptions } = options;
    if (shouldAdd && !shouldAdd()) return null;

    const { objects, svgOptions } = await new Promise((resolve) => {
        fabric.loadSVGFromString(svg, (objects, svgOptions) =>
            resolve({ objects, svgOptions })
        );
    });

    if (shouldAdd && !shouldAdd()) return null;
    if (!objects?.length) throw new Error("SVG contains no supported objects");

    const { left, top } = getMiddleCenterBoundary(100, 30, boundary);
    const object = fabric.util.groupSVGElements(objects, svgOptions);

    object.set({
        ...objectOptions,
        id,
        designType,
        left,
        top,
        originX: "center",
        originY: "center",

        // Keep selection on parent Group
        subTargetCheck: false,
        interactive: false,
        selectable: true,
        evented: true,
    });

    addCanvasObject(canvas, object, shouldSelect);
    return object;
};

function addCanvasObject(canvas, object, shouldSelect) {
    canvas.add(object);
    if (!shouldSelect || shouldSelect()) canvas.setActiveObject(object);
    canvas.requestRenderAll();
}

function calculateImageScale(canvas, options, objectWidth, objectHeight) {
    const maxWidth = options.maxWidth ?? canvas.getWidth() * 0.8;
    const maxHeight = options.maxHeight ?? canvas.getHeight() * 0.8;
    const imageWidth = objectWidth || 1;
    const imageHeight = objectHeight || 1;
    return Math.min(maxWidth / imageWidth, maxHeight / imageHeight, 1);
}

/**
 * Get the center of the design boundary in canvas coordinates.
 * @param {number} objWidth Object width (kept for API compatibility).
 * @param {number} objHeight Object height (kept for API compatibility).
 * @param {object} boundary Design boundary.
 * @returns {{left: number, top: number}|null} Boundary center, or null.
 */
export function getMiddleCenterBoundary(objWidth, objHeight, boundary) {
    if (!boundary) return null;
    const left = boundary.left + (objWidth / 2);
    const top = boundary.top + (objHeight / 2);
    const centerX = left + (boundary.width / 2);
    const centerY = top + (boundary.height / 2);
    return {
        left: centerX - (objWidth / 2),
        top: centerY - (objHeight / 2)
    };
}