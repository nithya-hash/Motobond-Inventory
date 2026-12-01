import { apiGet, apiPatch, apiPost } from './client';

export const createEnquiry = (payload, options) =>
  apiPost('/api/enquiries', payload, options);

export const listEnquiries = (params, options) =>
  apiGet('/api/enquiries', params, options);

export const updateEnquiryStatus = (id, status, options) =>
  apiPatch(`/api/enquiries/${id}/status`, { status }, options);
