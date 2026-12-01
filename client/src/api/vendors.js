import { apiGet, apiPost, apiPut, apiPatch } from './client';

export const listVendors = (params, options) => apiGet('/api/vendors', params, options);
export const getVendor = (id, options) => apiGet(`/api/vendors/${id}`, null, options);
export const createVendor = (payload, options) => apiPost('/api/vendors', payload, options);
export const updateVendor = (id, payload, options) => apiPut(`/api/vendors/${id}`, payload, options);
export const setVendorStatus = (id, isActive, options) =>
  apiPatch(`/api/vendors/${id}/status`, { isActive }, options);
export const getVendorPurchases = (id, params, options) =>
  apiGet(`/api/vendors/${id}/purchases`, params, options);
export const getVendorProducts = (id, options) =>
  apiGet(`/api/vendors/${id}/products`, null, options);
