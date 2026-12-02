import { useCallback, useState } from "react";
import "../../../assets/css/rightbar.css";
import { MoveLeft } from "lucide-react";
import Properties from "./Properties";
import FontPicker from "./FontPicker";
import {
  setFontFamily,
  setFontStyleList,
  setFontWeightList,
} from "../../../store/PropertiesValue";
import { useDispatch } from "react-redux";

const Rightbar = () => {
  const dispatch = useDispatch();
  const [isFontPickerOpen, setIsFontPickerOpen] = useState(false);

  const showFontPicker = useCallback(() => {
    setIsFontPickerOpen(true);
  }, []);

  const showProperties = useCallback(() => {
    setIsFontPickerOpen(false);
  }, []);

  const handleFontSelect = useCallback((font) => {
    dispatch(setFontStyleList({ data: font.fontStyle, renderObject: false }));
    dispatch(setFontWeightList({ data: font.fontWeight, renderObject: false }));
    dispatch(setFontFamily({ data: font.name, renderObject: true }));
  }, [dispatch]);

  return (
    <aside className="rightbar-container" aria-label="Editor right sidebar">
      <header className="rightbar-container-header">
        {isFontPickerOpen ? (
          <button
            type="button"
            className="icon-btn"
            onClick={showProperties}
            aria-label="Back to text properties"
          >
            <MoveLeft size={24} />
          </button>
        ) : (
          <h3>Text Properties</h3>
        )}
        {isFontPickerOpen ? (
          <h4 className="section-title">Font</h4>
        ) : (
          <p className="section-title">Control your selected text style</p>
        )}
      </header>
      {isFontPickerOpen ? (
        <FontPicker onSelect={handleFontSelect} />
      ) : (
        <Properties showFontPicker={showFontPicker} />
      )}
    </aside>
  );
};

export default Rightbar;
