"use strict";

/**
 * True for null/undefined/blank string/empty array/empty object.
 * Non-empty primitives (including 0/false) are NOT empty.
 */
function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

/**
 * Recursively omit keys whose value is null/undefined/blank string/
 * empty array/empty object. Non-empty values are preserved (arrays/objects
 * are rebuilt with empty keys/items stripped, key order and values intact).
 * Returns a new value; the input is not mutated.
 */
function omitEmpty(value) {
  if (Array.isArray(value)) {
    const out = [];
    for (const item of value) {
      if (isEmpty(item)) continue;
      if (item !== null && typeof item === "object") {
        const cleaned = omitEmpty(item);
        if (isEmpty(cleaned)) continue;
        out.push(cleaned);
      } else {
        out.push(item);
      }
    }
    return out;
  }
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (isEmpty(v)) continue;
      if (v !== null && typeof v === "object") {
        const cleaned = omitEmpty(v);
        if (isEmpty(cleaned)) continue;
        out[k] = cleaned;
      } else {
        out[k] = v;
      }
    }
    return out;
  }
  return value;
}

module.exports = { isEmpty, omitEmpty };