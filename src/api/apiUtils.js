/**
 * API Utils - Generic utilities for API calls
 */
export { toBaseResponse, toResponse } from './model/baseResponse';
import { showLoading, hideLoading } from '../utils/loading';
export { showLoading, hideLoading };
import { showMessage } from '../utils/showMessage';

/**
 * Handle API errors and show popup
 * @param {Response} response - Fetch response object
 */
export const handleApiError = async (response) => {
  let errorMessage = `HTTP error! status: ${response.status}`;

  try {
    const errorData = await response.json();
    if (errorData.messageEn) {
      errorMessage = errorData.messageEn;
    }
  } catch {
    // Keep the generic HTTP message when the response body is not JSON.
  }
  throw new Error(errorMessage);
};

/**
 * Generic API request wrapper with loading and error handling
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options (method, headers, body, etc.)
 * @param {boolean} showLoadingIndicator - Whether to show loading indicator (default: true)
 * @param {boolean} isShowMessage - Whether to show success/error messages (default: false)
 * @returns {Promise<any>} API response data
 */
export const apiRequest = async (url, options = {}, showLoadingIndicator = false, isShowMessage = false) => {
  if (showLoadingIndicator) {
    showLoading();
  }

  try {
    const isFormDataPayload = options.body instanceof FormData;
    const defaultHeaders = {
      'Accept': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken') || 'eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJkZXNpZ25Qcm9kdWN0LWRlc2lnbmVyLWJlIiwic3ViIjoiaWtoc2FuZmFkbHkiLCJpYXQiOjE3OTcxMzMwMjgsInNjb3BlIjoiU0FWRV9ERVNJR05fVEVYVCBDUkVBVEVfRFJBRlRfREVTSUdOX1RFWFQifQ.EgbQodASedQV2YnKhMsCRJBaF82m03fNkKuAWdJtRr8'}`,
      ...(isFormDataPayload ? {} : { 'Content-Type': 'application/json' }),
    };

    const defaultOptions = {
      method: 'GET',
      headers: defaultHeaders,
      mode: 'cors',
      credentials: 'omit',
    };

    const mergedOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultHeaders,
        ...(options.headers || {}),
      },
    };

    // Browser must define multipart boundary for FormData.
    if (isFormDataPayload && mergedOptions.headers['Content-Type']) {
      delete mergedOptions.headers['Content-Type'];
    }

    const response = await fetch(url, mergedOptions);
    if (!response.ok) {
      await handleApiError(response);
    }

    const data = await response.json();
    if (isShowMessage) {
      showMessage.info(data.messageEn || 'Request successful');
    }
    return data;
  } catch (error) {
    if (isShowMessage) {
      showMessage.error(error.message);
    }
    throw error;
  } finally {
    if (showLoadingIndicator) {
      hideLoading();
    }
  }
};
