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
import { useDispatch } from "react-redux";
import TextProperties from "./TextProperties";
import { showProperties } from "../../../store/Properties";

const Rightbar = () => {
  const dispatch = useDispatch();
  const { properties } = useSelector((state) => state.properties);

  const handleFontSelect = useCallback((font) => {
    dispatch(setFontStyleList({ data: font.fontStyle, renderObject: false }));
    dispatch(setFontWeightList({ data: font.fontWeight, renderObject: false }));
    dispatch(setFontFamily({ data: font.name, renderObject: true }));
  }, []);

  const handleShowProperties = (property) => dispatch(showProperties(property));

  return (
    <aside className="rightbar-container" aria-label="Editor right sidebar">
      <header className="rightbar-container-header">
        {properties === "font-picker" &&
          <>
            <button
              type="button"
              className="icon-btn"
              onClick={() => handleShowProperties("text")}
              aria-label="Back to text properties"
            >
              <MoveLeft size={24} />
            </button>
            <h4 className="section-title">Font</h4>
          </>
        }
        {properties === "text" &&
          <>
            <h3>Text Properties</h3>
            <p className="section-title">Control your selected text style</p>
          </>
        }
      </header>
      {properties === "font-picker" &&
        <FontPicker onSelect={handleFontSelect} />
      }
      {properties === "text" &&
        <Properties >
          <TextProperties showProperties={handleShowProperties} />
        </Properties>
      }
    </aside>
  );
};

export default Rightbar;
