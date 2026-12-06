import { fabric } from "fabric";
import {
    setFontStyleList,
    setFontWeightList,
} from "../../../store/PropertiesValue";


export const addImage = (
    canvas,
    id = "generated-" + crypto.randomUUID(),
    url,
    options = {}
) => {
    return new Promise((resolve, reject) => {
        if (!canvas || !url) {
            reject(new Error("Canvas and image URL are required"));
            return;
        }
        fabric.Image.fromURL(
            url,
            (img) => {
                if (!img) {
                    reject(new Error("Failed to load image from URL"));
                    return;
                }
                if (options.shouldAdd && !options.shouldAdd()) {
                    resolve(null);
                    return;
                }
                const { scale } = calculateSizeItem(canvas, options, img.width, img.height);
                const { left, top } = getMiddleCenterBoundary(img.width, img.height, options.boundary);
                img.set({
                    id: id,
                    left: left,
                    top: top,
                    originX: "center",
                    originY: "center",
                    scaleX: scale,
                    scaleY: scale,
                    selectable: true,
                    evented: true,
                    hasControls: true,
                    hasBorders: true,
                });

                canvas.add(img);
                if (!options.shouldSelect || options.shouldSelect()) {
                    canvas.setActiveObject(img);
                }
                canvas.requestRenderAll();

                resolve(img);
            },
            {
                crossOrigin: "anonymous",
            }
        );
    });
};

const TEXT_CLASS_MAP = {
    text: fabric.Text,
    "i-text": fabric.IText,
    textbox: fabric.Textbox,
};
export const addText = async (
    canvas,
    id = "generated-" + crypto.randomUUID(),
    textValue = "Your Design",
    options = {},
    type = "i-text"
) => {
    console.log(type);
    if (!canvas) return null;

    const TextClass = TEXT_CLASS_MAP[type];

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

        ...textOptions,
    });

    canvas.add(text);

    if (!shouldSelect || shouldSelect()) {
        canvas.setActiveObject(text);
    }

    canvas.requestRenderAll();

    return text;
};



function calculateSizeItem(canvas, options, objectWidth, objectHeight) {
    const canvasWidth = canvas.getWidth();
    const canvasHeight = canvas.getHeight();

    const maxWidth = options.maxWidth ?? canvasWidth * 0.8;
    const maxHeight = options.maxHeight ?? canvasHeight * 0.8;

    const imageWidth = objectWidth || 1;
    const imageHeight = objectHeight || 1;

    const scale = Math.min(
        maxWidth / imageWidth,
        maxHeight / imageHeight,
        1
    );
    console.log("Calculated scale:", scale);
    console.log("Scaled width:", imageWidth * scale);
    console.log("Scaled height:", imageHeight * scale);
    return {
        scale: scale,
        canvasWidth: canvasWidth,
        canvasHeight: canvasHeight,
        objectWidth: objectWidth,
        objectHeight: objectHeight,
        maxWidth: maxWidth,
        maxHeight: maxHeight
    }
}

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