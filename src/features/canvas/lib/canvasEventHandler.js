import { clearSelectedProperties, initialSelectedProperties, syncSelectedProperties } from "../../../store/selectedObjectSlice.js";
import { restoreDistortion, transformText } from "../hooks/useTransformText.js";
import { startPathEdit, stopPathEdit } from "./pathEditor.js";
import {
    ensureCanvasLayerIds,
    getLayerSelectionMetadata,
} from "./layerSelection.js";
import { handleShowProperties } from "../../sidebar/hooks/rightbar/useRightbar.js";
import {
    FABRIC_OBJECT_CATEGORY,
    getFabricObjectCategory
} from "../../../constant/index.js";
import { applyImageShapeTransparency, applyPartialTransparency } from "./boundary.js";
import { getShapeShadow } from "./shape.js";

const restoreTextDistortions = (object) => {
    if (object?.textTransform?.type === "distort") {
        restoreDistortion(object);
        object.initDimensions();
        object.setCoords();
    }
    if (object?.type === "group") object.getObjects().forEach(restoreTextDistortions);
};

/**
 * Register selection, editing and boundary handlers for a canvas.
 * @param {fabric.Canvas} canvas Target canvas.
 * @param {fabric.Image} maskImage Mask for image-shaped design areas.
 * @param {object} config Design area configuration.
 * @param {Function} dispatch Redux dispatch function.
 * @returns {Function} Removes all registered handlers.
 */
export const createCanvasEventHandlers = (canvas, maskImage, config, dispatch) => {
    const handleObjectAdded = (event) => {
        ensureCanvasLayerIds(canvas);
        restoreTextDistortions(event.target);
        onObjectAdded(canvas, event, maskImage, config);
    };
    const handleObjectSelected = () => {
        const object = canvas.getActiveObject();
        onObjectSelected(object, dispatch, canvas);
        const objectCategory = getFabricObjectCategory(object);
        if (objectCategory === FABRIC_OBJECT_CATEGORY.TEXT && object.textTransform?.type === "custom") {
            startPathEdit(canvas, object);
        }
        handleShowProperties(objectCategory, dispatch);
    };
    const handleObjectModified = (event) => {
        if (event.target === canvas.getActiveObject()) {
            onObjectSelected(event.target, dispatch, canvas);
        }
    };
    const handleTextChanged = (event) => {
        if (event.target?.textTransform?.type && event.target.textTransform.type !== "normal") {
            if (!transformText(event.target, event.target.textTransform)) {
                transformText(event.target, { type: "normal" });
                stopPathEdit(canvas);
            }
            canvas.requestRenderAll();
        }
        handleObjectModified(event);
    };
    const handleSelectionCleared = () => {
        dispatch(clearSelectedProperties());
        handleShowProperties(null, dispatch);
    };

    ensureCanvasLayerIds(canvas);
    const handlers = {
        "object:added": handleObjectAdded,
        "selection:created": handleObjectSelected,
        "selection:updated": handleObjectSelected,
        "selection:cleared": handleSelectionCleared,
        "object:modified": handleObjectModified,
        "object:moving": handleObjectModified,
        "object:scaling": handleObjectModified,
        "object:rotating": handleObjectModified,
        "object:skewing": handleObjectModified,
        "text:changed": handleTextChanged,
    };
    Object.entries(handlers).forEach(([name, handler]) => canvas.on(name, handler));
    return () => {
        stopPathEdit(canvas);
        Object.entries(handlers).forEach(([name, handler]) => canvas.off(name, handler));
    };
};

const onObjectAdded = (canvas, event, maskImage, config) => {
    const object = event.target;
    if (
        !object ||
        object.isDesignBoundary ||
        object.isProductBackground
    ) {
        return;
    }
    if (config.designMode === "BOUNDARY") {
        applyPartialTransparency(
            object,
            config.boundary,
            canvas.width,
            canvas.height,
            config.outsideOpacity
        );
    } else {
        applyImageShapeTransparency(
            object,
            maskImage,
            config.outsideOpacity
        );
    }
};

/**
 * Synchronize the selected object's properties with the editor store.
 * @param {fabric.Object} object Selected object.
 * @param {Function} dispatch Redux dispatch function.
 * @param {fabric.Canvas} [canvas] Canvas containing the object.
 */
export const onObjectSelected = (object, dispatch, canvas = object?.canvas) => {
    if (!object) return;
    const isText = getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.TEXT;
    const isShape = getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.SHAPE;
    const defaults = initialSelectedProperties;
    const layerMetadata = getLayerSelectionMetadata(canvas, object);
    dispatch(syncSelectedProperties({
        transform: {
            angle: object.angle ?? defaults.transform.angle,
            skewX: object.skewX ?? defaults.transform.skewX,
            skewY: object.skewY ?? defaults.transform.skewY,
            flipX: object.flipX ?? defaults.transform.flipX,
            flipY: object.flipY ?? defaults.transform.flipY,
            left: object.left ?? defaults.transform.left,
            top: object.top ?? defaults.transform.top,
            width: Math.trunc(object.getScaledWidth()),
            height: Math.trunc(object.getScaledHeight()),
            originX: object.originX ?? defaults.transform.originX,
            originY: object.originY ?? defaults.transform.originY,
        },
        typography: isText ? {
            fontFamily: object.fontFamily ?? defaults.typography.fontFamily,
            fontSize: object.fontSize ?? defaults.typography.fontSize,
            fontWeight: object.fontWeight ?? defaults.typography.fontWeight,
            fontStyle: object.fontStyle ?? defaults.typography.fontStyle,
            textAlign: object.textAlign ?? defaults.typography.textAlign,
            underline: object.underline ?? defaults.typography.underline,
            linethrough: object.linethrough ?? defaults.typography.linethrough,
            charSpacing: object.charSpacing ?? defaults.typography.charSpacing,
            lineHeight: object.lineHeight ?? defaults.typography.lineHeight,
            textColor: object.fill ?? defaults.typography.textColor,
            textTransform: object.get("textTransform") ?? defaults.typography.textTransform,
            textShadow: object.get("textShadow") ?? defaults.typography.textShadow,
            textDecorationEffect: object.get("textDecorationEffect") ?? defaults.typography.textDecorationEffect,
        } : { ...defaults.typography },
        appearance: {
            opacity: (object.opacity ?? 1) * 100,
            stroke: object.stroke ?? defaults.appearance.stroke,
            strokeWidth: object.strokeWidth ?? defaults.appearance.strokeWidth,
        },
        metadata: {
            ...layerMetadata,
            fontStyleList: isText ? (object.get("fontStyleList") ?? []) : [],
            fontWeightList: isText ? (object.get("fontWeightList") ?? []) : [],
            designType: object.get("designType") ?? defaults.metadata.designType,
        },
        shape : isShape ? {
            fill: object.fill ?? defaults.shape.fill,
            stroke: object.stroke ?? defaults.shape.stroke,
            strokeWidth: object.strokeWidth ?? defaults.shape.strokeWidth,
            shadow: getShapeShadow(object, defaults.shape.shadow),
            radius: object.type === "rect" && object.get("shapeRadius")
                ? { ...defaults.shape.radius, ...object.get("shapeRadius") }
                : object.type === "rect" && object.rx === object.ry
                    ? {
                        ...defaults.shape.radius,
                        topLeft: object.rx ?? 0,
                        topRight: object.rx ?? 0,
                        bottomLeft: object.rx ?? 0,
                        bottomRight: object.rx ?? 0
                    }
                    : { ...defaults.shape.radius },
        } : { ...defaults.shape }
    }));
};