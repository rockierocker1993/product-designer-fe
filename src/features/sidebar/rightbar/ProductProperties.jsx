import { useId, useState } from "react";

const PREVIEW_COLORS = [
  { name: "White", value: "#FFFFFF" },
  { name: "Black", value: "#252A28" },
  { name: "Gray", value: "#A7ADA9" },
  { name: "Navy", value: "#263B59" },
  { name: "Blue", value: "#527CA4" },
  { name: "Green", value: "#527A65" },
  { name: "Red", value: "#B5524D" },
  { name: "Terracotta", value: "#C66B48" },
  { name: "Gold", value: "#C7A66A" },
  { name: "Ivory", value: "#F5F1E8" },
];

export const ProductProperties = () => {
  const [selectedColor, setSelectedColor] = useState(null);
  const colorGroupName = useId();

  return (
    <div className="section-body">
      <h4 className="section-title mb-1 mt-2">T-Shirt Polo</h4>
      <fieldset className="product-colors">
        <legend>Colors</legend>
        <div className="product-colors__list">
          {PREVIEW_COLORS.map((color) => (
            <label className="product-colors__option" key={color.value} title={color.name}>
              <input
                className="visually-hidden"
                type="radio"
                name={colorGroupName}
                value={color.value}
                checked={selectedColor === color.value}
                onChange={() => setSelectedColor(color.value)}
              />
              <span className="product-colors__swatch" style={{ backgroundColor: color.value }} />
              <span className="visually-hidden">{color.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
};