import { API_CONFIG } from '#configs';
import ResponseManager from '#utils/response-magager.js';

const apiLink = (path) => new URL(path, `${API_CONFIG.baseUrl}/`).href;

const RootController = {
    index: (req, res) => {
        ResponseManager.send(req, res, 200, {
            _links: {
                self: { href: apiLink('/') },
                fruits: { href: apiLink('/fruits') },
                vegetables: { href: apiLink('/vegetables') },
                clients: { href: apiLink('/clients') },
                fruitsV2: { href: apiLink('/v2/fruits') }
            }
        }, {
            'Content-Type': 'application/hal+json'
        });
        return true;
    }
};

export default RootController;
