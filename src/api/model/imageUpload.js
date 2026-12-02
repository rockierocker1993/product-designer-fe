export class ImageUploadModel {
  constructor({
    id = null,
    name = '',
    url = '',
    urlThumbnail = '',
    format = '',
    width = null,
    height = null,
    category = '',
  } = {}) {
    this.id = id;
    this.name = name;
    this.url = url;
    this.urlThumbnail = urlThumbnail;
    this.format = format;
    this.width = width;
    this.height = height;
    this.category = category;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      url: this.url,
      urlThumbnail: this.urlThumbnail,
      format: this.format,
      width: this.width,
      height: this.height,
      category: this.category,
    };
  }

  /**
   * @param {ImageUploadModelRaw} item
   * @returns {ImageUploadModel}
   */
  static from(item = {}) {
    return new ImageUploadModel({
      id: item.id ?? null,
      name: item.name || '',
      url: item.url || '',
      urlThumbnail: item.urlThumbnail || '',
      format: item.format || '',
      width: item.width || null,
      height: item.height || null,
      category: item.category || '',
    });
  }
}
