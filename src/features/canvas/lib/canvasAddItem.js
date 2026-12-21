import { fabric } from "fabric";
import { showLoading, hideLoading } from "../../../utils/loading";
import { DESIGN_TYPE } from "../../../constant";
import { getInitialConfigProperties } from "./canvasInitialConfig";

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
        ...textOptions
    } = options;
    const textConfig = getInitialConfigProperties(DESIGN_TYPE.TEXT);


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

        selectable: true,
        editable: true,
        evented: true,

        designType,
        ...textConfig,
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

/**
 * Generate normalized points for a regular polygon or star.
 * @param {number} count Number of sides (or points for a star).
 * @param {number} innerRadius Inner radius for star shapes (0 < innerRadius <= 1).
 * @returns {Array<{x: number, y: number}>} Normalized points.
 */
function polygonPoints(count, innerRadius = 1) {
    const points = Array.from({ length: count * (innerRadius === 1 ? 1 : 2) }, (_, index) => {
        const angle = -Math.PI / 2 + index * Math.PI * 2 / (count * (innerRadius === 1 ? 1 : 2));
        const radius = index % 2 && innerRadius !== 1 ? innerRadius : 1;
        return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
    });
    const minX = Math.min(...points.map((point) => point.x));
    const maxX = Math.max(...points.map((point) => point.x));
    const minY = Math.min(...points.map((point) => point.y));
    const maxY = Math.max(...points.map((point) => point.y));
    return points.map((point) => ({
        x: (point.x - minX) / (maxX - minX),
        y: (point.y - minY) / (maxY - minY),
    }));
}

/**
 * Create a Fabric.js object based on the selected tool and bounds.
 * @param {string} tool The tool to use ("rectangle", "ellipse", "polygon", "star", "text").
 * @param {object} bounds The bounding box for the object.
 * @returns {fabric.Object} The created Fabric.js object.
 */
export function createShapeFromCanvasControll(tool, bounds) {
    const options = { left: bounds.left, top: bounds.top, fill: "#000000", strokeWidth: 0 };
    switch (tool) {
        case "rectangle":
            return new fabric.Rect({ ...options, width: bounds.width, height: bounds.height });
        case "ellipse":
            return new fabric.Ellipse({ ...options, rx: bounds.width / 2, ry: bounds.height / 2 });
        case "polygon":
        case "star": {
            const points = tool === "polygon" ? polygonPoints(3) : polygonPoints(5, 0.45);
            return new fabric.Polygon(points.map(({ x, y }) => ({
                x: x * bounds.width, y: y * bounds.height,
            })), options);
        }
        case "text": {
            console.log("Creating text object with bounds:", getInitialConfigProperties(DESIGN_TYPE.TEXT));
    //         const text = new fabric.IText("Your Design", {
    //     ...options, fontFamily: "Arial", fontSize: 40, designType: DESIGN_TYPE.TEXT,
    //   });
            const text = new fabric.IText("Your Design", {
                ...options, designType: DESIGN_TYPE.TEXT,
            });
            text.set({ scaleX: bounds.width / text.width, scaleY: bounds.height / text.height, ...getInitialConfigProperties(DESIGN_TYPE.TEXT) });
            return text;
        }
        default:
            throw new Error(`Unsupported canvas creation tool: ${tool}`);
    }
}