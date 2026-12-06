import { useSelector } from "react-redux";

export function FontItem({
    font,
    onSelect
}) {
    const { typography } = useSelector((state) => state.propertiesValue);
    
    return (
        <div className={`font-item ${typography.fontFamily === font?.name ? "selected" : ""}`}>
            <button className="font-preview"
                style={{
                    fontFamily: font?.name ?? "inherit",
                    fontWeight: font?.weight ?? 400
                }}
                onClick={() => onSelect?.(font)}
            >
                {font?.name ?? ""}
            </button>
        </div>
    );
}