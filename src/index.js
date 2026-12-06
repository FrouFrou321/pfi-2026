import http from 'node:http';

import setDefaultHeaders from '#middlewares/set-default-headers.js';
import handleCORS from '#middlewares/handle-cors.js';
import parseUrl from '#middlewares/parse-url.js';
import matchRoute from '#middlewares/match-route.js';
import validateParams from '#middlewares/validate-params.js';
import validateJwt from '#middlewares/validate-jwt.js';
import validateKey from '#middlewares/validate-key.js';
import authorizeRoute from '#middlewares/authorize-route.js';
import { middlewarePipeline } from '#tools';
import ErrorTypes from '#utils/error-types.js';
import ResponseManager from '#utils/response-magager.js';
import PROBLEMS from '#configs/problems.js';

const PORT = 3010;

const server = http.createServer();

server.on('request', async (req, res) => {
        
    res.locals = {
        requestID: crypto.randomUUID(),
        url: {},
        route: {}
    };

    try {

        if (! await middlewarePipeline(req, res, 
            [
                setDefaultHeaders,
                handleCORS,
                parseUrl,
                matchRoute,
                validateParams,
                validateJwt,
                validateKey,
                authorizeRoute
            ]
        )) return;        
          
        if (!await res.locals.route.handler(req, res)) return;                      

    } catch (err) {

        console.log(err.message);
        if (res.headersSent) {
            res.destroy(err);
            return;
        }

        if (err instanceof ErrorTypes.InvalidJsonError) {
            ResponseManager.problem(req, res, PROBLEMS.BAD_REQUEST, err.message);
            return;
        }

        ResponseManager.problem(req, res, PROBLEMS.INTERNAL_SERVER_ERROR, 'Internal Server Error');
        return;

    }
    
});


/*
SERVER ERROR CODES
==================

Code            Meaning
------------    ------------------------------------
EADDRINUSE      Port already in use
EACCES          Permission denied (ports below 1024 require root)
ECONNRESET      Client forcibly closed the connection
ETIMEDOUT       Connection timed out
 */

server.on('error',  (err) => {
    console.log(err);
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
