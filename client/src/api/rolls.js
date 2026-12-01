import { apiGet, apiPost } from './client';

export const listRolls = (params, options) => apiGet('/api/rolls', params, options);
export const getRoll = (rollId, options) => apiGet(`/api/rolls/${rollId}`, null, options);
export const cutRoll = (rollId, payload, options) =>
  apiPost(`/api/rolls/${rollId}/cut`, payload, options);
export const adjustRoll = (rollId, payload, options) =>
  apiPost(`/api/rolls/${rollId}/adjust`, payload, options);
export const markDamaged = (rollId, payload, options) =>
  apiPost(`/api/rolls/${rollId}/damage`, payload, options);
