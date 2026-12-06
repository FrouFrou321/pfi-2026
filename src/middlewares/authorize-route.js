import PROBLEMS from '#configurations/problems.js';
import ResponseManager from '#utils/response-magager.js';

const authorizeRoute = (req, res) => {
    const allowedRoles = res.locals.route.allow;
    if (!Array.isArray(allowedRoles)) return true;

    if (!res.locals.user) {
        ResponseManager.problem(req, res, PROBLEMS.UNAUTHORIZED, 'Authentification requise.');
        return false;
    }

    if (!allowedRoles.includes(res.locals.user.role)) {
        ResponseManager.problem(req, res, PROBLEMS.FORBIDDEN, 'Cette action est réservée aux administrateurs.');
        return false;
    }

    return true;
};

export default authorizeRoute;
