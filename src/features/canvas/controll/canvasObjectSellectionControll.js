import { fabric } from "fabric";
import TransformControlDelete from "../../../assets/images/icon/TransformControlDelete.svg?raw";
import TransformControlDuplicate from "../../../assets/images/icon/TransformControlDuplicate.svg?raw";
import TransformControlRotate from "../../../assets/images/icon/TransformControlRotate.svg?raw";
import TransformControlResize from "../../../assets/images/icon/TransformControlResize.svg?raw";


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

function removeCanvasObject(canvas, object) {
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

/**
 * Setup custom transform controls for Fabric.js objects
 */
export function customTransformControl() {
  // DELETE CONTROL
  fabric.Object.prototype.controls.deleteControl = new fabric.Control({
    x: -0.5,
    y: -0.5,
    cursorStyle: "pointer",
    mouseUpHandler: (evt, transform) => {
      const target = transform.target;
      const canvas = target.canvas;
      if (!canvas) return;

      // Check if this is active selection (multiple objects)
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

  // DUPLICATE CONTROL
  fabric.Object.prototype.controls.duplicateControl = new fabric.Control({
    x: -0.5,
    y: 0.5,
    cursorStyle: 'pointer',
    mouseUpHandler: (evt, transform) => {
      const target = transform.target;
      const canvas = target.canvas;
      if (!canvas) return;

      // Check if this is active selection (multiple objects)
      if (target.type === 'activeSelection') {
        const clonedObjects = [];
        target.forEachObject((obj) => {
          obj.clone((clone) => {
            clone.set({
              left: obj.left + 20,
              top: obj.top + 20
            });
            canvas.add(clone);
            clonedObjects.push(clone);

            // If all objects are cloned, create new selection
            if (clonedObjects.length === target._objects.length) {
              canvas.discardActiveObject();
              const sel = new fabric.ActiveSelection(clonedObjects, {
                canvas: canvas
              });
              canvas.setActiveObject(sel);
              canvas.requestRenderAll();
            }
          });
        });
      } else {
        // Single object
        target.clone((clone) => {
          clone.set({
            left: target.left + 20,
            top: target.top + 20
          });
          canvas.add(clone);
          canvas.setActiveObject(clone);
          canvas.requestRenderAll();
        });
      }
    },
    render: renderTransformControlIcon(TransformControlDuplicate, { size: 18, color: '#3B82F6' }),
    cornerSize: 30
  });

  // ROTATE CONTROL
  fabric.Object.prototype.controls.rotateCustom = new fabric.Control({
    x: 0.5,
    y: -0.5,
    cursorStyle: 'crosshair',
    actionHandler: fabric.controlsUtils.rotationWithSnapping,
    actionName: 'rotate',
    render: renderTransformControlIcon(TransformControlRotate, { size: 18, color: '#F59E0B' }),
    cornerSize: 30
  });

  // RESIZE CONTROL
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
