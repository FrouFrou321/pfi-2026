/*
    Dans cet exemple d'import, les accolades { } servent à mentionner 
    quels éléments du module sont sélectionnés
    car le module n'a pas de 'export default' 
*/
import { testRoutes } from "#routes/test-routes.js";
import { vegetableRoutes } from "#routes/vegetable-routes.js";
import { fruitRoutes } from "#routes/fruit-routes.js";
import { authRoutes } from "#routes/auth-routes.js";
import { clientRoutes } from "#routes/client-routes.js";
import { fruitV2Routes } from '#routes/fruit-v2-routes.js';
import PROBLEMS from '#configs/problems.js';
import ResponseManager from '#utils/response-magager.js';

// Par simplicité nous rassemblons les groupe de routes en une seule variable
const routes = [
    ...testRoutes,
    ...vegetableRoutes,
    ...fruitRoutes,
    ...fruitV2Routes,
    ...authRoutes,
    ...clientRoutes
];

const matchRoute = (req, res) => {

    // Pour chaque route de méthode GET, nous ajoutons une de méthode HEAD
    const headRoutes = routes
    .filter(r => r.method === 'GET')
    .map(r => ({ ...r, method: 'HEAD' }));

    const allRoutes = [...routes, ...headRoutes];

    const urlParts = res.locals.url.path.split('/').filter(Boolean);
    let routeExists = false;
    const allowedMethods = new Set();
    
    for (const route of allRoutes) {

        const patternParts = route.pattern.split('/').filter(Boolean);

        if (patternParts.length !== urlParts.length) continue;

        const urlParams = {};

        const match = patternParts.every((part, i) => {

            if (part.startsWith(':')) {

                urlParams[part.slice(1)] = urlParts[i];
                return true;
                
            }

            return part === urlParts[i];

        });

        if (!match) continue;

        // Au minimum la route existe
        routeExists = true; 
        allowedMethods.add(route.method);

        // La méthode de la route ne correspond pas
        if (route.method !== req.method) continue; 

        // La route et la méthode existent
        res.locals.route = route;
        res.locals.url.params = urlParams;
        
        return true;
    }
        
    if(routeExists) {
        res.setHeader('Allow', [...allowedMethods].join(', '));
        ResponseManager.problem(
            req,
            res,
            PROBLEMS.METHOD_NOT_ALLOWED,
            `The method ${req.method} is not allowed for route ${res.locals.url.path}.`
        );
        return false;
        
    } 

    if(!routeExists) {
       
        ResponseManager.problem(
            req,
            res,
            PROBLEMS.NOT_FOUND,
            `Route ${res.locals.url.path} does not exist.`
        );
        return false;

    }

    return false;

};

export default matchRoute;