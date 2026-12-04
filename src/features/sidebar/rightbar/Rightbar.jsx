import { useCallback } from "react";
import { useSelector } from "react-redux";
import "../../../assets/css/rightbar.css";
import { MoveLeft } from "lucide-react";
import Properties from "./Properties";
import FontPicker from "./FontPicker";
import {
  setFontFamily,
  setFontStyleList,
  setFontWeightList,
} from "../../../store/PropertiesValue";
import { setFontFickerIsOpen } from "../../../store/Properties";
import { useDispatch } from "react-redux";
import TextProperties from "./TextProperties";

const Rightbar = () => {
  const dispatch = useDispatch();
  const { properties, fontFickerIsOpen } = useSelector((state) => state.properties);

  const handleFontPicker = (isOpen) => dispatch(setFontFickerIsOpen(isOpen));

  const handleFontSelect = useCallback((font) => {
    dispatch(setFontStyleList({ data: font.fontStyle, renderObject: false }));
    dispatch(setFontWeightList({ data: font.fontWeight, renderObject: false }));
    dispatch(setFontFamily({ data: font.name, renderObject: true }));
  }, []);

  return (
    <aside className="rightbar-container" aria-label="Editor right sidebar">
      <header className="rightbar-container-header">
        {fontFickerIsOpen && properties === "text" && (
          <>
            <button
              type="button"
              className="icon-btn"
              onClick={() => handleFontPicker(false)}
              aria-label="Back to text properties"
            >
              <MoveLeft size={24} />
            </button>
            <h4 className="section-title">Font</h4>
          </>
        )}
        {!fontFickerIsOpen && (
          <>
            <h3>Text Properties</h3>
            <p className="section-title">Control your selected text style</p>
          </>
        )}
      </header>
      {fontFickerIsOpen && properties === "text" && <FontPicker onSelect={handleFontSelect} />}
      {(!fontFickerIsOpen || (fontFickerIsOpen && !properties)) && (
        <Properties >
          {properties === "text" && (
            <TextProperties setFontFickerIsOpen={handleFontPicker} />
          )}
        </Properties>
      )}
    </aside>
  );
};

export default Rightbar;
