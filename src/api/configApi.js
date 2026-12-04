
import { API_CONFIG } from '../config';
import { apiRequest, toResponse } from './apiUtils';
import { ConfigModel } from './model/config';
import { putCache, getCache } from '../utils/cache';

const API_BASE_URL = API_CONFIG.BASE_URL;
const buildUrl = (path) => `${API_BASE_URL}/design/config/${path}`;


/**
 * Get initial configuration
 * @returns {Promise<import('./model/baseResponse').BaseResponse<ConfigModel>>} Base response containing the initial configuration
 */
const TTL =  8 * 60 * 6 * 1000; // 8 jam
export const getInitialConfig = async () => {
    const cacheKey = `INITIAL_CONFIG`;
    const cached = getCache(cacheKey, TTL);
    if (cached) {
        return cached;
    }
    const response = await apiRequest(
        buildUrl(`initial`),
    );
    
    const result = toResponse(response, {
        fallbackData: {},
        mapData: ConfigModel.from,
    });
    putCache(cacheKey, result);
    return result;
};