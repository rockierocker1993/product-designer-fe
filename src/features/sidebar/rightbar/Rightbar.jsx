import { useEffect, useState } from "react";
import "../../../assets/css/rightbar.css"
import { PropertiesAnimationSkeleton } from "../../../components/SkeletonAnimation";
import { MoveLeft } from "lucide-react";
import Properties from "./Properties";
import FontPicker from "./FontPicker";
import { setFontFamily, setFontStyleList, setFontWeightList } from "../../../store/PropertiesValue";
import { useDispatch } from "react-redux";

const Rightbar = () => {
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState("Text Properties");
    const [subtitle, setSubtitle] = useState("Control your selected text style");
    const [rightbarContent, setRightbarContent] = useState(null);

    const showFontPicker = async () => {
        setLoading(true);
        setTitle(
            <button className='icon-btn' onClick={showProperties}>
                <MoveLeft size={24} />
            </button>
        );
        setLoading(false);
        setSubtitle(<h4 className="section-title">Font</h4>);
        setRightbarContent(<FontPicker onSelect={handleFontSelect} />);
    }

    const handleFontSelect = (font) => {
        console.log(font);
        dispatch(setFontStyleList({ data: font.fontStyle, renderObject: false }));
        dispatch(setFontWeightList({ data: font.fontWeight, renderObject: false }));
        dispatch(setFontFamily({ data: font.name, renderObject: true }));
    };
    const showProperties = () => {
        setTitle(<h3>Text Properties</h3>);
        setSubtitle(<p className="section-title">Control your selected text style</p>);
        setRightbarContent(<Properties showFontPicker={showFontPicker} />);
        setLoading(false);
    };
    useEffect(() => {
        setRightbarContent(<Properties showFontPicker={showFontPicker} />);
        setTitle(<h3>Text Properties</h3>);
        setSubtitle("Control your selected text style");
        setLoading(false);
    }, []);

    return (
        <aside className="rightbar-container" aria-label="Editor right sidebar">
            {loading && (
                <PropertiesAnimationSkeleton />
            )}
            <header className="rightbar-container-header">
                {title ? title : null}
                {subtitle ? subtitle : null}
            </header>
            {!loading && rightbarContent}
        </aside>
    );
};

export default Rightbar;