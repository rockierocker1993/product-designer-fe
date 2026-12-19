import { useCallback } from "react";
import { useSelector } from "react-redux";
import "../../../styles/rightbar.css";
import { MoveLeft } from "lucide-react";
import Properties from "./Properties";
import FontPicker from "./FontPicker";
import {
  setFontFamily,
  setFontStyleList,
  setFontWeightList,
} from "../../../store/selectedObjectSlice.js";
import { useDispatch } from "react-redux";
import TextProperties from "./TextProperties";
import { setActivePropertiesPanel } from "../../../store/propertiesPanelSlice.js";
import { ProductProperties } from "./ProductProperties";
import { ImageProperties } from "./ImageProperties";
import ShapeProperties from "./ShapeProperties";

const Rightbar = () => {
  const dispatch = useDispatch();
  const { properties } = useSelector((state) => state.properties);

  const handleFontSelect = useCallback((font) => {
    dispatch(setFontStyleList({ data: font.fontStyle, renderObject: false }));
    dispatch(setFontWeightList({ data: font.fontWeight, renderObject: false }));
    dispatch(setFontFamily({ data: font.name, renderObject: true }));
  }, [dispatch]);

  const handleShowProperties = (property) => dispatch(setActivePropertiesPanel(property));

  const fontPickerProperties = (
    <>
      <header className="rightbar-container-header">
        <div className="rightbar-back-button">
          <button
            type="button"
            className="icon-btn"
            onClick={() => handleShowProperties("text")}
            aria-label="Back to text properties"
          >
            <MoveLeft size={24} />
          </button>
          <h4 className="rightbar-back-button-title">Font</h4>
        </div>
      </header>
      <FontPicker onSelect={handleFontSelect} />
    </>
  );

  const mainProperties = (
    <>
      <header className="rightbar-container-header">
        <ProductProperties />
      </header>
      { properties && (
        <Properties>
          {properties === "text" &&
            <TextProperties showProperties={handleShowProperties} />
          }
          {properties === "image" &&
            <ImageProperties />
          }
          {properties === "shape" &&
            <ShapeProperties />
          }
        </Properties>
      )}
    </>
  );

  return (
    <aside className="rightbar-container" aria-label="Editor right sidebar">
      {properties === "font-picker" ? fontPickerProperties : mainProperties}
    </aside>
  );
};

export default Rightbar;
