import { useState } from "react";

export default function InputRange({ 
    min = 0,
    max = 100,
    value = 100,
    step = 1,
    onChange = () => {},
    label = "Range",
    ariaLabel = label,
    numberFormat = "number"
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState("");
    const suffix = numberFormat === "percentage" ? "%" : numberFormat === "degrees" ? "°" : "";

    const handleBlur = (event) => {
        setEditing(false);
        if (draft.trim() === "") return;

        const number = Number(draft);
        if (!Number.isFinite(number)) return;
        if (number === Number(value)) return;
        const numericMin = Number(min);
        const numericMax = Number(max);
        const numericStep = Number(step);
        let nextValue = Math.min(numericMax, Math.max(numericMin, number));
        if (step !== "any" && Number.isFinite(numericStep) && numericStep > 0) {
            const steps = Math.min(
                Math.round((nextValue - numericMin) / numericStep),
                Math.floor(Number(((numericMax - numericMin) / numericStep).toPrecision(12))),
            );
            nextValue = Number((numericMin + steps * numericStep).toPrecision(12));
        }
        if (nextValue !== Number(value)) {
            event.target.value = String(nextValue);
            onChange(event);
        }
    };

    return (
        <div>
            <div className="input-range-header">
                <span>{label}</span>
                <span className="input-range-value">
                    <input
                        type="number"
                        inputMode="decimal"
                        min={min}
                        max={max}
                        step={step}
                        value={editing ? draft : value}
                        aria-label={`${ariaLabel} value`}
                        onFocus={(event) => {
                            setDraft(String(value));
                            setEditing(true);
                            event.target.select();
                        }}
                        onChange={(event) => setDraft(event.target.value)}
                        onBlur={handleBlur}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                event.currentTarget.blur();
                            }
                        }}
                    />
                    {!editing && suffix && <span aria-hidden="true">{suffix}</span>}
                </span>
            </div>
            <input className="input-range" type="range" min={min} max={max} value={value} step={step} onChange={onChange} aria-label={ariaLabel} />
        </div>
    );
}