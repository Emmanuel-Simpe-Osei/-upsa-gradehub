// Generates a unique-ish id that works on older mobile browsers too.
export function makeId() {
  // If supported, use crypto.randomUUID
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  // Fallback: timestamp + random
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
