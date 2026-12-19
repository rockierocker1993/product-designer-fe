import { useDispatch } from "react-redux";
import { useProductProperties } from "../../sidebar/hooks/rightbar/useProductProperties.js";

import { setProductColor } from "../../../store/productPropertiesSlice.js";

export const ProductProperties = () => {
  const dispatch = useDispatch();
  const { selectedColor, setSelectedColor, colorGroupName, productProperties } = useProductProperties();

  return (
    <div className="section-body">
      <h4 className="section-title mb-1 mt-2">{productProperties.productName}</h4>
      <fieldset className="product-colors">
        <legend>Colors</legend>
        <div className="product-colors__list">
          {productProperties.colorList.map((color) => (
            <label className="product-colors__option" key={color} title={color}>
              <input
                className="visually-hidden"
                type="radio"
                name={colorGroupName}
                value={color}
                checked={selectedColor === color}
                onChange={() => {
                  setSelectedColor(color);
                  dispatch(setProductColor(color));
                }}
              />
              <span className="product-colors__swatch" style={{ backgroundColor: color }} />
              <span className="visually-hidden">{color}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
};