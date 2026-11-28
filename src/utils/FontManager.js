export class FontManager {
    constructor() {
        this.loadedFonts = new Map();
    }
    async load({
        name,
        url
    }) {
        try {
            const key = `${name}`;
            if (this.loadedFonts.has(key)) {
                return this.loadedFonts.get(key);
            }
            const fontFace = new FontFace(
                name,
                `url("${url}")`
            );
            const loadedFont = await fontFace.load();
            document.fonts.add(loadedFont);
            this.loadedFonts.set(key, loadedFont);
            return loadedFont;
        } catch (error) {
            console.error(`Failed to load font ${name}, error:`, error);
        }
    }
    isLoaded(name) {
        return this.loadedFonts.has(`${name}`);
    }
}

export const fontManager = new FontManager();