import FruitV2Controller from '#controllers/fruit-v2-controller.js';
import { VALIDATOR_TYPES } from '#configs';

export const fruitV2Routes = [
    {
        pattern: '/v2/fruits',
        method: 'GET',
        handler: FruitV2Controller.index
    },
    {
        pattern: '/v2/fruits/:id',
        method: 'GET',
        handler: FruitV2Controller.show,
        validateParams: {
            id: {
                required: true,
                type: VALIDATOR_TYPES.INTEGER,
                min: 1
            }
        }
    }
];
