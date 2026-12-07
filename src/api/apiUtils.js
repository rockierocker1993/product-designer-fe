/**
 * API Utils - Generic utilities for API calls
 */
export { toBaseResponse, toResponse } from './model/baseResponse';
import { showLoading, hideLoading } from '../utils/loading';
export { showLoading, hideLoading };

/**
 * Handle API errors and show popup
 * @param {Response} response - Fetch response object
 */
export const handleApiError = async (response) => {
  let errorMessage = `HTTP error! status: ${response.status}`;

  try {
    const errorData = await response.json();
    if (errorData.message) {
      errorMessage = errorData.message;
    }
  } catch {
    // Keep the generic HTTP message when the response body is not JSON.
  }

  // Show popup alert
  alert(`Error: ${errorMessage}`);

  throw new Error(errorMessage);
};

/**
 * Generic API request wrapper with loading and error handling
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options (method, headers, body, etc.)
 * @param {boolean} showLoadingIndicator - Whether to show loading indicator (default: true)
 * @returns {Promise<any>} API response data
 */
export const apiRequest = async (url, options = {}, showLoadingIndicator = false) => {
  if (showLoadingIndicator) {
    showLoading();
  }

  try {
    const isFormDataPayload = options.body instanceof FormData;
    const defaultHeaders = {
      'Accept': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken') || 'eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJwcm9kdWN0LWRlc2lnbmVyLWJlIiwic3ViIjoiaWtoc2FuZmFkbHkiLCJpYXQiOjE3OTQwMjU2ODQsInNjb3BlIjoiIn0.tTlqkFDoQ9srELHf3_hgomvVaomwivkeeraYMDfStWo'}`,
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
    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  } finally {
    if (showLoadingIndicator) {
      hideLoading();
    }
  }
};

/**
 * Helper for PUT request with request body
 * @param {string} url - API endpoint URL
 * @param {Object|FormData} body - Request payload
 * @param {Object} options - Additional fetch options (headers, mode, credentials, etc.)
 * @param {boolean} showLoadingIndicator - Whether to show loading indicator (default: true)
 * @returns {Promise<any>} API response data
 */
export const putRequest = async (
  url,
  body = {},
  options = {},
  showLoadingIndicator = false,
) => {
  const isFormDataPayload = body instanceof FormData;

  return apiRequest(
    url,
    {
      ...options,
      method: 'PUT',
      body: isFormDataPayload ? body : JSON.stringify(body ?? {}),
    },
    showLoadingIndicator,
  );
};
