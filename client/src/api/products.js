import { apiGet, apiPost, apiPut, apiPatch } from './client';

export const listProducts = (params, options) => apiGet('/api/products', params, options);
export const getProductFilters = (options) => apiGet('/api/products/filters', null, options);
export const getProduct = (id, options) => apiGet(`/api/products/${id}`, null, options);
export const createProduct = (payload, options) => apiPost('/api/products', payload, options);
export const updateProduct = (id, payload, options) => apiPut(`/api/products/${id}`, payload, options);
export const setProductStatus = (id, isActive, options) =>
  apiPatch(`/api/products/${id}/status`, { isActive }, options);
