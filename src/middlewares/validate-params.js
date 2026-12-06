import Validator from '#utils/validator.js';
import ResponseManager from '#utils/response-magager.js';
import PROBLEMS from '#configurations/problems.js';

const validateParams = (req, res) => {

    // Ex : /products/:id

    // Aucune validation requise pour cette route
    if (!Object.hasOwn(res.locals.route, 'validateParams')) return true;

    // Obtenir les règles associées à la route
    const validateParams = res.locals.route.validateParams;

    // Obtenir les paramètres dans l'URI
    const params = res.locals.url.params ?? {};
    const err = Validator.validate(params, validateParams);

    if (Object.keys(err).length > 0) {
        ResponseManager.problem(
            req,
            res,
            PROBLEMS.VALIDATION_FAILED,
            'Some parameters are invalid for route ' + res.locals.url.path,
            {
                errors: err
            }
        );
        return false;
    }

    return true;
};

export default validateParams;
