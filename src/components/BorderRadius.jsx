import { useEffect, useId, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

const INITIAL_VALUE = {
    topLeft: 0,
    topRight: 0,
    bottomLeft: 0,
    bottomRight: 0,
    scaleCorners: false,
};

const CORNERS = [
    { key: "topLeft", label: "Top left", icon: "top-left" },
    { key: "topRight", label: "Top right", icon: "top-right" },
    { key: "bottomLeft", label: "Bottom left", icon: "bottom-left" },
    { key: "bottomRight", label: "Bottom right", icon: "bottom-right" },
];

function RadiusInput({ label, icon, value, onChange }) {
    const [draft, setDraft] = useState(null);

    return (
        <label className="border-radius-input">
            <span className={`border-radius-corner is-${icon}`} aria-hidden="true" />
            <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                aria-label={label}
                placeholder={value === null ? "Mixed" : undefined}
                value={draft ?? value ?? ""}
                onChange={(event) => {
                    const next = event.target.value;
                    setDraft(next);
                    if (next !== "" && Number.isFinite(Number(next)) && Number(next) >= 0) {
                        onChange(Number(next));
                    }
                }}
                onBlur={() => setDraft(null)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                    }
                }}
            />
        </label>
    );
}

/**
 * value and onChange use { topLeft, topRight, bottomLeft, bottomRight, scaleCorners }.
 * The consuming editor is responsible for applying these settings.
 */
export default function BorderRadius({ value, onChange }) {
    const [internalValue, setInternalValue] = useState(INITIAL_VALUE);
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const panelId = useId();
    const current = value ?? internalValue;
    const commonRadius = CORNERS.every(({ key }) => current[key] === current.topLeft)
        ? current.topLeft
        : null;

    const updateValue = (changes) => {
        const next = { ...current, ...changes };
        if (value == null) setInternalValue(next);
        onChange?.(next);
    };

    useEffect(() => {
        if (!isOpen) return;
        const document = rootRef.current.ownerDocument;
        const handlePointerDown = (event) => {
            if (!rootRef.current?.contains(event.target)) setIsOpen(false);
        };
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                buttonRef.current?.focus();
            }
        };
        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    return (
        <div className="border-radius-control" ref={rootRef}>
            <div className="border-radius-control-row">
                <RadiusInput
                    label="All corner radii"
                    icon="top-left"
                    value={commonRadius}
                    onChange={(radius) => updateValue({
                        topLeft: radius,
                        topRight: radius,
                        bottomLeft: radius,
                        bottomRight: radius,
                    })}
                />
                <button
                    ref={buttonRef}
                    type="button"
                    className={`border-radius-settings-button${isOpen ? " is-active" : ""}`}
                    aria-label="Corner radius settings"
                    aria-haspopup="dialog"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setIsOpen((open) => !open)}
                >
                    <SlidersHorizontal size={16} aria-hidden="true" />
                </button>
            </div>

            {isOpen && (
                <div
                    id={panelId}
                    className="border-radius-popover"
                    role="dialog"
                    aria-labelledby={`${panelId}-title`}
                >
                    <div className="border-radius-popover-header">
                        <h3 id={`${panelId}-title`}>Corner Radius Settings</h3>
                        <button
                            type="button"
                            className="border-radius-close-button"
                            aria-label="Close corner radius settings"
                            onClick={() => {
                                setIsOpen(false);
                                buttonRef.current?.focus();
                            }}
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    </div>
                    <div className="border-radius-popover-body">
                        <div className="border-radius-grid">
                            {CORNERS.map(({ key, label, icon }) => (
                                <RadiusInput
                                    key={key}
                                    label={`${label} corner radius`}
                                    icon={icon}
                                    value={current[key]}
                                    onChange={(radius) => updateValue({ [key]: radius })}
                                />
                            ))}
                        </div>
                        <label className="border-radius-scale">
                            <input
                                type="checkbox"
                                checked={current.scaleCorners}
                                onChange={(event) => updateValue({ scaleCorners: event.target.checked })}
                            />
                            <span>Scale Corners</span>
                        </label>
                    </div>
                </div>
            )}
        </div>
    );
}