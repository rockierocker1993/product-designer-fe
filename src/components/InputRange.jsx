export default function InputRange({ 
    min = 0,
    max = 100,
    value = 100,
    step = 1,
    onChange = () => {},
    label = "Range",
    numberFormat = "number"
}) {
    let formattedValue = value;
    if (numberFormat === "percentage") formattedValue = `${value}%`;
    if (numberFormat === "degrees") formattedValue = `${value}°`;

    return (
        <div>
            <div className="input-range-header">
                <span>{label}</span>
                <strong>{formattedValue}</strong>
            </div>
            <input className="input-range" type="range" min={min} max={max} value={value} step={step} onChange={onChange} aria-label={label} />
        </div>
    );
}