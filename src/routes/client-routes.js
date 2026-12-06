import ClientController from '#controllers/client-controller.js';
import { ROLES, VALIDATOR_TYPES } from '#configs';

const clientId = {
    required: true,
    type: VALIDATOR_TYPES.INTEGER,
    min: 1
};

export const clientRoutes = [
    {
        pattern: '/clients',
        method: 'GET',
        handler: ClientController.index,
        allow: [ROLES.ADMIN]
    },
    {
        pattern: '/clients',
        method: 'POST',
        handler: ClientController.create,
        allow: [ROLES.ADMIN]
    },
    {
        pattern: '/clients/:id',
        method: 'PATCH',
        handler: ClientController.update,
        allow: [ROLES.ADMIN],
        validateParams: { id: clientId }
    },
    {
        pattern: '/clients/:id/logo',
        method: 'PATCH',
        handler: ClientController.updateLogo,
        allow: [ROLES.ADMIN],
        validateParams: { id: clientId }
    },
    {
        pattern: '/clients/:id/api-key',
        method: 'POST',
        handler: ClientController.rotateApiKey,
        allow: [ROLES.ADMIN],
        validateParams: { id: clientId }
    },
    {
        pattern: '/clients/:id',
        method: 'DELETE',
        handler: ClientController.destroy,
        allow: [ROLES.ADMIN],
        validateParams: { id: clientId }
    }
];
