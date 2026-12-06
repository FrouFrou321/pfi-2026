export const DB_CONFIG = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT), // Convert "3307" to 3307
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

export const JWT_CONFIG = {
    secret: process.env.JWT_SECRET,
    lifespan: Number(process.env.JWT_LIFESPAN) || 900
};

export const API_CONFIG = {
    baseUrl: (process.env.API_BASE_URL ?? 'https://api.pfi.com').replace(/\/+$/, '')
};

export const CDN_CONFIG = {
    baseUrl: (process.env.CDN_BASE_URL ?? 'https://cdn.pfi.com').replace(/\/+$/, '')
};