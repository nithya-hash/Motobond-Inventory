import { apiGet, apiPost, apiPut, apiPatch } from './client';

export const listProducts = (params, options) => apiGet('/api/products', params, options);
export async function listAllProducts(params = {}, options = {}) {
  const first = await listProducts({ ...params, page: 1, limit: 100 }, options);
  const all = Array.isArray(first.data) ? [...first.data] : [];
  const totalPages = first.meta?.pages || 1;
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        listProducts({ ...params, page: i + 2, limit: 100 }, options)
      )
    );
    for (const res of rest) {
      if (Array.isArray(res.data)) all.push(...res.data);
    }
  }
  return { data: all, meta: first.meta };
}
export const getProductFilters = (options) => apiGet('/api/products/filters', null, options);
export const getProduct = (id, options) => apiGet(`/api/products/${id}`, null, options);
export const createProduct = (payload, options) => apiPost('/api/products', payload, options);
export const updateProduct = (id, payload, options) => apiPut(`/api/products/${id}`, payload, options);
export const setProductStatus = (id, isActive, options) =>
  apiPatch(`/api/products/${id}/status`, { isActive }, options);
