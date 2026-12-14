import { useDispatch, useSelector } from "react-redux";
import { setColor } from "../../../store/ProductProperties";
import { showMessage } from "../../../utils/showMessage";
import { extractCanvasDesign, loadCanvasDesign, extractObjects } from "./canvasSerialization";
import { saveText } from "../../../api/designTextApi";
import { APP_MODE } from "../../../constant";
import { useParams } from "react-router-dom";

export function useCanvaAction({ mode, canvasesRef, mockupViews }) {
    const color = useSelector((state) => state.productProperties.color);
    const { textId } = useParams();
    const dispatch = useDispatch();

    const getCanvases = () => {
        if (!Array.isArray(mockupViews) || mockupViews.length === 0) {
            throw new Error("No canvas views are available.");
        }
        const canvases = new Map();
        for (const { position } of mockupViews) {
            const canvas = canvasesRef.current.get(position);
            if (!position || canvases.has(position) || !canvas) {
                throw new Error(`Canvas view "${position}" is not ready or is duplicated.`);
            }
            canvases.set(position, canvas);
        }
        return canvases;
    };

    const handleSave = async (dataForm) => {
        try {
            const canvases = getCanvases();
            const canvasObjects = extractObjects(canvases);
            dataForm.details = mode === APP_MODE.CONFIG_TEXT ? getFormTextDetals(canvasObjects) : [];
            if (mode === APP_MODE.CONFIG_TEXT) {
                dataForm.draftId = textId;
                await saveText(dataForm);
            }
            return canvasObjects;
        } catch (error) {
            console.error("Unable to extract canvas design:", error);
        }
    };

    const load = async (data) => {
        const canvases = getCanvases();
        await loadCanvasDesign(canvases, data, () =>
            [...canvases].every(([position, canvas]) => canvasesRef.current.get(position) === canvas),
        );
        dispatch(setColor(data.color));
    };

    return { handleSave, load };
}

function getFormTextDetals(canvasObjects){
    const details = [];
    for (let i=0; i < canvasObjects[0].objects.length; i++) {
        details.push({
            "sort" : i+1,
            "text": canvasObjects[0].objects[i].text,
            "properties" : canvasObjects[0].objects[i]
        });
    }
    return details;
}

