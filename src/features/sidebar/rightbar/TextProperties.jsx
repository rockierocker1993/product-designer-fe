import {
	Underline,
	Strikethrough,
	Italic,
	AlignCenter,
	AlignLeft,
	AlignRight,
	AlignJustify,
	Bold,
} from "lucide-react";
import CollapsibleSection from "../../../components/CollapsibleSection";
import InputRange from "../../../components/InputRange";
import ColorPicker from "../../../components/ColortPicker";
import { setTextColor, setStroke, setStrokeWidth, setFontSize, setFontWeight, setCharSpacing, setLineHeight, setUnderline, setLinethrough, setTextTransform, setTextShadow, setTextDecorationEffect, setFontStyle, setTextAlign } from "../../../store/PropertiesValue";
import { useDispatch, useSelector } from "react-redux";
import {
	TransformArch, TransformWave, TransformAngle, TransformDistort,
	TransformCircle, TransformCustom, TransformFlag, TransformRise,
	TextShadowExtrude, TextShadowDoubleOutline,
	TextShadowDrop, TextShadowOutline,
	TextDecorationColorCut, TextDecorationFadingColorCut, TextDecorationHorizontalLine, TextDecorationObliqueLine,
} from "../../../assets/images/icon";

const transformActions = [
	{ id: "custom", label: "Custom", icon: <TransformCustom width={36} height={36} /> },
	{ id: "arch", label: "Arc", icon: <TransformArch width={36} height={36} /> },
	{ id: "distort", label: "Distort", icon: <TransformDistort width={36} height={36} /> },
	{ id: "wave", label: "Wave", icon: <TransformWave width={36} height={36} /> },
	{ id: "angle", label: "Angle", icon: <TransformAngle width={36} height={36} /> },
	{ id: "rise", label: "Rise", icon: <TransformRise width={36} height={36} /> },
	{ id: "circle", label: "Circle", icon: <TransformCircle width={36} height={36} /> },
	{ id: "flag", label: "Flag", icon: <TransformFlag width={36} height={36} /> },
];

const textShadow = [
	{ id: "outline", label: "Outline", icon: <TextShadowOutline width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "drop", label: "Shadow", icon: <TextShadowDrop width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "extrude", label: "3D Shadow", icon: <TextShadowExtrude width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "double-outline", label: "Double Outline", icon: <TextShadowDoubleOutline width={36} height={36} fill="var(--editor-text)" /> },
];

const textDecoration = [
	{ id: "color-cut", label: "Color Cut", icon: <TextDecorationColorCut width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "fading-color-cut", label: "Fading Color Cut", icon: <TextDecorationFadingColorCut width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "horizontal-line", label: "Horizontal Line", icon: <TextDecorationHorizontalLine width={36} height={36} fill="var(--editor-text)" /> },
	{ id: "oblique-line", label: "Oblique Line", icon: <TextDecorationObliqueLine width={36} height={36} fill="var(--editor-text)" /> },
];

const TextProperties = ({ showProperties }) => {
	const dispatch = useDispatch();
	const { typography, appearance, metadata } = useSelector((state) => state.propertiesValue);
	const boldWeight = metadata.fontWeightList.find((weight) =>
		[weight.key, weight.value, weight.label].some((value) => ["bold", "700"].includes(String(value).toLowerCase()))
	);
	const normalWeight = metadata.fontWeightList.find((weight) =>
		weight !== boldWeight && [weight.key, weight.value, weight.label].some((value) => ["normal", "regular", "400"].includes(String(value).toLowerCase()))
	) ?? metadata.fontWeightList.find((weight) => weight !== boldWeight);
	const isBold = boldWeight && String(typography.fontWeight) === String(boldWeight.value);

	const handleTransformSelect = (id) => {
		const type = typography.textTransform?.type === id ? "normal" : id;
		dispatch(setTextTransform({ data: { type }, renderObject: true }));
	};
	const shadow = typography.textShadow;
	const updateShadow = (changes) => dispatch(setTextShadow({
		data: { ...shadow, ...changes },
		renderObject: true,
	}));
	const decoration = typography.textDecorationEffect;
	const updateDecoration = (changes) => dispatch(setTextDecorationEffect({
		data: { ...decoration, ...changes },
		renderObject: true,
	}));

	return (
		<>
			<h4 className="section-title mb-1 mt-2">Text Color</h4>
			<ColorPicker
				colorHex={typography.textColor}
				onChange={(colorHex) => dispatch(setTextColor({ data: colorHex, renderObject: true }))}
			/>
			{/* <button className="outline-btn" type="button">
				Browse Color Palettes
			</button> */}
			<CollapsibleSection title="Border">
				<ColorPicker
					colorHex={appearance.stroke}
					onChange={(colorHex) => { console.log("onchange"); dispatch(setStroke({ data: colorHex, renderObject: true })) }}
				/>
				<InputRange
					min={0}
					max={500}
					value={appearance.strokeWidth}
					onChange={(e) => dispatch(setStrokeWidth({ data: Number(e.target.value), renderObject: true }))}
					label="Border Weight"
					numberFormat="number"
				/>
			</CollapsibleSection>

			<CollapsibleSection title="Text Style">
				<label className="field-label">
					<span>Font Family</span>
					<button className="outline-btn" style={{ fontFamily: typography.fontFamily, fontSize: 20, fontWeight: "700" }} type="button" onClick={() => showProperties("font-picker")}>{typography.fontFamily ?? "Font Family"}</button>
				</label>
				<label className="field-label">
					<span>Font Weight</span>
					<select
						className="input"
						value={typography.fontWeight}
						onChange={(e) => dispatch(setFontWeight({ data: e.target.value, renderObject: true }))}
					>
						{metadata.fontWeightList?.map((weight) => (
							<option key={weight.key} value={weight.value}>{weight.label}</option>
						))}
					</select>
				</label>
				<div className="grid-3">
					<label className="field-label">
						<span>Size</span>
						<input
							className="input"
							type="number"
							min="0"
							step="1"
							value={typography.fontSize ?? ""}
							onChange={(e) => dispatch(setFontSize({ data: Number(e.target.value), renderObject: true }))}
							aria-label="Font size" />
					</label>
					<label className="field-label">
						<span>Spacing</span>
						<input
							className="input"
							value={typography.charSpacing ?? 0}
							type="number"
							min="0"
							step="1"
							aria-label="Line spacing"
							onChange={(e) => dispatch(setCharSpacing({ data: Number(e.target.value), renderObject: true }))}
						/>
					</label>
					<label className="field-label">
						<span>Height</span>
						<input
							className="input"
							value={typography.lineHeight ?? 1.16}
							type="number"
							min="0.1"
							max="10.0"
							step="0.1"
							aria-label="Line height"
							onChange={(e) =>
								dispatch(
									setLineHeight({
										data: Number(e.target.value),
										renderObject: true,
									})
								)
							}
						/>
					</label>
				</div>
				<div className="btn-row" role="group" aria-label="Text style actions">
					<button
						className={`icon-btn-border ${typography.textAlign === "left" ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Left"
						onClick={() => dispatch(setTextAlign({ data: typography.textAlign === "left" ? "left" : "left", renderObject: true }))}
					>
						<AlignLeft size={14} />
					</button>
					<button
						className={`icon-btn-border ${typography.textAlign === "center" ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Center"
						onClick={() => dispatch(setTextAlign({ data: typography.textAlign === "center" ? "left" : "center", renderObject: true }))}
					>
						<AlignCenter size={14} />
					</button>
					<button
						className={`icon-btn-border ${typography.textAlign === "right" ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Right"
						onClick={() => dispatch(setTextAlign({ data: typography.textAlign === "right" ? "left" : "right", renderObject: true }))}
					>
						<AlignRight size={14} />
					</button>
					<button
						className={`icon-btn-border ${typography.textAlign === "justify" ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Justify"
						onClick={() => dispatch(setTextAlign({ data: typography.textAlign === "justify" ? "left" : "justify", renderObject: true }))}
					>
						<AlignJustify size={14} />
					</button>
				</div>
				<div className="btn-row" role="group" aria-label="Text style actions">
					{
						boldWeight && (
							<button
								className={`icon-btn-border ${isBold ? "is-active" : ""}`.trim()}
								type="button"
								aria-label="Bold"
								aria-pressed={Boolean(isBold)}
								disabled={isBold && !normalWeight}
								onClick={() => dispatch(setFontWeight({ data: String(isBold ? normalWeight.value : boldWeight.value), renderObject: true }))}
							>
								<Bold size={14} />
							</button>
						)
					}
					{
						metadata.fontStyleList.some((item) => item.key === "italic") && (
							<button
								className={`icon-btn-border ${typography.fontStyle === "italic" ? "is-active" : ""}`.trim()}
								type="button"
								aria-label="Italic"
								onClick={() => dispatch(setFontStyle({ data: typography.fontStyle === "italic" ? "normal" : "italic", renderObject: true }))}
							>
								<Italic size={14} />
							</button>
						)
					}
					<button
						className={`icon-btn-border ${typography.underline ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Underline"
						onClick={() => dispatch(setUnderline({ data: !typography.underline, renderObject: true }))}
					>
						<Underline size={14} />
					</button>
					<button
						className={`icon-btn-border ${typography.linethrough ? "is-active" : ""}`.trim()}
						type="button"
						aria-label="Strike through"
						onClick={() => dispatch(setLinethrough({ data: !typography.linethrough, renderObject: true }))}
					>
						<Strikethrough size={14} />
					</button>
				</div>
			</CollapsibleSection>

			<CollapsibleSection title="Transformation">
				<div className="btn-row" role="group" aria-label="Transformation effects">
					{(() => {
						const buttons = [];
						for (let i = 0; i < 4; i++) {
							const item = transformActions[i];
							buttons.push(
								<button
									onClick={() => handleTransformSelect(item.id)}
									key={item.id}
									className={`chip-btn ${item.id === typography.textTransform?.type ? "is-active" : ""}`.trim()}
									type="button"
									title={item.label}>
									{item.icon}
								</button>
							);
						}
						return buttons;
					})()}
				</div>
				<div className="btn-row" role="group" aria-label="Transformation effects">
					{(() => {
						const buttons = [];
						for (let i = 4; i < transformActions.length; i++) {
							const item = transformActions[i];
							buttons.push(
								<button
									onClick={() => handleTransformSelect(item.id)}
									key={item.id}
									className={`chip-btn ${item.id === typography.textTransform?.type ? "is-active" : ""}`.trim()}
									type="button"
									title={item.label}>
									{item.icon}
								</button>
							);
						}
						return buttons;
					})()}
				</div>
			</CollapsibleSection>

			<CollapsibleSection title="Text Shadow">
				<div className="btn-row" role="group" aria-label="Text shadow effects">
					{textShadow.map((item) => {
						return (
							<button
								key={item.id}
								className={`chip-btn ${shadow.type === item.id ? "is-active" : ""}`.trim()}
								type="button"
								title={item.label}
								aria-label={item.label}
								aria-pressed={shadow.type === item.id}
								onClick={() => updateShadow({ type: shadow.type === item.id ? "none" : item.id })}
							>
								{item.icon}
							</button>
						);
					})}
				</div>
				{shadow.type !== "none" && (
					<>
						<ColorPicker colorHex={shadow.color} ariaLabel="Text shadow color" onChange={(color) => updateShadow({ color })} />
						{["drop", "extrude"].includes(shadow.type) && (
							<>
								<InputRange label="Offset" min={0} max={50} value={shadow.offset} onChange={(e) => updateShadow({ offset: Number(e.target.value) })} />
								<InputRange label="Angle" min={0} max={360} value={shadow.angle} numberFormat="degrees" onChange={(e) => updateShadow({ angle: Number(e.target.value) })} />
							</>
						)}
						{shadow.type === "drop" && (
							<InputRange label="Blur" min={0} max={50} value={shadow.blur} onChange={(e) => updateShadow({ blur: Number(e.target.value) })} />
						)}
						{["outline", "double-outline"].includes(shadow.type) && (
							<InputRange label="Outline width" min={0} max={20} value={shadow.outlineWidth} onChange={(e) => updateShadow({ outlineWidth: Number(e.target.value) })} />
						)}
					</>
				)}
			</CollapsibleSection>

			<CollapsibleSection title="Text Decoration">
				<div className="btn-row" role="group" aria-label="Text decoration effects">
					{textDecoration.map((item) => {
						return (
							<button
								key={item.id}
								className={`chip-btn ${decoration.type === item.id ? "is-active" : ""}`.trim()}
								type="button"
								title={item.label}
								aria-label={item.label}
								aria-pressed={decoration.type === item.id}
								onClick={() => updateDecoration({ type: decoration.type === item.id ? "none" : item.id })}
							>
								{item.icon}
							</button>
						);
					})}
				</div>
				{decoration.type !== "none" && (
					<>
						<ColorPicker colorHex={decoration.color} ariaLabel="Text decoration color" onChange={(color) => updateDecoration({ color })} />
						{decoration.type !== "color-cut" && (
							<InputRange label="Weight" min={0} max={50} value={decoration.weight} onChange={(e) => updateDecoration({ weight: Number(e.target.value) })} />
						)}
						{["color-cut", "fading-color-cut"].includes(decoration.type) ? (
							<InputRange label="Distance" min={0} max={100} value={decoration.position} numberFormat="percentage" onChange={(e) => updateDecoration({ position: Number(e.target.value) })} />
						) : (
							<InputRange label="Distance" min={1} max={50} value={decoration.spacing} onChange={(e) => updateDecoration({ spacing: Number(e.target.value) })} />
						)}
					</>
				)}
			</CollapsibleSection>
		</>
	);
};

export default TextProperties;
