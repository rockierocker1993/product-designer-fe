import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { FABRIC_OBJECT_CATEGORY, getFabricObjectCategory } from "../../../constant";
import { Bold, Copy, Italic, Strikethrough, Trash2, Underline } from "lucide-react";
import { removeCanvasObject } from "../lib/canvasObjectSelection";
import { useSelector, useDispatch } from "react-redux";
import { getBoldAndNormalWeights, isBold } from "../lib/typography";
const GAP = 12;

export function useCanvasSelectionToolbar(canvas) {
    const [anchor, setAnchor] = useState(null);
    const toolbarRef = useRef(null);
    const [actions, setActions] = useState([]);
    const dispatch = useDispatch();
    useEffect(() => {
        const updatePosition = () => {
            const object = canvas.getActiveObject();
            const element = canvas.upperCanvasEl;
            if (!object || !element || !canvas.width || !canvas.height) {
                setAnchor(null);
                return;
            }

            const rect = element.getBoundingClientRect();
            if (!rect.width || !rect.height) {
                setAnchor(null);
                return;
            }
            const points = object.getCoords(true, true).map((point) => {
                const absolute = object.group
                    ? fabric.util.transformPoint(point, object.group.calcTransformMatrix())
                    : point;
                const viewport = fabric.util.transformPoint(absolute, canvas.viewportTransform);
                return {
                    x: rect.left + viewport.x * rect.width / canvas.width,
                    y: rect.top + viewport.y * rect.height / canvas.height,
                };
            });
            const left = Math.min(...points.map((point) => point.x));
            const right = Math.max(...points.map((point) => point.x));
            const top = Math.min(...points.map((point) => point.y));
            const bottom = Math.max(...points.map((point) => point.y));
            const view = element.ownerDocument.defaultView;
            const limits = {
                left: Math.max(rect.left, 0) + GAP,
                right: Math.min(rect.right, view.innerWidth) - GAP,
                top: Math.max(rect.top, 0) + GAP,
                bottom: Math.min(rect.bottom, view.innerHeight) - GAP,
            };
            if (right < limits.left || left > limits.right ||
                bottom < limits.top || top > limits.bottom ||
                limits.right <= limits.left || limits.bottom <= limits.top) {
                setAnchor(null);
                return;
            }
            const next = {
                left, right, top, bottom,
                limitLeft: limits.left, limitRight: limits.right,
                limitTop: limits.top, limitBottom: limits.bottom,
            };
            setAnchor((current) => current && Object.keys(next).every((key) => current[key] === next[key])
                ? current : next);

            setActionsToolbar(canvas, object, setActions);

        };

        const events = ["selection:created", "selection:updated", "selection:cleared", "after:render"];
        const view = canvas.upperCanvasEl.ownerDocument.defaultView;
        events.forEach((event) => canvas.on(event, updatePosition));
        view.addEventListener("resize", updatePosition);
        view.addEventListener("scroll", updatePosition, true);
        updatePosition();
        return () => {
            events.forEach((event) => canvas.off(event, updatePosition));
            view.removeEventListener("resize", updatePosition);
            view.removeEventListener("scroll", updatePosition, true);
        };
    }, [canvas]);



    useLayoutEffect(() => {
        if (!anchor || !toolbarRef.current) return;
        const toolbar = toolbarRef.current;
        toolbar.style.maxWidth = `${anchor.limitRight - anchor.limitLeft}px`;
        const { width, height } = toolbar.getBoundingClientRect();
        const centered = (anchor.left + anchor.right - width) / 2;
        const left = Math.max(anchor.limitLeft, Math.min(centered, anchor.limitRight - width));
        const above = anchor.top - height - GAP;
        const below = anchor.bottom + GAP;
        const top = above >= anchor.limitTop ? above
            : Math.max(anchor.limitTop, Math.min(below, anchor.limitBottom - height));
        toolbar.style.left = `${left}px`;
        toolbar.style.top = `${top}px`;
        toolbar.style.visibility = "visible";
    }, [anchor]);

    return {
        anchor,
        toolbarRef,
        actions,
    };
}


const onClickDuplicate = (canvas, object) => {
    if (!canvas || !object || canvas.getActiveObject() !== object) return;

    const transform = object.group ? object.calcTransformMatrix() : null;

    object.clone((clone) => {
        if (!clone || canvas.getActiveObject() !== object) return;

        if (transform) {
            fabric.util.applyTransformToObject(clone, transform);
        }

        canvas.discardActiveObject();

        clone.set({
            left: clone.left + 20,
            top: clone.top + 20,
        });

        if (clone.type === "activeSelection") {
            clone.canvas = canvas;
            clone.forEachObject((item) => canvas.add(item));
        } else {
            canvas.add(clone);
        }

        clone.setCoords();
        canvas.setActiveObject(clone);
        canvas.requestRenderAll();
    });
};

const onClickDelete = (canvas, object) => {
    if (!canvas || !object || canvas.getActiveObject() !== object) return;

    if (object.type === "activeSelection") {
        const objects = [...object.getObjects()];
        canvas.discardActiveObject();
        objects.forEach((item) => removeCanvasObject(canvas, item));
    } else {
        removeCanvasObject(canvas, object);
        if (canvas.getActiveObject() === object) {
            canvas.discardActiveObject();
        }
    }

    canvas.requestRenderAll();
};


function setActionsToolbar(canvas, activeObject, setActions) {

    const ACTIONS_DEFAULT = [
        { id: "divider"},
        { id: "duplicate", label: "Duplicate", icon: Copy, onClick: () => onClickDuplicate(canvas, activeObject) },
        { id: "delete", label: "Delete", icon: Trash2, onClick: () => onClickDelete(canvas, activeObject) },
        
    ];

    const ACTIONS_TEXT = [
        { id: "text-color-picker"},
        { id: "bold"},
        { id: "italic"},
        { id: "underline"},
        { id: "strikethrough"},
    ];

    const ACTIONS_SHAPE = [
        { id: "shape-color-picker"},
    ];
    if (!activeObject) {
        setActions(ACTIONS_DEFAULT);
        return { actions };
    }
    const isTextObject = getFabricObjectCategory(activeObject) === FABRIC_OBJECT_CATEGORY.TEXT;
    const isShapeObject = getFabricObjectCategory(activeObject) === FABRIC_OBJECT_CATEGORY.SHAPE;
    if (isTextObject) {
        setActions([...ACTIONS_TEXT, ...ACTIONS_DEFAULT]);
    } else if (isShapeObject) {
        setActions([...ACTIONS_SHAPE, ...ACTIONS_DEFAULT]);
    } else {
        setActions(ACTIONS_DEFAULT);
    }
}


