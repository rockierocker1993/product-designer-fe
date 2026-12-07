import { fabric } from "fabric";
import { customTransformControl, setupControlsVisibility } from "./canvasObjectSellectionControll.js"
import { createCanvasEventHandlers } from "./canvasEventHandlerControll.js"

import {
    ALIGNMENT,
    FABRIC_OBJECT_CATEGORY,
    getFabricObjectCategory,
    getFabricObjectCategoryByType
} from "../../../constant";
import { transformText } from "./useTransformText.js";
import { startPathEdit, stopPathEdit } from "./pathEditor.js";
import { registerTextShadowRendering } from "./textShadow.js";
import { registerTextDecorationRendering } from "./textDecoration.js";
import { useEffect, useRef } from "react";
import { addImage, addText } from "./canvasAddItemControll";


export function useCanvas(canvasItem, isActive, canvas, fabricRef, boundaryRef, initialConfig) {
    const lastItemRef = useRef(canvasItem);
    const pendingItemsRef = useRef([]);
    const isActiveRef = useRef(isActive);
    isActiveRef.current = isActive;

    useEffect(() => {
        // Queue new items only when the canvas is active.
        if (lastItemRef.current !== canvasItem) {
            lastItemRef.current = canvasItem;
            if (isActive && getFabricObjectCategory(canvasItem)) {
                pendingItemsRef.current.push(canvasItem);
            }
        }

        if (!canvas || fabricRef.current !== canvas) return;
        // Process queued items only after the canvas is ready.
        const items = pendingItemsRef.current.splice(0);
        for (const item of items) {
            const options = {
                boundary: boundaryRef.current,
                shouldAdd: () => fabricRef.current === canvas,
                shouldSelect: () => isActiveRef.current,
            };
            let operation;
            if (getFabricObjectCategoryByType(item.type) === FABRIC_OBJECT_CATEGORY.TEXT) {
                options.config = initialConfig.text;
                operation = addText(canvas, item.data.id, item.data.text, options, item.type);
            } else if (item.type === "image") {
                operation = addImage(canvas, item.data.id, item.data.urlThumbnail, options);
            } else {
                continue;
            }
            operation.catch((error) => console.error(`Unable to add ${item.type} to canvas:`, error));
        }
    }, [canvasItem, isActive, canvas, fabricRef, boundaryRef, initialConfig]);
}

export const registerFabricMetadata = () => {
    registerTextShadowRendering();
    registerTextDecorationRendering();
    const prototype = fabric.Object.prototype;
    const marker = Symbol.for("product-designer.fabric-metadata");
    if (prototype[marker]) return;

    const toObject = prototype.toObject;
    prototype.toObject = function (propertiesToInclude = []) {
        return toObject.call(this, [
            ...(propertiesToInclude ?? []),
            "id",
            "layerLocked",
            "fontWeightList",
            "fontStyleList",
            "textTransform",
            "textShadow",
            "textDecorationEffect",
        ]);
    };
    Object.defineProperty(prototype, marker, { value: true });
};

export const initializeCanvas = async (containerRef, fabricRef, canvasRef, productMockupRef, calculatedBoundaryRef, config, dispatch) => {
    const container = containerRef.current;

    if (!container || !canvasRef.current) return;
    registerFabricMetadata();
    const workspaceWidth = container.clientWidth;
    const workspaceHeight = container.clientHeight;
    const productTop = (workspaceHeight - config.height) / 2;
    const productLeft = (workspaceWidth - config.width) / 2;

    const canvas = new fabric.Canvas(canvasRef.current, {
        width: workspaceWidth,
        height: workspaceHeight,
        backgroundColor: null,
    });

    fabricRef.current = canvas;

    // ==================================
    // 1. Build Product Mockup
    // ==================================

    const productMockup = await buildProductMockup(
        canvas,
        fabricRef,
        {
            productUrl: config.mockupUrl,
            productBackground: config.mockupBackgroundColor,
            productWidth: config.width,
            productHeight: config.height,
            productLeft,
            productTop,
            backgroundPading: config.mockupBackgroundPadding,
        }
    );
    
    if (!productMockup) return;
    productMockupRef.current = productMockup;

    const { maskImage } = productMockup;
    // ==================================
    // 2. Design Boundary
    // ==================================

    if (config.designMode === "BOUNDARY") {
        const boundary = {
            ...config.boundary,
            top: config.boundary.top + productTop,
            left: config.boundary.left + productLeft,
        };
        calculatedBoundaryRef.current = boundary;
        const designArea = buildDesignAreaBoundary({
            ...boundary,
        });
        canvas.add(designArea);
    }
    // ==================================
    // 3. Object Added Event
    // ==================================

    const cleanCanvasEventHandlers = createCanvasEventHandlers(
        canvas,
        maskImage,
        { ...config, boundary: calculatedBoundaryRef.current ?? config.boundary },
        dispatch,
    );

    customTransformControl();
    setupControlsVisibility();
    fabric.Object.prototype.set({
        transparentCorners: false,
        cornerColor: 'transparent',
        borderColor: 'transparent',
    });

    canvas.requestRenderAll();

    return () => {
        cleanCanvasEventHandlers();
    };
};

// Responsive canvas
export const resizeCanvas = (canvasRef, containerRef, originalSize) => {
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas || !originalSize?.width || !originalSize?.height) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    if (!containerWidth || !containerHeight) return;

    canvas.setDimensions({
        width: containerWidth,
        height: containerHeight,
    });

    const scale = Math.min(
        containerWidth / originalSize.width,
        containerHeight / originalSize.height,
    );
    const offsetX = (containerWidth - originalSize.width * scale) / 2;
    const offsetY = (containerHeight - originalSize.height * scale) / 2;

    canvas.setViewportTransform([
        scale, 0, 0, scale, offsetX, offsetY,
    ]);
    canvas.calcOffset();
    canvas.requestRenderAll();
};


export const buildProductMockup = (
    canvas,
    fabricRef,
    config
) => {
    return new Promise((resolve) => {
        fabric.Image.fromURL(
            config.productUrl,
            (img) => {
                if (!img || fabricRef.current !== canvas) {
                    resolve(null);
                    return;
                }

                const background = new fabric.Rect({
                    left: 0,
                    top: 0,
                    width: config.productWidth + config.backgroundPading,
                    height: config.productHeight + config.backgroundPading,
                    fill: config.productBackground,
                    originX: "left",
                    originY: "top",
                    selectable: false,
                    evented: false,
                });

                img.set({
                    left: config.backgroundPading / 2,
                    top: config.backgroundPading / 2,
                    originX: "left",
                    originY: "top",
                    scaleX: config.productWidth / img.width,
                    scaleY: config.productHeight / img.height,
                    selectable: false,
                    evented: false,
                });

                const productGroup = new fabric.Group(
                    [background, img],
                    {
                        left: config.productLeft,
                        top: config.productTop,
                        originX: "left",
                        originY: "top",
                        selectable: false,
                        evented: false,
                        subTargetCheck: false,
                        objectCaching: false,
                    }
                );

                productGroup.isProductBackground = true;
                productGroup.excludeFromExport = true;

                canvas.add(productGroup);
                canvas.sendToBack(productGroup);

                canvas.requestRenderAll();

                // Change product color
                const changeColor = (color) => {
                    img.filters = [
                        new fabric.Image.filters.BlendColor({
                            color,
                            mode: "multiply",
                            alpha: 1,
                        }),
                    ];

                    img.applyFilters();

                    canvas.requestRenderAll();
                };

                resolve({
                    productGroup,
                    productImage: img,
                    changeColor,
                });
            },
            { crossOrigin: "anonymous" }
        );
    });
};


export const buildDesignAreaBoundary = (DESIGN_BOUNDARY) => {
    const designArea = new fabric.Rect({
        left: DESIGN_BOUNDARY.left,
        top: DESIGN_BOUNDARY.top,
        width: DESIGN_BOUNDARY.width,
        height: DESIGN_BOUNDARY.height,
        fill: "transparent",
        stroke: "#16a34a",
        strokeWidth: 2,
        strokeDashArray: [8, 5],
        selectable: false,
        evented: false,
        excludeFromExport: true,
    });
    designArea.isDesignBoundary = true;
    return designArea;
};


/**
 * Move selected object to specific position within design area.
 *
 * @param {fabric.Canvas} canvas
 * @param {Object} boundary - Design area boundary
 * @param {number} backgroundPadding
 * @param {string} positionCode
 */
export const alignmentSelectedObject = (
    canvas,
    boundary,
    positionCode
) => {
    if (!canvas || !boundary) return;

    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;
    const objWidth = activeObject.getScaledWidth();
    const objHeight = activeObject.getScaledHeight();
    const left = boundary.left + (objWidth / 2);
    const top = boundary.top + (objHeight / 2);
    const boundaryWidth = boundary.width;
    const boundaryHeight = boundary.height;
    const centerX = left + (boundaryWidth / 2);
    const centerY = top + (boundaryHeight / 2);

    switch (positionCode) {
        case ALIGNMENT.LEFT:
            activeObject.set({
                left: left
            });
            break;

        case ALIGNMENT.RIGHT:
            activeObject.set({
                left: left + boundaryWidth - objWidth
            });
            break;

        case ALIGNMENT.CENTER:
            activeObject.set({
                left: centerX - (objWidth / 2)
            });
            break;

        case ALIGNMENT.TOP:
            activeObject.set({
                top: top
            });
            break;

        case ALIGNMENT.BOTTOM:
            activeObject.set({
                top: top + boundaryHeight - objHeight
            });
            break;

        case ALIGNMENT.MIDDLE:
            activeObject.set({
                top: centerY - (objHeight / 2)
            });
            break;

        default:
            return;
    }

    activeObject.setCoords();
    canvas.requestRenderAll();
};

export const transformSelectedObject = (canvas, propertiesValue) => {
    if (!canvas || !propertiesValue?.changes?.length) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;
    const isTextObject = getFabricObjectCategory(activeObject) === FABRIC_OBJECT_CATEGORY.TEXT;
    const properties = {};
    let requestedTextTransform;
    let textLayoutChanged = false;
    propertiesValue.changes.forEach(({ domain, key }) => {

        const value = propertiesValue[domain]?.[key];
        if (value == null || (typeof value === "number" && !Number.isFinite(value))) {
            console.warn(`Invalid ${domain}.${key} value:`, value);
            return;
        }
        if ((domain === "typography" || domain === "metadata") && !isTextObject) return;

        if (domain === "transform" && key === "width") {
            const currentWidth = activeObject.getScaledWidth();
            if (currentWidth > 0) {
                properties.scaleX = activeObject.scaleX * value / currentWidth;
            } else {
                console.warn("Cannot resize an object with zero width.");
            }
        } else if (domain === "transform" && key === "height") {
            const currentHeight = activeObject.getScaledHeight();
            if (currentHeight > 0) {
                properties.scaleY = activeObject.scaleY * value / currentHeight;
            } else {
                console.warn("Cannot resize an object with zero height.");
            }
        } else if (domain === "appearance" && key === "opacity") {
            properties.opacity = value / 100;
        } else if (domain === "typography" && key === "textColor" && isTextObject) {
            properties.fill = value;
        } else if (domain === "typography" && key === "textTransform" && isTextObject) {
            requestedTextTransform = value;
        } else {
            properties[key] = value;
        }
        if (domain === "typography" && ["fontFamily", "fontSize", "fontWeight", "fontStyle", "charSpacing", "textAlign"].includes(key)) {
            textLayoutChanged = true;
        }
        if (domain === "typography" && key === "fontFamily") {
            properties.fontStyleList = propertiesValue.metadata.fontStyleList;
            properties.fontWeightList = propertiesValue.metadata.fontWeightList;
        }
    });
    if (!Object.keys(properties).length && !requestedTextTransform) return;
    if (Object.keys(properties).length) activeObject.set(properties);
    if (requestedTextTransform || (textLayoutChanged && activeObject.textTransform)) {
        transformText(activeObject, requestedTextTransform ?? activeObject.textTransform);
    }
    if (requestedTextTransform?.type === "custom") {
        startPathEdit(canvas, activeObject);
    } else if (requestedTextTransform) {
        stopPathEdit(canvas);
    }
    activeObject.setCoords();
    canvas.requestRenderAll();
};
