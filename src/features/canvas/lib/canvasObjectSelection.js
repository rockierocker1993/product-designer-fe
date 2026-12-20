import { fabric } from "fabric";
// import TransformControlDelete from "../../../assets/images/icon/TransformControlDelete.svg?raw";
// import TransformControlDuplicate from "../../../assets/images/icon/TransformControlDuplicate.svg?raw";
import TransformControlRotate from "../../../assets/images/icon/TransformControlRotate.svg?raw";
import TransformControlResize from "../../../assets/images/icon/TransformControlResize.svg?raw";
import { FABRIC_OBJECT_CATEGORY, getFabricObjectCategory } from "../../../constant";


const iconCache = new Map();

/**
 * Render transform control icon from SVG string.
 */
function renderTransformControlIcon(svg, prop) {
  svg = renderSvgIcon(svg, prop);
  if (!iconCache.has(svg)) {
    const blob = new Blob([svg], {
      type: "image/svg+xml;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => URL.revokeObjectURL(url);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      console.error("Unable to load a canvas transform control icon.");
    };
    img.src = url;

    iconCache.set(svg, img);
  }
  const img = iconCache.get(svg);
  return function renderIcon(ctx, left, top, styleOverride, fabricObject) {
    if (!img.complete || img.naturalWidth === 0) {
      return;
    }

    ctx.save();

    const zoom = fabricObject.canvas?.getZoom() || 1;

    ctx.translate(left, top);
    ctx.scale(1 / zoom, 1 / zoom);

    ctx.drawImage(
      img,
      -prop.size / 2,
      -prop.size / 2,
      prop.size,
      prop.size
    );

    ctx.restore();
  };
}

function renderSvgIcon(svgString, { size = 24, color = "black" } = {}) {
  return svgString
    .replace(/stroke="currentColor"/g, `stroke="${color}"`)
    .replace(/width=".*?"/, `width="${size}"`)
    .replace(/height=".*?"/, `height="${size}"`);
}

export function removeCanvasObject(canvas, object) {
  const parentGroup = canvas.getObjects().find(
    (candidate) =>
      candidate.type === "group" &&
      candidate.getObjects().includes(object),
  );

  if (parentGroup) {
    parentGroup.removeWithUpdate(object);
    canvas.fire("object:removed", { target: object });
    return;
  }

  canvas.remove(object);
}

export function duplicateCanvasObject(canvas, object, onClone) {
  object.clone((clone) => {
    clone.set({ left: object.left + 20, top: object.top + 20 });
    canvas.add(clone);
    onClone(clone);
  });
}

function renderShapeResizeHandle(ctx, left, top, _styleOverride, object) {
  ctx.save();
  ctx.translate(left, top);
  const angle = object.group ? fabric.util.qrDecompose(object.calcTransformMatrix()).angle : object.angle;
  ctx.rotate(fabric.util.degreesToRadians(angle));
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#084d42";
  ctx.stroke();
  ctx.restore();
}

function createShapeResizeControl(x, y) {
  const horizontal = y !== 0;
  return new fabric.Control({
    x,
    y,
    sizeX: horizontal ? 32 : 18,
    sizeY: horizontal ? 18 : 32,
    touchSizeX: horizontal ? 36 : 24,
    touchSizeY: horizontal ? 24 : 36,
    actionHandler: horizontal ? fabric.controlsUtils.scalingY : fabric.controlsUtils.scalingX,
    actionName: horizontal ? "scaleY" : "scaleX",
    cursorStyleHandler: fabric.controlsUtils.scaleCursorStyleHandler,
    mouseDownHandler(_event, transform) {
      const { target } = transform;
      const centered = target.canvas.centeredScaling || target.centeredScaling;
      if (centered ? !transform.altKey : transform.altKey) return;
      // Fabric only assigns opposite-edge origins to its built-in control names.
      if (x) transform.originX = x < 0 ? "right" : "left";
      if (y) transform.originY = y < 0 ? "bottom" : "top";
    },
    getVisibility(object, key) {
      return getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.SHAPE &&
        fabric.Control.prototype.getVisibility.call(this, object, key);
    },
    render(ctx, left, top, styleOverride, object) {
      if (horizontal) {
        renderShapeResizeHandle(ctx, left, top, styleOverride, object);
      } else {
        ctx.save();
        ctx.translate(left, top);
        ctx.rotate(Math.PI / 2);
        renderShapeResizeHandle(ctx, 0, 0, styleOverride, object);
        ctx.restore();
      }
    },
  });
}

/**
 * Install delete, duplicate, rotate and resize controls on Fabric objects.
 */
export function customTransformControl() {
  fabric.Object.prototype.controls.shapeResizeTop = createShapeResizeControl(0, -0.5);
  fabric.Object.prototype.controls.shapeResizeBottom = createShapeResizeControl(0, 0.5);
  fabric.Object.prototype.controls.shapeResizeLeft = createShapeResizeControl(-0.5, 0);
  fabric.Object.prototype.controls.shapeResizeRight = createShapeResizeControl(0.5, 0);
 /*
  fabric.Object.prototype.controls.deleteControl = new fabric.Control({
    x: -0.5,
    y: -0.5,
    cursorStyle: "pointer",
    mouseUpHandler: (evt, transform) => {
      const target = transform.target;
      const canvas = target.canvas;
      if (!canvas) return;

      if (target.type === 'activeSelection') {
        const objects = target.getObjects();
        canvas.discardActiveObject();
        objects.forEach((object) => removeCanvasObject(canvas, object));
      } else {
        removeCanvasObject(canvas, target);
        if (canvas.getActiveObject() === target) {
          canvas.discardActiveObject();
        }
      }
      canvas.requestRenderAll();
    },
    render: renderTransformControlIcon(TransformControlDelete, { size: 18, color: '#E5484D' }),
    cornerSize: 30
  });

  fabric.Object.prototype.controls.duplicateControl = new fabric.Control({
    x: -0.5,
    y: 0.5,
    cursorStyle: 'pointer',
    mouseUpHandler: (evt, transform) => {
      const target = transform.target;
      const canvas = target.canvas;
      if (!canvas) return;

      if (target.type === 'activeSelection') {
        const clonedObjects = [];
        const objects = target.getObjects();
        objects.forEach((object) => {
          duplicateCanvasObject(canvas, object, (clone) => {
            clonedObjects.push(clone);
            if (clonedObjects.length === objects.length) {
              canvas.discardActiveObject();
              const selection = new fabric.ActiveSelection(clonedObjects, { canvas });
              canvas.setActiveObject(selection);
              canvas.requestRenderAll();
            }
          });
        });
      } else {
        duplicateCanvasObject(canvas, target, (clone) => {
          canvas.setActiveObject(clone);
          canvas.requestRenderAll();
        });
      }
    },
    render: renderTransformControlIcon(TransformControlDuplicate, { size: 18, color: '#3B82F6' }),
    cornerSize: 30
  });
*/
  fabric.Object.prototype.controls.rotateCustom = new fabric.Control({
    x: 0.5,
    y: -0.5,
    cursorStyle: 'crosshair',
    actionHandler: fabric.controlsUtils.rotationWithSnapping,
    actionName: 'rotate',
    render: renderTransformControlIcon(TransformControlRotate, { size: 18, color: '#F59E0B' }),
    cornerSize: 30
  });

  fabric.Object.prototype.controls.customResize = new fabric.Control({
    x: 0.5,
    y: 0.5,
    cursorStyle: 'se-resize',
    actionHandler: fabric.controlsUtils.scalingEqually,
    actionName: 'resize',
    render: renderTransformControlIcon(TransformControlResize, { size: 18, color: '#10B981' }),
    cornerSize: 30
  });
}

/**
 * Hide default Fabric.js controls and set corner styles
 */
export function setupControlsVisibility() {
  fabric.Object.prototype.set({
    transparentCorners: false,
    cornerColor: 'transparent',
    borderColor: 'transparent',
  });

  fabric.Object.prototype.setControlsVisibility({
    mt: false,    // middle top
    mb: false,    // middle bottom
    ml: false,    // middle left
    mr: false,    // middle right
    tl: false,    // top left
    tr: false,    // top right
    bl: false,    // bottom left
    br: false,    // bottom right
    mtr: false    // rotation control
  });
}
