/**
 * Maps ApiError.errors ([{ field, message }]) to a flat { [field]: message } object
 * suitable for form field error props.
 */
export function mapApiErrors(err) {
  if (!err || !Array.isArray(err.errors)) return {};
  const fieldErrors = {};
  for (const item of err.errors) {
    if (item?.field && !fieldErrors[item.field]) {
      fieldErrors[item.field] = item.message || 'Invalid value';
    }
  }
  return fieldErrors;
}
