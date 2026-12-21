import {
    FlipHorizontal,
    FlipVertical,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setObjectAlignment } from "../../../store/objectAlignmentSlice.js";
import { setAngle, setSkewX, setSkewY, setFlipX, setFlipY, setWidth, setHeight, setOpacity } from "../../../store/selectedObjectSlice.js";
import {
    ALIGNMENT
} from "../../../constant";
import InputRange from "../../../components/InputRange.jsx";

const DefaultProperties = () => {

    const dispatch = useDispatch();
    const { transform, appearance } = useSelector((state) => state.propertiesValue);

    const alignActions = [
        { alignment: ALIGNMENT.LEFT, label: "Align Left", glyph: "left", active: true },
        { alignment: ALIGNMENT.CENTER, label: "Align Center", glyph: "center" },
        { alignment: ALIGNMENT.RIGHT, label: "Align Right", glyph: "right" },
        { alignment: ALIGNMENT.TOP, label: "Align Top", glyph: "top" },
        { alignment: ALIGNMENT.MIDDLE, label: "Align Middle", glyph: "middle" },
        { alignment: ALIGNMENT.BOTTOM, label: "Align Bottom", glyph: "bottom" }
    ];

    return (
        <>
            <section className="rightbar-section">
                <h4 className="section-title">Alignment</h4>
                <div className="btn-row-align-strip-6" role="group" aria-label="Object align options">
                    {alignActions.map((item) => {
                        return (
                            <button
                                key={item.alignment}
                                className="align-btn"
                                type="button"
                                aria-label={item.label}
                                title={item.label}
                                onClick={() => dispatch(setObjectAlignment(item.alignment))}
                            >
                                <span className={`rp-object-align-icon ${item.glyph}`} aria-hidden="true">
                                    <span className="rp-object-align-ref" />
                                    <span className="rp-object-align-shape" />
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>
            <section className="rightbar-section">
                <h4 className="section-title">Transform</h4>
                <div className="grid-2">
                    <label className="field-label">
                        <span>Width</span>
                        <input className="input" type="number" min="0" step="1" value={transform.width} aria-label="Width" onChange={(e) => dispatch(setWidth({ data: parseInt(e.target.value), renderObject: true }))} />
                    </label>
                    <label className="field-label">
                        <span>Height</span>
                        <input className="input" type="number" min="0" step="1" value={transform.height} aria-label="Height" onChange={(e) => dispatch(setHeight({ data: parseInt(e.target.value), renderObject: true }))} />
                    </label>
                </div>
                <div className="btn-row" role="group" aria-label="Transform actions">
                    <button className={`chip-btn ${transform.flipX ? "is-active" : ""}`.trim()} type="button" title="Flip X" onClick={() => dispatch(setFlipX({ data: !transform.flipX, renderObject: true }))}>
                        <FlipHorizontal size={13} />
                        <span>Flip X</span>
                    </button>
                    <button className={`chip-btn ${transform.flipY ? "is-active" : ""}`.trim()} type="button" title="Flip Y" onClick={() => dispatch(setFlipY({ data: !transform.flipY, renderObject: true }))}>
                        <FlipVertical size={13} />
                        <span>Flip Y</span>
                    </button>
                </div>
                <InputRange
                    min={0}
                    max={360}
                    value={transform.angle}
                    onChange={(e) => dispatch(setAngle({ data: parseInt(e.target.value), renderObject: true }))}
                    label="Rotate"
                    numberFormat="degrees"
                />
                <InputRange
                    min={-45}
                    max={45}
                    value={transform.skewX}
                    onChange={(e) => dispatch(setSkewX({ data: parseInt(e.target.value), renderObject: true }))}
                    label="Skew X"
                    numberFormat="degrees"
                />
                <InputRange
                    min={-45}
                    max={45}
                    value={transform.skewY}
                    onChange={(e) => dispatch(setSkewY({ data: parseInt(e.target.value), renderObject: true }))}
                    label="Skew Y"
                    numberFormat="degrees"
                />
            </section>
            <section className="rightbar-section">
                <h4 className="section-title">Appearance</h4>
                <InputRange
                    min={0}
                    max={100}
                    value={appearance.opacity}
                    onChange={(e) => dispatch(setOpacity({ data: parseInt(e.target.value), renderObject: true }))}
                    label="Opacity"
                    numberFormat="percentage"
                />
            </section>
        </>
    );
};

export default DefaultProperties;