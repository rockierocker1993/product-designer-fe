export class FontModel {
  constructor({
    id = null,
    name = '',
    url = '',
    fontWeight = [],
    fontStyle = []
  } = {}) {
    this.id = id;
    this.name = name;
    this.url = url;
    this.fontWeight = fontWeight;
    this.fontStyle = fontStyle;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      url: this.url,
      fontWeight: this.fontWeight,
      fontStyle: this.fontStyle
    };
  }

  /**
   * @param {Object} item
   * @returns {FontModel}
   */
  static from(item = {}) {
    return new FontModel({
      id: item.id || null,
      name: item.name || '',
      url: item.url || '',
      fontWeight: item.fontWeight || [],
      fontStyle: item.fontStyle || []
    });
  }
}
