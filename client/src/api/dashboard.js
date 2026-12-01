import { apiGet } from './client';

export const getDashboard = (options) => apiGet('/api/dashboard', null, options);
