import { fabric } from "fabric";

const ANCHOR_RADIUS = 6;
const CONTROL_RADIUS = 5;
const HIT_RADIUS = 10;
const EDITOR_COLOR = "#084D42";

const COORD_COUNT = { M: 1, L: 1, C: 3, Z: 0 };

/**
 * Converts any absolute path command (H, V, S, Q, T) into M, L, C and Z so that
 * every curve has exactly two Bézier handles.
 * @param {Array<Array<string|number>>} commands Absolute Fabric path commands.
 * @returns {Array<Array<string|number>>} Normalized commands.
 */
export function normalizePathCommands(commands) {
    const result = [];
    let cx = 0;
    let cy = 0;
    let startX = 0;
    let startY = 0;
    let lastCubic = null;
    let lastQuad = null;

    commands.forEach((command) => {
        const [type, ...args] = command;
        let nextCubic = null;
        let nextQuad = null;
        switch (type) {
            case "M":
                result.push(["M", args[0], args[1]]);
                cx = startX = args[0];
                cy = startY = args[1];
                break;
            case "L":
                result.push(["L", args[0], args[1]]);
                [cx, cy] = args;
                break;
            case "H":
                result.push(["L", args[0], cy]);
                cx = args[0];
                break;
            case "V":
                result.push(["L", cx, args[0]]);
                cy = args[0];
                break;
            case "C":
                result.push(["C", ...args]);
                nextCubic = { x: args[2], y: args[3] };
                [cx, cy] = [args[4], args[5]];
                break;
            case "S": {
                const c1 = lastCubic ? { x: 2 * cx - lastCubic.x, y: 2 * cy - lastCubic.y } : { x: cx, y: cy };
                result.push(["C", c1.x, c1.y, args[0], args[1], args[2], args[3]]);
                nextCubic = { x: args[0], y: args[1] };
                [cx, cy] = [args[2], args[3]];
                break;
            }
            case "Q":
            case "T": {
                let qx;
                let qy;
                let x;
                let y;
                if (type === "Q") {
                    [qx, qy, x, y] = args;
                } else {
                    const reflected = lastQuad ? { x: 2 * cx - lastQuad.x, y: 2 * cy - lastQuad.y } : { x: cx, y: cy };
                    [qx, qy] = [reflected.x, reflected.y];
                    [x, y] = args;
                }
                result.push([
                    "C",
                    cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy),
                    x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y),
                    x, y,
                ]);
                nextQuad = { x: qx, y: qy };
                [cx, cy] = [x, y];
                break;
            }
            case "Z":
                result.push(["Z"]);
                [cx, cy] = [startX, startY];
                break;
            default:
                break;
        }
        lastCubic = nextCubic;
        lastQuad = nextQuad;
    });

    return result;
}

/**
 * List editable anchors and controls, including each control's anchor reference.
 * @param {Array<Array<string|number>>} commands Normalized path commands.
 * @returns {object[]} Editable point references.
 */
export function getPathPoints(commands) {
    const points = [];
    let previousAnchor = null;
    commands.forEach((command, cmd) => {
        const type = command[0];
        if (type === "C") {
            points.push({ kind: "control", cmd, idx: 1, from: previousAnchor });
            points.push({ kind: "control", cmd, idx: 3, from: { cmd, idx: 5 } });
        }
        if (COORD_COUNT[type] > 0) {
            const idx = COORD_COUNT[type] === 3 ? 5 : 1;
            const anchor = { kind: "anchor", cmd, idx };
            points.push(anchor);
            previousAnchor = { cmd, idx };
        }
    });
    return points;
}

const pointValue = (commands, ref) => ({ x: commands[ref.cmd][ref.idx], y: commands[ref.cmd][ref.idx + 1] });

function setPointValue(commands, ref, x, y) {
    commands[ref.cmd][ref.idx] = x;
    commands[ref.cmd][ref.idx + 1] = y;
}

/**
 * Moves a point. Moving an anchor also carries the handles attached to it.
 * @param {Array<Array<string|number>>} commands Mutable path commands.
 * @param {object} point Editable point reference.
 * @param {number} x New path-space x coordinate.
 * @param {number} y New path-space y coordinate.
 */
export function movePathPoint(commands, point, x, y) {
    const current = pointValue(commands, point);
    const dx = x - current.x;
    const dy = y - current.y;
    setPointValue(commands, point, x, y);
    if (point.kind !== "anchor") return;

    const shift = (ref) => {
        const value = pointValue(commands, ref);
        setPointValue(commands, ref, value.x + dx, value.y + dy);
    };
    if (commands[point.cmd][0] === "C") shift({ cmd: point.cmd, idx: 3 });
    if (commands[point.cmd + 1]?.[0] === "C") shift({ cmd: point.cmd + 1, idx: 1 });
}

/**
 * Match Fabric's path origin when mapping between path coordinates and the text center.
 * Converts between that space and scene coordinates.
 * @param {fabric.Text} text Text with an attached Fabric path.
 * @returns {{toScene: Function, toPath: Function}} Coordinate conversion functions.
 */
export function createPathMapper(text) {
    const { path } = text;
    const origin = fabric.util.getPointOnPath(path.path, 0, path.segmentsInfo);
    const shiftX = origin.x + path.pathOffset.x;
    const shiftY = origin.y + path.pathOffset.y;
    const matrix = text.calcTransformMatrix();
    const inverse = fabric.util.invertTransform(matrix);
    return {
        toScene: ({ x, y }) => fabric.util.transformPoint({ x: x - shiftX, y: y - shiftY }, matrix),
        toPath: (point) => {
            const local = fabric.util.transformPoint(point, inverse);
            return { x: local.x + shiftX, y: local.y + shiftY };
        },
    };
}

function refreshTextPath(text) {
    const { path } = text;
    fabric.Polyline.prototype._setPositionDimensions.call(path, {});
    text.setPathInfo();
    text.initDimensions();
    text.textTransform = {
        ...text.textTransform,
        type: "custom",
        fabricPath: JSON.parse(JSON.stringify(path.path)),
    };
    text.dirty = true;
    text.setCoords();
}

/**
 * Drags a point to a scene position. The text is re-laid out and shifted so that a point that
 * is not being dragged stays where it was on the canvas.
 * @param {fabric.Text} text Text with an editable path.
 * @param {object} point Editable point reference.
 * @param {{x: number, y: number}} scenePoint Pointer position in canvas coordinates.
 */
export function movePointToScene(text, point, scenePoint) {
    const commands = text.path.path;
    const reference = getPathPoints(commands).find(
        (candidate) => candidate.kind === "anchor" && !(candidate.cmd === point.cmd && candidate.idx === point.idx),
    );
    const before = reference && createPathMapper(text).toScene(pointValue(commands, reference));

    const local = createPathMapper(text).toPath(scenePoint);
    movePathPoint(commands, point, local.x, local.y);
    refreshTextPath(text);

    if (reference) {
        const after = createPathMapper(text).toScene(pointValue(commands, reference));
        text.set({ left: text.left + before.x - after.x, top: text.top + before.y - after.y });
        text.setCoords();
    }
}

function drawEditor(canvas, text) {
    const commands = text.path.path;
    const mapper = createPathMapper(text);
    const zoom = canvas.getZoom();
    const scene = (ref) => mapper.toScene(pointValue(commands, ref));
    const ctx = canvas.getContext();

    ctx.save();
    ctx.transform(...canvas.viewportTransform);
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeStyle = EDITOR_COLOR;
    ctx.setLineDash([6 / zoom, 4 / zoom]);

    ctx.beginPath();
    commands.forEach((command, cmd) => {
        if (command[0] === "M") {
            const point = scene({ cmd, idx: 1 });
            ctx.moveTo(point.x, point.y);
        } else if (command[0] === "L") {
            const point = scene({ cmd, idx: 1 });
            ctx.lineTo(point.x, point.y);
        } else if (command[0] === "C") {
            const c1 = scene({ cmd, idx: 1 });
            const c2 = scene({ cmd, idx: 3 });
            const end = scene({ cmd, idx: 5 });
            ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, end.x, end.y);
        }
    });
    ctx.stroke();
    ctx.setLineDash([]);

    const points = getPathPoints(commands);
    ctx.lineWidth = 1 / zoom;
    points.forEach((point) => {
        if (point.kind !== "control" || !point.from) return;
        const from = scene(point.from);
        const to = scene(point);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
    });

    points.forEach((point) => {
        const position = scene(point);
        const isAnchor = point.kind === "anchor";
        ctx.beginPath();
        ctx.arc(position.x, position.y, (isAnchor ? ANCHOR_RADIUS : CONTROL_RADIUS) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = isAnchor ? "#ffffff" : EDITOR_COLOR;
        ctx.lineWidth = 2 / zoom;
        ctx.fill();
        ctx.stroke();
    });
    ctx.restore();
}

/** Return whether a path editor is active, optionally for a specific text object. */
export function isPathEditing(canvas, text) {
    return !!canvas?.__pathEditor && (!text || canvas.__pathEditor.text === text);
}

/** Stop path editing and remove its event listeners. */
export function stopPathEdit(canvas) {
    const editor = canvas?.__pathEditor;
    if (!editor) return;
    editor.cleanup();
    delete canvas.__pathEditor;
    canvas.requestRenderAll();
}

/**
 * Starts the node editor for the path of a text object: anchors and Bézier handles can be dragged with the mouse.
 * @param {fabric.Canvas} canvas Canvas containing the text.
 * @param {fabric.Text} text Text with a path to edit.
 * @returns {boolean} Whether the editor is active.
 */
export function startPathEdit(canvas, text) {
    if (!canvas || !text?.path || text.group) return false;
    if (isPathEditing(canvas, text)) {
        canvas.requestRenderAll();
        return true;
    }
    stopPathEdit(canvas);

    text.path.path = normalizePathCommands(text.path.path);
    text.setPathInfo();

    const hitTest = (event) => {
        const pointer = canvas.getPointer(event);
        const commands = text.path.path;
        const mapper = createPathMapper(text);
        const radius = HIT_RADIUS / canvas.getZoom();
        // Anchors win over a handle that overlaps them.
        const points = getPathPoints(commands).sort((a, b) => (a.kind === "anchor" ? -1 : 0) - (b.kind === "anchor" ? -1 : 0));
        return points.find((point) => {
            const position = mapper.toScene(pointValue(commands, point));
            return Math.hypot(position.x - pointer.x, position.y - pointer.y) <= radius;
        }) ?? null;
    };

    let dragging = null;
    const onMove = (event) => {
        if (!dragging) return;
        movePointToScene(text, dragging, canvas.getPointer(event));
        canvas.requestRenderAll();
    };
    const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        if (!dragging) return;
        dragging = null;
        canvas.fire("object:modified", { target: text });
        text.fire("modified");
    };
    const onDown = (event) => {
        if (event.button !== 0) return;
        const hit = hitTest(event);
        if (!hit) return;
        event.preventDefault();
        event.stopPropagation();
        dragging = hit;
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
    };
    const onKeyDown = (event) => {
        if (event.key === "Escape") stopPathEdit(canvas);
    };
    const onAfterRender = () => drawEditor(canvas, text);
    const onSelectionChange = () => {
        if (canvas.getActiveObject() !== text) stopPathEdit(canvas);
    };
    const onRemoved = (event) => {
        if (event.target === text) stopPathEdit(canvas);
    };

    // Capture on the wrapper so Fabric never sees clicks that land on a handle.
    const wrapper = canvas.wrapperEl;
    wrapper.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKeyDown);
    canvas.on("after:render", onAfterRender);
    canvas.on("selection:cleared", onSelectionChange);
    canvas.on("selection:updated", onSelectionChange);
    canvas.on("object:removed", onRemoved);

    canvas.__pathEditor = {
        text,
        cleanup: () => {
            wrapper.removeEventListener("mousedown", onDown, true);
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
            canvas.off("after:render", onAfterRender);
            canvas.off("selection:cleared", onSelectionChange);
            canvas.off("selection:updated", onSelectionChange);
            canvas.off("object:removed", onRemoved);
        },
    };
    canvas.requestRenderAll();
    return true;
}
