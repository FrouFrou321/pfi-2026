import { API_CONFIG } from '#configs';
import FruitModel from '#models/fruit-model.js';
import FruitView from '#views/fruit-view.js';
import ErrorTypes from '#utils/error-types.js';
import PROBLEMS from '#configs/problems.js';
import ResponseManager from '#utils/response-magager.js';

const apiLink = (path) => new URL(path, `${API_CONFIG.baseUrl}/`).href;

const FruitV2Controller = {
    index: async (req, res) => {
        try {
            const query = res.locals.url?.query ?? {};
            const filters = {};
            if (typeof query.category === 'string' && query.category.trim()) {
                filters.category = query.category.trim();
            }

            const allowedColumns = ['id', 'category', 'nom', 'prix', 'stock', 'origine'];
            const allowedOrders = ['asc', 'desc'];
            const sortData = {};
            if (typeof query.sort === 'string' && allowedColumns.includes(query.sort)) {
                const direction = typeof query.order === 'string' && allowedOrders.includes(query.order.toLowerCase())
                    ? query.order.toLowerCase()
                    : 'asc';
                sortData[query.sort] = direction;
            }

            const fruits = await FruitModel.selectAll(filters, sortData);
            const collectionUrl = apiLink('/v2/fruits');
            const links = fruits.map((fruit) => ({
                ...FruitView.single(fruit),
                _links: {
                    self: { href: apiLink(`/v2/fruits/${encodeURIComponent(fruit.id)}`) }
                }
            }));

            ResponseManager.send(req, res, 200, {
                _links: {
                    self: { href: new URL(req.url, `${API_CONFIG.baseUrl}/`).href },
                    collection: { href: collectionUrl }
                },
                _embedded: { fruits: links }
            }, {
                'Content-Type': 'application/hal+json'
            });
            return true;
        } catch (err) {
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }
    },

    show: async (req, res) => {
        const id = Number(res.locals.url?.params?.id);
        if (!Number.isInteger(id) || id < 1) {
            ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Invalid id parameter.');
            return false;
        }

        try {
            const fruit = await FruitModel.selectById(id);
            if (!fruit) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Resource does not exist.');
                return false;
            }

            ResponseManager.send(req, res, 200, {
                ...FruitView.single(fruit),
                _links: {
                    self: { href: apiLink(`/v2/fruits/${encodeURIComponent(id)}`) },
                    collection: { href: apiLink('/v2/fruits') }
                }
            }, {
                'Content-Type': 'application/hal+json'
            });
            return true;
        } catch (err) {
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }
    }
};

export default FruitV2Controller;
