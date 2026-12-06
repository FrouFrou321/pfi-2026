import RootController from '#controllers/root-controller.js';

export const testRoutes = [

    { pattern: '/', method: 'GET', handler: RootController.index }
    
];