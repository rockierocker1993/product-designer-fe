
import { API_CONFIG } from '../config';
import { apiRequest, toResponse } from './apiUtils';
import {
    ClipartDtoModel,
} from './model/cliparts';
import { ImageModel } from './model/image';
import { ProductModel } from './model/product';
import { ShapeModel } from './model/shape';
import { TextModel } from './model/text';
import { TemplateModel } from './model/template';
import { ProductDetailModel } from './model/productDetail';

const API_BASE_URL = API_CONFIG.BASE_URL;
const buildUrl = (path) => `${API_BASE_URL}/design/data-tools/${path}`;

const createDesignSearch = (resource, mapData) => async (page, size, query, category) => {
    const encodedQuery = encodeURIComponent(query);
    const response = await apiRequest(
        buildUrl(`${resource}?page=${page}&size=${size}&filter=${encodedQuery}&category=${category}`),
    );

    return toResponse(response, { fallbackData: [], mapData });
};

export const searchCliparts = createDesignSearch('clipart', ClipartDtoModel.from);
export const searchShape = createDesignSearch('shape', ShapeModel.from);
export const searchProduct = createDesignSearch('product', ProductModel.from);
export const searchText = createDesignSearch('text', TextModel.from);
export const searchTemplate = createDesignSearch('template', TemplateModel.from);
export const searchImages = createDesignSearch('image', ImageModel.from);

export const uploadImage = async (payload) => {
    const response = await apiRequest(
        buildUrl(`image/upload`),
        {
            method: 'POST',
            body: payload,
        }
    );
    
    return toResponse(response, {
        fallbackData: null,
        mapData: ImageModel.from,
    });
};

export const getProductDetail = async (productCode) => {
    const response = await apiRequest(
        buildUrl(`product/detail/${productCode}`),
    );
    
    return toResponse(response, {
        fallbackData: [],
        mapData: ProductDetailModel.from,
    });
};