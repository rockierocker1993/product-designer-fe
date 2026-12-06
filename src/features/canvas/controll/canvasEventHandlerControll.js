import { clearSelectedProperties, initialProperties, setSelectedProperties } from "../../../store/PropertiesValue";
import { restoreDistortion, transformText } from "./useTransformText";
import { startPathEdit, stopPathEdit } from "./pathEditor";
import {
    ensureCanvasLayerIds,
    findCanvasLayerByObject,
    getLayerSelectionMetadata,
} from "./layerSelectionController";
import { showProperties, setFontPickerIsOpen } from "../../../store/Properties";
import { handleShowProperties } from "../../sidebar/rightbar/controll/righbarControll";
import {
    FABRIC_OBJECT_CATEGORY,
    getFabricObjectCategory
} from "../../../constant";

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
        const isText = getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.TEXT;
        if (isText && object.textTransform?.type === "custom") {
            startPathEdit(canvas, object);
        }
        handleShowProperties(isText ? "text" : null, dispatch);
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
        dispatch(showProperties("default"));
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

export const applyImageShapeTransparency = (
    object,
    maskImage,
    OUTSIDE_OPACITY = 0.2
) => {
    if (!object || !maskImage) {
        throw new Error("Object dan maskImage wajib tersedia");
    }

    if (object.__imageShapeTransparencyApplied) {
        return object.__imageShapeTransparencyCleanup;
    }

    const originalRender = object.render.bind(object);

    const objectCanvas = document.createElement("canvas");
    const maskCanvas = document.createElement("canvas");
    const outsideCanvas = document.createElement("canvas");
    const insideCanvas = document.createElement("canvas");
    const resultCanvas = document.createElement("canvas");

    const objectCtx = objectCanvas.getContext("2d");
    const maskCtx = maskCanvas.getContext("2d");
    const outsideCtx = outsideCanvas.getContext("2d");
    const insideCtx = insideCanvas.getContext("2d");
    const resultCtx = resultCanvas.getContext("2d");

    const resizeCanvas = (canvas, width, height) => {
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
    };

    // FIX: Bersihkan seluruh buffer dengan identity transform
    const clearCanvas = (ctx, width, height) => {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.restore();
    };

    object.__imageShapeTransparencyApplied = true;

    object.render = function (ctx) {
        // Export menggunakan rendering normal
        if (this.canvas?.__exporting) {
            originalRender(ctx);
            return;
        }

        const width = ctx.canvas.width;
        const height = ctx.canvas.height;

        resizeCanvas(objectCanvas, width, height);
        resizeCanvas(maskCanvas, width, height);
        resizeCanvas(outsideCanvas, width, height);
        resizeCanvas(insideCanvas, width, height);
        resizeCanvas(resultCanvas, width, height);

        const transform = ctx.getTransform();

        // ==========================================
        // 1. Render objek desain
        // ==========================================

        clearCanvas(objectCtx, width, height);

        objectCtx.setTransform(transform);
        originalRender(objectCtx);

        // ==========================================
        // 2. Render alpha mask
        // ==========================================

        clearCanvas(maskCtx, width, height);

        const maskElement = maskImage.getElement();
        const maskTransform = maskImage.calcTransformMatrix();

        maskCtx.setTransform(transform);
        maskCtx.transform(...maskTransform);

        maskCtx.drawImage(
            maskElement,
            -maskImage.width / 2,
            -maskImage.height / 2,
            maskImage.width,
            maskImage.height
        );

        // ==========================================
        // 3. Outside area
        // ==========================================

        clearCanvas(outsideCtx, width, height);

        outsideCtx.globalCompositeOperation = "source-over";
        outsideCtx.drawImage(objectCanvas, 0, 0);

        outsideCtx.globalCompositeOperation = "destination-out";
        outsideCtx.drawImage(maskCanvas, 0, 0);

        outsideCtx.globalCompositeOperation = "source-over";

        // ==========================================
        // 4. Inside area
        // ==========================================

        clearCanvas(insideCtx, width, height);

        insideCtx.globalCompositeOperation = "source-over";
        insideCtx.drawImage(objectCanvas, 0, 0);

        insideCtx.globalCompositeOperation = "destination-in";
        insideCtx.drawImage(maskCanvas, 0, 0);

        insideCtx.globalCompositeOperation = "source-over";

        // ==========================================
        // 5. Combine
        // ==========================================

        clearCanvas(resultCtx, width, height);

        resultCtx.globalAlpha = OUTSIDE_OPACITY;
        resultCtx.drawImage(outsideCanvas, 0, 0);

        resultCtx.globalAlpha = 1;
        resultCtx.drawImage(insideCanvas, 0, 0);

        resultCtx.globalAlpha = 1;
        resultCtx.globalCompositeOperation = "source-over";

        // ==========================================
        // 6. Draw result to Fabric context
        // ==========================================

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(resultCanvas, 0, 0);
        ctx.restore();
    };

    const cleanup = () => {
        object.render = originalRender;

        object.__imageShapeTransparencyApplied = false;
        delete object.__imageShapeTransparencyCleanup;

        object.canvas?.requestRenderAll();
    };

    object.__imageShapeTransparencyCleanup = cleanup;

    object.canvas?.requestRenderAll();

    return cleanup;
};

/**
 * Membuat efek transparansi pada bagian objek
 * yang berada di luar Design Boundary.
 *
 * Objek tetap satu instance Fabric.js.
 */
const OUTSIDE_EXTENT = 100000;

export const applyPartialTransparency = async (object, DESIGN_BOUNDARY, _canvasWidth, _canvasHeight, OUTSIDE_OPACITY) => {
    if (object.__partialTransparencyApplied) return;
    const originalRender = object.render.bind(object);
    object.__partialTransparencyApplied = true;
    object.render = function (ctx) {
        // Saat export, render objek secara normal.
        if (this.canvas?.__exporting) {
            originalRender(ctx);
            return;
        }
        const { left, top, width, height } = DESIGN_BOUNDARY;
        ctx.save();
        // ==================================
        // 1. Render area luar opacity ${OUTSIDE_OPACITY}
        // ==================================
        ctx.globalAlpha *= OUTSIDE_OPACITY;
        ctx.beginPath();
        // Seluruh scene dikurangi area desain (even-odd), sehingga tetap benar saat zoom/pan.
        ctx.rect(-OUTSIDE_EXTENT, -OUTSIDE_EXTENT, OUTSIDE_EXTENT * 2, OUTSIDE_EXTENT * 2);
        ctx.rect(left, top, width, height);
        ctx.clip("evenodd");
        originalRender(ctx);
        ctx.restore();
        // ==================================
        // 2. Render area dalam opacity 100%
        // ==================================
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, width, height);
        ctx.clip();
        originalRender(ctx);
        ctx.restore();
    };
}
