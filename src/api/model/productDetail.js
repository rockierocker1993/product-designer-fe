// {
//         "id": 1,
//         "name": "T-Shirt",
//         "productCode": "T001",
//         "urlThumbnail": "/http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
//         "colors": [
//             "#084d42",
//             "#97379c",
//             "#ff0000"
//         ],
//         "category": "T-Shirt",
//         "configs": [
//             {
//                 "designMode": "BOUNDARY",
//                 "width": 500,
//                 "height": 600,
//                 "position": "FRONT",
//                 "mockupUrlThumbnail": "/http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
//                 "mockupUrl": "/http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
//                 "mockupBackgroundColor": "#f5f5f5",
//                 "mockupBackgroundPadding": 100,
//                 "outsideOpacity": 0.05,
//                 "boundary": {
//                     "top": 150,
//                     "left": 170,
//                     "width": 250,
//                     "height": 450
//                 }
//             }
//         ]
//     }

import { toResponse } from "./baseResponse";

export class ProductDetailConfigModel {
    constructor({
        designMode = '',
        width = null,
        height = null,
        position = null,
        mockupUrlThumbnail = null,
        mockupUrl = null,
        mockupBackgroundColor = null,
        mockupBackgroundPadding = null,
        outsideOpacity = null,
        boundary = null,
    } = {}) {
        this.designMode = designMode;
        this.width = width;
        this.height = height;
        this.position = position;
        this.mockupUrlThumbnail = mockupUrlThumbnail;
        this.mockupUrl = mockupUrl;
        this.mockupBackgroundColor = mockupBackgroundColor;
        this.mockupBackgroundPadding = mockupBackgroundPadding;
        this.outsideOpacity = outsideOpacity;
        this.boundary = boundary;
    }

    toJSON() {
        return {
            designMode: this.designMode,
            width: this.width,
            height: this.height,
            position: this.position,
            mockupUrlThumbnail: this.mockupUrlThumbnail,
            mockupUrl: this.mockupUrl,
            mockupBackgroundColor: this.mockupBackgroundColor,
            mockupBackgroundPadding: this.mockupBackgroundPadding,
            outsideOpacity: this.outsideOpacity,
            boundary: this.boundary
        }
    }
    /**
     * @param {ProductDetailConfigRaw} item
     * @returns {ProductDetailConfigModel}
     */
    static from(item = {}) {
        return new ProductDetailConfigModel({
            designMode: item.designMode ?? null,
            width: item.width || '',
            height: item.height || '',
            position: item.position || '',
            mockupUrlThumbnail: item.mockupUrlThumbnail || '',
            mockupUrl: item.mockupUrl || '',
            mockupBackgroundColor: item.mockupBackgroundColor || '',
            mockupBackgroundPadding: item.mockupBackgroundPadding || '',
            outsideOpacity: item.outsideOpacity || '',
            boundary: item.boundary || null,
        });
    }
}

export class ProductDetailModel {
    constructor({
        id = null,
        name = '',
        productCode = '',
        urlThumbnail = '',
        category = '',
        colors = [],
        configs = [],
    } = {}) {
        this.id = id;
        this.name = name;
        this.productCode = productCode;
        this.urlThumbnail = urlThumbnail;
        this.category = category;
        this.colors = colors;
        this.configs = configs;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            productCode: this.productCode,
            urlThumbnail: this.urlThumbnail,
            category: this.category,
            colors: this.colors,
            configs: this.configs.map(config => config.toJSON()),
        };
    }
    /**
     * @param {ProductDetailRaw} item
     * @returns {ProductDetailModel}
     */
    static from(item = {}) {
        return new ProductDetailModel({
            id: item.id ?? null,
            name: item.name || '',
            productCode: item.productCode || '',
            urlThumbnail: item.urlThumbnail || '',
            category: item.category || '',
            colors: item.colors || [],
            configs: toResponse(item.configs, {
                fallbackData: {},
                mapData: ProductDetailConfigModel.from,
            }),
        });
    }
}