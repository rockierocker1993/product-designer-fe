
import { API_CONFIG } from '../config';
import { apiRequest, toResponse } from './apiUtils';

const API_BASE_URL = API_CONFIG.BASE_URL;
const buildUrl = (path) => `${API_BASE_URL}/${path}`;

export const saveText = async (textData) => {
    const response = await apiRequest(
        buildUrl(`design-text`),
        {
            method: 'POST',
            body: JSON.stringify(textData),
        },
        true,
        true
    );
    const result = toResponse(response, {
        fallbackData: null,
    });
    console.log("Save text result:", result);
    return result;
};
