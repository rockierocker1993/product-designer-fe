import { searchFonts } from "../../../../api/propertiesApi"
import { fontManager } from "../../../../utils/FontManager";

export const fetchFonts = async (page = 1, size = 10, query = "", category = "") => {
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

