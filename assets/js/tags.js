// Tags group rules, proofs and pages by subject. Shared with the index builder.
export const TAG = /^[a-z0-9][a-z0-9 +-]{0,38}[a-z0-9]$/;
export function validateTags(list) {
  if (list === undefined) return undefined;
  const tags = [...new Set((Array.isArray(list) ? list : [null]).map((t) => String(t ?? '').trim().toLowerCase()))];
  if (tags.length > 8 || !tags.every((t) => TAG.test(t))) throw new Error('Tags are at most 8 short names in letters, digits, spaces and dashes.');
  return tags.length ? tags : undefined;
}
export const splitTags = (text) => text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
