/**
 * Fade the part of an object outside an image mask while editing.
 * @param {fabric.Object} object Object to render.
 * @param {fabric.Image} maskImage Image defining the editable area.
 * @param {number} [outsideOpacity=0.2] Opacity outside the mask.
 * @returns {Function} Restores the original render method.
 */
export const applyImageShapeTransparency = (
    object,
    maskImage,
    outsideOpacity = 0.2
) => {
    if (!object || !maskImage) {
        throw new Error("Object dan maskImage wajib tersedia");
    }

    if (object.__imageShapeTransparencyApplied) {
        return object.__imageShapeTransparencyCleanup;
    }

    const originalRender = object.render.bind(object);

    const [objectCanvas, maskCanvas, outsideCanvas, insideCanvas, resultCanvas] =
        Array.from({ length: 5 }, () => document.createElement("canvas"));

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

    const clearCanvas = (ctx, width, height) => {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.restore();
    };

    const applyMask = (targetCtx, operation, width, height) => {
        clearCanvas(targetCtx, width, height);
        targetCtx.globalCompositeOperation = "source-over";
        targetCtx.drawImage(objectCanvas, 0, 0);
        targetCtx.globalCompositeOperation = operation;
        targetCtx.drawImage(maskCanvas, 0, 0);
        targetCtx.globalCompositeOperation = "source-over";
    };

    object.__imageShapeTransparencyApplied = true;

    object.render = function (ctx) {
        if (this.canvas?.__exporting) {
            originalRender(ctx);
            return;
        }

        const width = ctx.canvas.width;
        const height = ctx.canvas.height;

        [objectCanvas, maskCanvas, outsideCanvas, insideCanvas, resultCanvas]
            .forEach((canvas) => resizeCanvas(canvas, width, height));

        const transform = ctx.getTransform();

        clearCanvas(objectCtx, width, height);
        objectCtx.setTransform(transform);
        originalRender(objectCtx);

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

        applyMask(outsideCtx, "destination-out", width, height);
        applyMask(insideCtx, "destination-in", width, height);

        clearCanvas(resultCtx, width, height);

        resultCtx.globalAlpha = outsideOpacity;
        resultCtx.drawImage(outsideCanvas, 0, 0);

        resultCtx.globalAlpha = 1;
        resultCtx.drawImage(insideCanvas, 0, 0);

        resultCtx.globalAlpha = 1;
        resultCtx.globalCompositeOperation = "source-over";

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
 * Fade the part of an object outside the rectangular design boundary.
 * Export rendering remains unchanged.
 * @param {fabric.Object} object Object to render.
 * @param {{left: number, top: number, width: number, height: number}} boundary Design area.
 * @param {number} _canvasWidth Retained for API compatibility.
 * @param {number} _canvasHeight Retained for API compatibility.
 * @param {number} outsideOpacity Opacity outside the boundary.
 * @returns {Promise<void>}
 */
const OUTSIDE_EXTENT = 100000;
export const applyPartialTransparency = async (object, boundary, _canvasWidth, _canvasHeight, outsideOpacity) => {
    if (object.__partialTransparencyApplied) return;
    const originalRender = object.render.bind(object);
    object.__partialTransparencyApplied = true;
    object.render = function (ctx) {
        if (this.canvas?.__exporting) {
            originalRender(ctx);
            return;
        }
        const { left, top, width, height } = boundary;
        ctx.save();
        ctx.globalAlpha *= outsideOpacity;
        ctx.beginPath();
        ctx.rect(-OUTSIDE_EXTENT, -OUTSIDE_EXTENT, OUTSIDE_EXTENT * 2, OUTSIDE_EXTENT * 2);
        ctx.rect(left, top, width, height);
        ctx.clip("evenodd");
        originalRender(ctx);
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, width, height);
        ctx.clip();
        originalRender(ctx);
        ctx.restore();
    };
}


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

