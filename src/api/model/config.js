class TextModel {
    constructor({
        textAlign = "center",
        textColor = "#000000",
        transform = null,
        shadow = null,
        fontSize = 16,
        fontFamily = "Arial",
        fontWeight = [],
        fontStyle = [],
        fontWeights = [],
        fontStyles = []
    }) {
        this.textAlign = textAlign;
        this.textColor = textColor;
        this.transform = transform;
        this.shadow = shadow;
        this.fontSize = fontSize;
        this.fontFamily = fontFamily;
        this.fontWeight = fontWeight;
        this.fontStyle = fontStyle;
        this.fontWeights = fontWeights;
        this.fontStyles = fontStyles;
    }

    toJSON() {
        return {
            textAlign: this.textAlign,
            textColor: this.textColor,
            transform: this.transform,
            shadow: this.shadow,
            fontSize: this.fontSize,
            fontFamily: this.fontFamily,
            fontWeight: this.fontWeight,
            fontStyle: this.fontStyle,
            fontWeights: this.fontWeights,
            fontStyles: this.fontStyles
        };
    }

    /**
     * @param {Object} item
     * @returns {TextModel}
     */
    static from(item = {}) {
        return new TextModel(item);
    }
}

export class ConfigModel {
    constructor({
        text = null
    } = {}) {
        this.text = text ? TextModel.from(text) : null;
    }

    toJSON() {
        return {
            text: this.text?.toJSON() || null
        };
    }

    /**
     * @param {Object} item
     * @returns {ConfigModel}
     */
    static from(item = {}) {
        return new ConfigModel({
            text: item.text || null
        });
    }
}
