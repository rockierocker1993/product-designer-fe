
import CollapsibleSection from "../../../components/CollapsibleSection.jsx";
import InputRange from "../../../components/InputRange.jsx";
import ColorPicker from "../../../components/ColorPicker.jsx";
import { setShapeFill, setShapeStroke, setShapeStrokeWidth, setShapeShadow } from "../../../store/selectedObjectSlice.js";
import { useDispatch, useSelector } from "react-redux";
import { ShapeColorPicker } from "../../../components/SelectedObjectComponent.jsx";
import BorderRadius from "../../../components/BorderRadius.jsx";


const ShapeProperties = () => {
	const dispatch = useDispatch();
	const { shape } = useSelector((state) => state.propertiesValue);

	const shadow = shape.shadow;
	const updateShadow = (changes) => dispatch(setShapeShadow({
		data: { ...shadow, ...changes },
		renderObject: true,
	}));


	return (
		<>
			<div>
				<label className="field-label">
					<span>Color</span>
					<ShapeColorPicker />
				</label>
			</div>
			<div>
				<label className="field-label">
					<span>Corner Radius</span>
					<BorderRadius />
				</label>
			</div>
			<CollapsibleSection title="Border">
				<ColorPicker
					colorHex={shape.stroke}
					onChange={(colorHex) => { dispatch(setShapeStroke({ data: colorHex, renderObject: true })) }}
				/>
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
				<ColorPicker colorHex={shadow.color} ariaLabel="Shadow color" onChange={(color) => updateShadow({ color })} />
				<InputRange label="Offset" min={0} max={50} value={shadow.offset} onChange={(e) => updateShadow({ offset: Number(e.target.value) })} />
				<InputRange label="Angle" min={0} max={360} value={shadow.angle} numberFormat="degrees" onChange={(e) => updateShadow({ angle: Number(e.target.value) })} />
				<InputRange label="Blur" min={0} max={50} value={shadow.blur} onChange={(e) => updateShadow({ blur: Number(e.target.value) })} />
			</CollapsibleSection>
		</>
	);
};

export default ShapeProperties;
