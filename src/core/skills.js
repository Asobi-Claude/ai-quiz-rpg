import { RECENT_MAX } from "../contracts.js";

/** @returns {number} 0..1, no record is 0 */
export function skillRate(save, key) {
  const r = (save.recent[key] ?? []).slice(-RECENT_MAX);
  return r.length ? r.filter(Boolean).length / r.length : 0;
}
/** @returns {number} 1..10 */
export function skillLevel(rate) {
  return 1 + Math.round(Math.min(1, Math.max(0, rate || 0)) * 9);
}
