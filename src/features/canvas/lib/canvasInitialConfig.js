import { DESIGN_TYPE } from "../../../constant";
import { getCache } from "../../../utils/cache";
import { fontManager } from "../../../utils/FontManager";

export function getInitialConfigProperties(designType) {
    const config = getCache(`INITIAL_CONFIG`);
    if (designType === DESIGN_TYPE.TEXT) {
        const configText = config.toJSON().text;
        const fontFamily = configText.fontFamily ?? "Arial";
        const fontUrl = configText.fontUrl;
        if (fontUrl && !fontManager.isLoaded(fontFamily)) {
            fontManager.loadFont(fontFamily, fontUrl);
        }
        return {
            fontFamily: configText.fontFamily ?? "Arial",
            fontSize: configText.fontSize ?? 40,
            fontWeight: configText.fontWeight ?? "normal",
            fontStyle: configText.fontStyle ?? "normal",
            fill: configText.textColor ?? "#000000",
            textAlign: configText.textAlign ?? "center",
            fontStyleList: configText.fontStyles,
            fontWeightList: configText.fontWeights,
        }
    }

    return {};
}