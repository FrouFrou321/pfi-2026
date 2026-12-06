const entries = new Map();
const MAX_ENTRIES = 256;

const MemoryCache = {
    get: (key) => {
        const entry = entries.get(key);
        if (!entry) return { hit: false };

        if (entry.expiresAt <= Date.now()) {
            entries.delete(key);
            return { hit: false };
        }

        return { hit: true, value: entry.value };
    },

    set: (key, value, ttlMs = 30_000) => {
        if (!entries.has(key) && entries.size >= MAX_ENTRIES) {
            const oldestKey = entries.keys().next().value;
            entries.delete(oldestKey);
        }

        entries.set(key, {
            value,
            expiresAt: Date.now() + ttlMs
        });
    },

    delete: (key) => entries.delete(key),

    deleteByPrefix: (prefix) => {
        for (const key of entries.keys()) {
            if (key.startsWith(prefix)) entries.delete(key);
        }
    },

    clear: () => entries.clear()
};

export default MemoryCache;
