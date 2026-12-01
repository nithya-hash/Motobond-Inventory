import { apiGet } from './client';

export const listPurchases = (params, options) => apiGet('/api/purchases', params, options);
