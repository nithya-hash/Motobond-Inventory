import { apiPost } from './client';

export const receiveStock = (payload, options) => apiPost('/api/stock/receive', payload, options);
