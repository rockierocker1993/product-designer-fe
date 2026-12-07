import { useDispatch } from "react-redux";
import { useProductProperties } from "./controll/productPropertiesControll";

import {setColor} from "../../../store/ProductProperties"


export const ProductProperties = () => {
  const dispatch = useDispatch();
  const { selectedColor, setSelectedColor, colorGroupName, PREVIEW_COLORS } = useProductProperties();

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
                onChange={() => {
                  setSelectedColor(color.value);
                  dispatch(setColor(color.value));
                }}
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