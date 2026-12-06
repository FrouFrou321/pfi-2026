import PROBLEMS from '#configurations/problems.js';
import ResponseManager from '#utils/response-magager.js';

const defaultOrigins = 'http://js.pfi.com,https://js.pfi.com,http://localhost,http://127.0.0.1';
const allowedOrigins = new Set(
    (process.env.API_CORS_ALLOWED_ORIGINS ?? defaultOrigins)
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
);

const handleCORS = (req, res) => {
    const origin = req.headers.origin;

    if (typeof origin === 'string' && allowedOrigins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
    } else if (!origin) {
        res.setHeader('Access-Control-Allow-Origin', '*');
    } else {
        ResponseManager.problem(
            req,
            res,
            PROBLEMS.FORBIDDEN,
            'CORS policy does not allow access from this origin.'
        );
        return false;
    }

    res.setHeader('Allow', 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Api-Key');
    res.setHeader('Access-Control-Expose-Headers', 'Location');
    res.setHeader('Access-Control-Max-Age', '86400');

    if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return false;
    }

    return true;
};

export default handleCORS;
