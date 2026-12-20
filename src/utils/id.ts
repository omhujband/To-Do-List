/**
 * Generates a collision-resistant unique identifier with an optional entity prefix.
 * Uses `crypto.randomUUID()` when available, falling back to `crypto.getRandomValues()`
 * (RFC 4122 v4) or a timestamp + double-random fallback.
 */
export function generateId(prefix?: string): string {
    let rawId: string;
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        rawId = crypto.randomUUID();
    } else if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        rawId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    } else {
        rawId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}-${Math.random().toString(36).slice(2, 11)}`;
    }

    return prefix ? `${prefix}-${rawId}` : rawId;
}
