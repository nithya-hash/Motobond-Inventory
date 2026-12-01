import { apiGet } from './client';

export const listTransactions = (params, options) => apiGet('/api/transactions', params, options);
