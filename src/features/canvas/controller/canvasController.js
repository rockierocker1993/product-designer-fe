import { fabric } from "fabric";
import { customTransformControl, setupControlsVisibility } from "./canvasObjectSellectionController.js"
import { createCanvasEventHandlers, onObjectSelected } from "./canvasEventHandlerController.js"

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
import { useEffect, useRef, useState } from "react";
import { addImage, addText } from "./canvasAddItemController.js";
import { useDispatch, useSelector } from "react-redux";
import { alignment } from "../../../store/ObjectAlignment.jsx";
import {
    acknowledgeChanges,
    clearSelectedProperties,
} from "../../../store/PropertiesValue";

/**
 * Manage one canvas view, including initialization, selection and pending items.
 * @param {Object} options - Canvas view settings and workspace references.
 * @param {boolean} options.isActive - Whether this view is currently selected.
 * @param {Object} options.initialConfig - Default configuration for new objects.
 * @param {import("react").RefObject<HTMLElement>} options.canvasWorkspaceRef - Workspace element.
 * @param {function(fabric.Canvas|null): void} options.onActiveCanvasChange - Receives the active canvas.
 * @param {Object} options.config - Product mockup and design boundary configuration.
 * @returns {{canvasRef: import("react").RefObject<HTMLCanvasElement>, canvas: fabric.Canvas|null}}
 */
export function useCanvas({
    isActive,
    initialConfig,
    canvasWorkspaceRef,
    onActiveCanvasChange,
    config,
}) {
    const dispatch = useDispatch();

    const canvasRef = useRef(null);
    const fabricRef = useRef(null);
    const productMockupRef = useRef(null);
    const calculatedBoundaryRef = useRef(null);
    const originalWorkspaceSizeRef = useRef(null);
    const [canvas, setCanvas] = useState(null);

    const canvasItem = useSelector((state) => state.addCanvasItem.canvasItem);
    const objectAlignment = useSelector((state) => state.objectAligment.alignment);
    const propertiesValue = useSelector((state) => state.propertiesValue);
    const productProperties = useSelector((state) => state.productProperties);

    usePendingCanvasItems(canvasItem, isActive, canvas, fabricRef, calculatedBoundaryRef, initialConfig);
    useCanvasAlignment(fabricRef, isActive, objectAlignment, calculatedBoundaryRef, dispatch);
    useCanvasSelection(fabricRef, isActive, propertiesValue, dispatch);
    useCanvasResize(fabricRef, canvasWorkspaceRef, originalWorkspaceSizeRef);
    useCanvasInitialization({
        canvasWorkspaceRef, setCanvas, originalWorkspaceSizeRef, fabricRef,
        canvasRef, productMockupRef, calculatedBoundaryRef, config, dispatch,
    });
    useActiveCanvasNotification(isActive, canvas, onActiveCanvasChange);
    useProductColor(productMockupRef, fabricRef, canvas, productProperties.color);
    return { canvasRef, canvas };
}

/** Queue supported additions for the active view until its canvas is ready. */
function usePendingCanvasItems(canvasItem, isActive, canvas, fabricRef, calculatedBoundaryRef, initialConfig) {
    const lastItemRef = useRef(canvasItem);
    const pendingItemsRef = useRef([]);
    const isActiveRef = useRef(isActive);
    isActiveRef.current = isActive;
    useEffect(() => {
        if (lastItemRef.current !== canvasItem) {
            lastItemRef.current = canvasItem;
            const category = getFabricObjectCategoryByType(canvasItem?.type);
            if (isActive && (category === FABRIC_OBJECT_CATEGORY.TEXT || canvasItem?.type === "image")) {
                pendingItemsRef.current.push(canvasItem);
            }
        }
        if (!canvas || fabricRef.current !== canvas) return;
        const items = pendingItemsRef.current.splice(0);
        for (const item of items) {
            const options = {
                boundary: calculatedBoundaryRef.current,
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
    }, [canvasItem, isActive, canvas, fabricRef, calculatedBoundaryRef, initialConfig]);
}

/** Apply and acknowledge pending alignment requests for the active view. */
function useCanvasAlignment(fabricRef, isActive, objectAlignment, calculatedBoundaryRef, dispatch) {
    useEffect(() => {
        if (!fabricRef.current || !isActive || !objectAlignment) return;
        alignmentSelectedObject(
            fabricRef.current,
            calculatedBoundaryRef.current,
            objectAlignment,
        );
        dispatch(alignment(null));
    }, [calculatedBoundaryRef, dispatch, fabricRef, isActive, objectAlignment]);
}

/** Synchronize the active canvas selection and pending property changes. */
function useCanvasSelection(fabricRef, isActive, propertiesValue, dispatch) {
    const wasActiveRef = useRef(isActive);
    useEffect(() => {
        const justActivated = isActive && !wasActiveRef.current;
        wasActiveRef.current = isActive;
        const canvas = fabricRef.current;
        if (!canvas || !isActive || (!justActivated && !propertiesValue?.renderObject)) return;

        if (!justActivated) transformSelectedObject(canvas, propertiesValue);
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
            onObjectSelected(activeObject, dispatch, canvas);
        } else {
            dispatch(justActivated ? clearSelectedProperties() : acknowledgeChanges());
        }
    }, [dispatch, fabricRef, isActive, propertiesValue]);
}

/** Observe workspace size changes and update the canvas viewport. */
function useCanvasResize(fabricRef, canvasWorkspaceRef, originalWorkspaceSizeRef) {
    useEffect(() => {
        const workspace = canvasWorkspaceRef.current;
        if (!workspace) return;

        const resizeObserver = new ResizeObserver(() => {
            resizeCanvas(
                fabricRef,
                canvasWorkspaceRef,
                originalWorkspaceSizeRef.current,
            );
        });
        resizeObserver.observe(workspace);

        return () => resizeObserver.disconnect();
    }, [canvasWorkspaceRef, fabricRef, originalWorkspaceSizeRef]);
}

/** Initialize and dispose the canvas when its workspace or configuration changes. */
function useCanvasInitialization({
    canvasWorkspaceRef, setCanvas, originalWorkspaceSizeRef, fabricRef,
    canvasRef, productMockupRef, calculatedBoundaryRef, config, dispatch,
}) {
    useEffect(() => {
        const workspace = canvasWorkspaceRef.current;
        if (!workspace || !canvasRef.current) return;

        setCanvas(null);
        originalWorkspaceSizeRef.current = {
            width: workspace.clientWidth,
            height: workspace.clientHeight,
        };

        let cancelled = false;
        let cleanupCanvasEvents;

        const createCanvas = async () => {
            try {
                cleanupCanvasEvents = await initializeCanvas(
                    canvasWorkspaceRef,
                    fabricRef,
                    canvasRef,
                    productMockupRef,
                    calculatedBoundaryRef,
                    config,
                    dispatch,
                );
                if (cancelled) {
                    cleanupCanvasEvents?.();
                    return;
                }

                const canvas = fabricRef.current;
                if (canvas && cleanupCanvasEvents) {
                    setCanvas(canvas);
                    resizeCanvas(
                        fabricRef,
                        canvasWorkspaceRef,
                        originalWorkspaceSizeRef.current,
                    );
                }
            } catch (error) {
                console.error("Unable to initialize the design canvas:", error);
            }
        };

        createCanvas();

        return () => {
            cancelled = true;
            cleanupCanvasEvents?.();
            const canvas = fabricRef.current;
            if (!canvas) return;
            fabricRef.current = null;
            productMockupRef.current = null;
            calculatedBoundaryRef.current = null;
            canvas.dispose();
        };
    }, [canvasRef, canvasWorkspaceRef, calculatedBoundaryRef, config, dispatch, fabricRef, originalWorkspaceSizeRef, productMockupRef, setCanvas]);
}

/** Notify the parent while this canvas is active and ready. */
function useActiveCanvasNotification(isActive, canvas, onActiveCanvasChange) {
    useEffect(() => {
        if (!isActive || !canvas || !onActiveCanvasChange) return undefined;

        onActiveCanvasChange(canvas);
        return () => onActiveCanvasChange(null);
    }, [canvas, isActive, onActiveCanvasChange]);
}

/** Keep the loaded mockup in sync with the current product color. */
function useProductColor(productMockupRef, fabricRef, canvas, color) {
    useEffect(() => {
        if (canvas && fabricRef.current === canvas && productMockupRef.current) {
            productMockupRef.current.changeColor(color);
        }
    }, [canvas, color, fabricRef, productMockupRef]);
}

/** Register custom Fabric rendering and serialization properties once. */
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

/**
 * Create a Fabric canvas, product mockup, design boundary and event handlers.
 * @param {import("react").RefObject<HTMLElement>} containerRef - Workspace element.
 * @param {import("react").MutableRefObject<fabric.Canvas|null>} fabricRef - Current Fabric canvas.
 * @param {import("react").RefObject<HTMLCanvasElement>} canvasRef - Canvas element.
 * @param {import("react").MutableRefObject<Object|null>} productMockupRef - Current mockup.
 * @param {import("react").MutableRefObject<Object|null>} calculatedBoundaryRef - Absolute design boundary.
 * @param {Object} config - Mockup and boundary configuration.
 * @param {function} dispatch - Redux dispatch function.
 * @returns {Promise<function|undefined>} Event cleanup function, if initialization succeeds.
 */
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
    if (config.designMode === "BOUNDARY") {
        const boundary = {
            ...config.boundary,
            top: config.boundary.top + productTop,
            left: config.boundary.left + productLeft,
        };
        calculatedBoundaryRef.current = boundary;
        canvas.add(buildDesignAreaBoundary(boundary));
    }

    const cleanCanvasEventHandlers = createCanvasEventHandlers(
        canvas,
        maskImage,
        { ...config, boundary: calculatedBoundaryRef.current ?? config.boundary },
        dispatch,
    );

    customTransformControl();
    setupControlsVisibility();

    canvas.requestRenderAll();

    return cleanCanvasEventHandlers;
};

/**
 * Resize the canvas while preserving the original workspace aspect ratio.
 * @param {import("react").RefObject<fabric.Canvas>} canvasRef - Current Fabric canvas.
 * @param {import("react").RefObject<HTMLElement>} containerRef - Current workspace.
 * @param {{width: number, height: number}|null} originalSize - Initial workspace dimensions.
 */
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

/**
 * Load and add the product mockup if its canvas is still current.
 * @param {fabric.Canvas} canvas - Target canvas.
 * @param {import("react").RefObject<fabric.Canvas>} fabricRef - Current canvas reference.
 * @param {Object} config - Product image, placement, background and padding.
 * @returns {Promise<Object|null>} Mockup objects and color setter, or null if unavailable.
 */
export const buildProductMockup = (
    canvas,
    fabricRef,
    config
) => {
    return new Promise((resolve) => {
        fabric.Image.fromURL(
            config.productUrl,
            (productImage) => {
                if (fabricRef.current !== canvas) {
                    resolve(null);
                    return;
                }
                if (!productImage) {
                    console.error("Unable to load the product mockup image:", config.productUrl);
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

                productImage.set({
                    left: config.backgroundPading / 2,
                    top: config.backgroundPading / 2,
                    originX: "left",
                    originY: "top",
                    scaleX: config.productWidth / productImage.width,
                    scaleY: config.productHeight / productImage.height,
                    selectable: false,
                    evented: false,
                });

                const productGroup = new fabric.Group(
                    [background, productImage],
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

                const changeColor = (color) => {
                    productImage.filters = [
                        new fabric.Image.filters.BlendColor({
                            color,
                            mode: "multiply",
                            alpha: 1,
                        }),
                    ];

                    productImage.applyFilters();

                    canvas.requestRenderAll();
                };

                resolve({
                    productGroup,
                    productImage,
                    changeColor,
                });
            },
            { crossOrigin: "anonymous" }
        );
    });
};


/**
 * Create the non-exported rectangle that marks the design area.
 * @param {{left: number, top: number, width: number, height: number}} boundary - Design area.
 * @returns {fabric.Rect} Boundary rectangle.
 */
export const buildDesignAreaBoundary = (boundary) => {
    const designArea = new fabric.Rect({
        left: boundary.left,
        top: boundary.top,
        width: boundary.width,
        height: boundary.height,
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
    const objectWidth = activeObject.getScaledWidth();
    const objectHeight = activeObject.getScaledHeight();
    const left = boundary.left + objectWidth / 2;
    const top = boundary.top + objectHeight / 2;

    switch (positionCode) {
        case ALIGNMENT.LEFT:
            activeObject.set({
                left: left
            });
            break;

        case ALIGNMENT.RIGHT:
            activeObject.set({
                left: left + boundary.width - objectWidth
            });
            break;

        case ALIGNMENT.CENTER:
            activeObject.set({
                left: boundary.left + boundary.width / 2
            });
            break;

        case ALIGNMENT.TOP:
            activeObject.set({
                top: top
            });
            break;

        case ALIGNMENT.BOTTOM:
            activeObject.set({
                top: top + boundary.height - objectHeight
            });
            break;

        case ALIGNMENT.MIDDLE:
            activeObject.set({
                top: boundary.top + boundary.height / 2
            });
            break;

        default:
            return;
    }

    activeObject.setCoords();
    canvas.requestRenderAll();
};

/**
 * Apply the pending editor property changes to the selected Fabric object.
 * @param {fabric.Canvas} canvas - Canvas containing the selected object.
 * @param {Object} propertiesValue - Property domains and list of changed keys.
 */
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
