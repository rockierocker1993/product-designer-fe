
import { Bold, Italic, Strikethrough, Underline } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setFontStyle, setFontWeight, setLinethrough, setShapeFill, setTextColor, setUnderline } from "../store/selectedObjectSlice";
import { getBoldAndNormalWeights, isBold } from "../features/canvas/lib/typography";
import ColorPicker from "./ColorPicker";

export function ButtonBold() {
    const dispatch = useDispatch();
    const { typography, metadata } = useSelector((state) => state.propertiesValue);
    const { boldWeight, normalWeight } = getBoldAndNormalWeights(metadata);
    const isBoldValue = isBold(boldWeight, typography);

    return (
        boldWeight && (
            <button
                className={`icon-btn-border ${isBoldValue ? "is-active" : ""}`.trim()}
                type="button"
                aria-label="Bold"
                title="Bold"
                aria-pressed={Boolean(isBoldValue)}
                disabled={isBoldValue && !normalWeight}
                onClick={() => dispatch(setFontWeight({ data: String(isBoldValue ? normalWeight.value : boldWeight.value), renderObject: true }))}
            >
                <Bold size={14} />
            </button>
        )
    );
}

export function ButtonItalic() {
    const dispatch = useDispatch();
    const { typography, metadata } = useSelector((state) => state.propertiesValue);

    return (
        metadata.fontStyleList.some((item) => item.key === "italic") && (
            <button
                className={`icon-btn-border ${typography.fontStyle === "italic" ? "is-active" : ""}`.trim()}
                type="button"
                aria-label="Italic"
                title="Italic"
                onClick={() => dispatch(setFontStyle({ data: typography.fontStyle === "italic" ? "normal" : "italic", renderObject: true }))}
            >
                <Italic size={14} />
            </button>
        )
    );
}

export function ButtonUnderline() {
    const dispatch = useDispatch();
    const { typography } = useSelector((state) => state.propertiesValue);

    return (
        <button
            className={`icon-btn-border ${typography.underline ? "is-active" : ""}`.trim()}
            type="button"
            aria-label="Underline"
            title="Underline"
            onClick={() => dispatch(setUnderline({ data: !typography.underline, renderObject: true }))}
        >
            <Underline size={14} />
        </button>
    );
}

export function ButtonStrikethrough() {
    const dispatch = useDispatch();
    const { typography } = useSelector((state) => state.propertiesValue);

    return (
        <button
            className={`icon-btn-border ${typography.linethrough ? "is-active" : ""}`.trim()}
            type="button"
            aria-label="Strike through"
            title="Strike through"
            onClick={() => dispatch(setLinethrough({ data: !typography.linethrough, renderObject: true }))}
        >
            <Strikethrough size={14} />
        </button>
    );
}

export function ShapeColorPicker() {
    const dispatch = useDispatch();
    const { shape } = useSelector((state) => state.propertiesValue);

    return (
        <ColorPicker
            colorHex={shape.fill}
            ariaLabel="Shape color"
            onChange={(colorHex) => dispatch(setShapeFill({ data: colorHex, renderObject: true }))}
        />
    );
}

export function TextColorPicker() {
    const dispatch = useDispatch();
    const { typography } = useSelector((state) => state.propertiesValue);

    return (
        <ColorPicker
            colorHex={typography.textColor}
            ariaLabel="Text color"
            onChange={(colorHex) => dispatch(setTextColor({ data: colorHex, renderObject: true }))}
        />
    );
}