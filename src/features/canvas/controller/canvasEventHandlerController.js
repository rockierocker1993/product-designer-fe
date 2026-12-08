import { clearSelectedProperties, initialProperties, setSelectedProperties } from "../../../store/PropertiesValue";
import { restoreDistortion, transformText } from "./useTransformText";
import { startPathEdit, stopPathEdit } from "./pathEditor";
import {
    ensureCanvasLayerIds,
    findCanvasLayerByObject,
    getLayerSelectionMetadata,
} from "./layerSelectionController";
import { handleShowProperties } from "../../sidebar/rightbar/controll/righbarControll";
import {
    FABRIC_OBJECT_CATEGORY,
    getFabricObjectCategory
} from "../../../constant";
import {applyImageShapeTransparency, applyPartialTransparency} from "./boundaryController"

const restoreTextDistortions = (object) => {
    if (object?.textTransform?.type === "distort") {
        restoreDistortion(object);
        object.initDimensions();
        object.setCoords();
    }
    if (object?.type === "group") object.getObjects().forEach(restoreTextDistortions);
};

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
    const handleGroupChildSelection = (event) => {
        if (!event?.isClick || canvas.getActiveObject()?.type === "activeSelection") {
            return;
        }

        const selectionKeys = Array.isArray(canvas.selectionKey)
            ? canvas.selectionKey
            : [canvas.selectionKey ?? "shiftKey"];
        if (selectionKeys.some((key) => event.e?.[key])) return;

        const subTargets = event.currentSubTargets?.length
            ? event.currentSubTargets
            : event.subTargets ?? [];
        const child = [...subTargets].reverse().find(
            (target) => findCanvasLayerByObject(canvas, target)?.parent,
        );
        if (!child || canvas.getActiveObject() === child) return;

        canvas.setActiveObject(child, event.e);
        canvas.requestRenderAll();
    };

    ensureCanvasLayerIds(canvas);
    canvas.on("object:added", handleObjectAdded);
    canvas.on('selection:created', handleObjectSelected);
    canvas.on('selection:updated', handleObjectSelected);
    canvas.on('selection:cleared', handleSelectionCleared);
    canvas.on('mouse:up', handleGroupChildSelection);
    canvas.on('object:modified', handleObjectModified);
    canvas.on('object:moving', handleObjectModified);
    canvas.on('object:scaling', handleObjectModified);
    canvas.on('object:rotating', handleObjectModified);
    canvas.on('object:skewing', handleObjectModified);
    canvas.on('text:changed', handleTextChanged);
    return () => {
        stopPathEdit(canvas);
        canvas.off("object:added", handleObjectAdded);
        canvas.off("selection:created", handleObjectSelected);
        canvas.off("selection:updated", handleObjectSelected);
        canvas.off("selection:cleared", handleSelectionCleared);
        canvas.off('mouse:up', handleGroupChildSelection);
        canvas.off("object:modified", handleObjectModified);
        canvas.off("object:moving", handleObjectModified);
        canvas.off("object:scaling", handleObjectModified);
        canvas.off("object:rotating", handleObjectModified);
        canvas.off("object:skewing", handleObjectModified);
        canvas.off("text:changed", handleTextChanged);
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

export const onObjectSelected = (object, dispatch, canvas = object?.canvas) => {
    if (!object) return;
    const isText = getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.TEXT;
    const defaults = initialProperties;
    const layerMetadata = getLayerSelectionMetadata(canvas, object);
    dispatch(setSelectedProperties({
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
        },
    }));
};