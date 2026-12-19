import { searchFonts } from "../../../../api/propertiesApi.js"
import { setActivePropertiesPanel } from "../../../../store/propertiesPanelSlice.js";
import { fontManager } from "../../../../utils/FontManager.js";

export const fetchFonts = async (page = 1, size = 10, query = "") => {
    const response = await searchFonts(page, size, query);
    const loadPromises = [];

    response?.forEach(font => {
        if (!font?.url || !font?.name) return;
        if (!fontManager.isLoaded(font.name)) {
            loadPromises.push(
                fontManager.load({
                    name: font.name,
                    url: font.url
                })
            );
        }
    });
    await Promise.all(loadPromises);
    return response;

};

export const handleShowProperties = (properties, dispatch) => {
    dispatch(setActivePropertiesPanel(properties));
};