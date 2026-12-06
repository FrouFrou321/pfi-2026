import AuthController from '#controllers/auth-controller.js';

export const authRoutes = [
    {
        pattern: '/auth/login',
        method: 'POST',
        handler: AuthController.login,
        authentication: false
    },
    {
        pattern: '/auth/jwtcookie/login',
        method: 'POST',
        handler: AuthController.jwtCookieLogin,
        authentication: false
    },
    {
        pattern: '/auth/jwtcookie/logout',
        method: 'POST',
        handler: AuthController.jwtCookieLogout,
        authentication: false
    }
];
