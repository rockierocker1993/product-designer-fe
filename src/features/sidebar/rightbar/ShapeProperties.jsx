
import CollapsibleSection from "../../../components/CollapsibleSection.jsx";
import InputRange from "../../../components/InputRange.jsx";
import ColorPicker from "../../../components/ColorPicker.jsx";
import { setShapeStroke, setShapeStrokeWidth, setShapeShadow, setShapeRadius } from "../../../store/selectedObjectSlice.js";
import { useDispatch, useSelector } from "react-redux";
import { ShapeColorPicker } from "../../../components/SelectedObjectComponent.jsx";
import BorderRadius from "../../../components/BorderRadius.jsx";


const ShapeProperties = () => {
	const dispatch = useDispatch();
	const { shape, metadata } = useSelector((state) => state.propertiesValue);

	const shadow = shape.shadow;
	const updateShadow = (changes) => dispatch(setShapeShadow({
		data: { ...shadow, ...changes },
		renderObject: true,
	}));


	return (
		<>
			<div className="field-label">
				<span>Color</span>
				<ShapeColorPicker />
			</div>
			{metadata.type === "rect" && <div className="field-label">
				<span>Corner Radius</span>
				<BorderRadius value={shape.radius} onChange={(radius) => {
					dispatch(setShapeRadius({ data: radius, renderObject: true }))
				}} />
			</div>}
			<CollapsibleSection title="Border">
				<div className="field-label">
					<span>Color</span>
					<ColorPicker
						colorHex={shape.stroke}
						ariaLabel="Border color"
						onChange={(colorHex) => { dispatch(setShapeStroke({ data: colorHex, renderObject: true })) }}
					/>
				</div>
				<InputRange
					min={0}
					max={500}
					value={shape.strokeWidth}
					onChange={(e) => dispatch(setShapeStrokeWidth({ data: Number(e.target.value), renderObject: true }))}
					label="Border Weight"
					numberFormat="number"
				/>
			</CollapsibleSection>
			<CollapsibleSection title="Shadow">
				<div className="field-label">
					<span>Color</span>
					<ColorPicker colorHex={shadow.color} ariaLabel="Shadow color" onChange={(color) => updateShadow({ color })} />
				</div>
				<InputRange label="Offset" min={0} max={50} value={shadow.offset} onChange={(e) => updateShadow({ offset: Number(e.target.value) })} />
				<InputRange label="Angle" min={0} max={360} value={shadow.angle} numberFormat="degrees" onChange={(e) => updateShadow({ angle: Number(e.target.value) })} />
				<InputRange label="Blur" min={0} max={50} value={shadow.blur} onChange={(e) => updateShadow({ blur: Number(e.target.value) })} />
			</CollapsibleSection>
		</>
	);
};

export default ShapeProperties;
