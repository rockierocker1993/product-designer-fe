import { fabric } from "fabric";
import { isLayerObject } from "./layerSelectionController";
import { fontManager } from "../../../utils/FontManager";

const getMockupOrigin = (canvas) => {
    const mockup = canvas.getObjects().find((object) => object.isProductBackground);
    if (!mockup || !Number.isFinite(mockup.left) || !Number.isFinite(mockup.top)) {
        throw new Error("Canvas product mockup is not ready.");
    }
    return { left: mockup.left, top: mockup.top };
};

/** Extract editable layers from all ready views, keyed by their product position. */
export function extractCanvasDesign(canvases, color) {
    if (!(canvases instanceof Map) || canvases.size === 0 || typeof color !== "string" || !color) {
        throw new Error("Canvas views and product color are required.");
    }
    const views = [...canvases].map(([position, canvas]) => {
        if (typeof position !== "string" || !position) throw new Error("Canvas position is required.");
        return {
            position,
            origin: getMockupOrigin(canvas),
            objects: canvas.toObject().objects,
        };
    });
    const fonts = new Map();
    const collectFonts = (value) => {
        if (!value || typeof value !== "object") return;
        if (typeof value.fontFamily === "string") {
            const url = fontManager.getUrl(value.fontFamily);
            if (url) fonts.set(value.fontFamily, url);
        }
        Object.values(value).forEach(collectFonts);
    };
    views.forEach(({ objects }) => collectFonts(objects));
    return { version: 1, color, fonts: [...fonts].map(([name, url]) => ({ name, url })), views };
}

const hasMissingChildren = (source, object) => {
    if (!object) return true;
    if (source.clipPath && hasMissingChildren(source.clipPath, object.clipPath)) return true;
    if (!Array.isArray(source.objects)) return false;
    const children = object.getObjects?.();
    return !children || children.length !== source.objects.length ||
        source.objects.some((child, index) => hasMissingChildren(child, children[index]));
};

const enlivenLayers = (objects) => new Promise((resolve, reject) => {
    let failed = false;
    try {
        fabric.util.enlivenObjects(objects, (layers) => {
            if (failed || layers.length !== objects.length ||
                objects.some((object, index) => hasMissingChildren(object, layers[index]))) {
                reject(new Error("One or more canvas objects could not be loaded."));
            } else {
                resolve(layers);
            }
        }, undefined, (_source, _object, error) => {
            if (error) failed = true;
        });
    } catch (error) {
        reject(error);
    }
});

/**
 * Replace editable layers after every view has loaded successfully.
 * The caller must supply initialized canvases for exactly the saved positions.
 */
export async function loadCanvasDesign(canvases, data, isCurrent = () => true) {
    if (!(canvases instanceof Map) || !canvases.size || data?.version !== 1 ||
        typeof data.color !== "string" || !data.color || !Array.isArray(data.fonts) ||
        !Array.isArray(data.views) ||
        data.views.length !== canvases.size) {
        throw new Error("Invalid canvas design or incompatible views.");
    }
    const positions = new Set();
    for (const font of data.fonts) {
        if (typeof font?.name !== "string" || !font.name || typeof font.url !== "string" || !font.url) {
            throw new Error("Invalid canvas font.");
        }
    }
    const prepared = data.views.map((view) => {
        const canvas = canvases.get(view?.position);
        if (!canvas || positions.has(view.position) || !Array.isArray(view.objects) ||
            !Number.isFinite(view.origin?.left) || !Number.isFinite(view.origin?.top)) {
            throw new Error("Invalid or missing canvas view.");
        }
        positions.add(view.position);
        return { canvas, view, origin: getMockupOrigin(canvas) };
    });

    await Promise.all(data.fonts.map(async ({ name, url }) => {
        if (!await fontManager.load({ name, url })) throw new Error(`Unable to load canvas font "${name}".`);
    }));
    const layersByView = await Promise.all(prepared.map(({ view }) => enlivenLayers(view.objects)));
    if (!isCurrent()) throw new Error("Canvas views changed while loading the design.");

    prepared.forEach(({ canvas, view, origin }, index) => {
        canvas.discardActiveObject();
        canvas.getObjects().filter(isLayerObject).forEach((object) => canvas.remove(object));
        const dx = origin.left - view.origin.left;
        const dy = origin.top - view.origin.top;
        layersByView[index].forEach((object) => {
            object.set({ left: object.left + dx, top: object.top + dy });
            object.setCoords();
            canvas.add(object);
        });
        canvas.requestRenderAll();
    });
}


export function extractObjects(canvases) {
    if (!(canvases instanceof Map) || canvases.size === 0) {
        throw new Error("Canvas objects are required.");
    }
    return [...canvases].map(([position, canvas]) => {
        if (typeof position !== "string" || !position) throw new Error("Canvas position is required.");
        return {
            position,
            objects: normalizePosition(canvas.toObject().objects),
        };
    });
}

const normalizePosition = (objects) => {
    const minLeft = Math.min(...objects.map(item => item.left));
    const minTop = Math.min(...objects.map(item => item.top));
    return objects.map(item => ({
        ...item,
        left: item.left - minLeft,
        top: item.top - minTop
    }));
};
