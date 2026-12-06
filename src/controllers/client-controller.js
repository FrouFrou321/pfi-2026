import { CDN_CONFIG, FOLDERS, MIME_TYPES, UPLOAD_LIMIT, VALIDATOR_TYPES } from '#configs';
import UserModel from '#models/user-model.js';
import AuthenticationManager from '#utils/authentication-manager.js';
import ErrorTypes from '#utils/error-types.js';
import PROBLEMS from '#configurations/problems.js';
import ResponseManager from '#utils/response-magager.js';
import Validator from '#utils/validator.js';
import FileManager from '#utils/file-manager.js';
import parseMultipart from '#utils/parse-multipart.js';
import parseBody from '#utils/parse-body.js';

const CLIENT_LOGO_TYPES = [MIME_TYPES.AVIF, MIME_TYPES.WEBP];
const CLIENT_LOGO_LIMITS = { ...UPLOAD_LIMIT, fileSize: 5 * 1024 * 1024 };
const clientView = (client) => ({
    ...client,
    company_logo_url: client.company_logo
        ? new URL(encodeURIComponent(client.company_logo), `${CDN_CONFIG.baseUrl}/`).href
        : null
});

const parseClientUpload = async (req, res) => {
    try {
        await parseMultipart(req, res, CLIENT_LOGO_LIMITS, CLIENT_LOGO_TYPES, FOLDERS.TMP);
        return true;
    } catch (err) {
        if (err instanceof ErrorTypes.MimeTypeError) {
            ResponseManager.problem(req, res, PROBLEMS.UNSUPPORTED_MEDIA_TYPE, err.message);
            return false;
        }
        if (err instanceof ErrorTypes.FileSizeError) {
            ResponseManager.problem(req, res, PROBLEMS.CONTENT_TOO_LARGE, err.message);
            return false;
        }
        throw err;
    }
};

const ClientController = {

    index: async (req, res) => {
        try {
            const clients = await UserModel.selectClients();
            ResponseManager.send(req, res, 200, clients.map(clientView));
            return true;
        } catch (err) {
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }
    },

    create: async (req, res) => {
        if (!await parseClientUpload(req, res)) return false;

        const data = res.locals.body ?? {};
        const uploadedLogo = res.locals.files?.logo;
        const errors = Validator.validate(data, {
            companyName: { required: true, type: VALIDATOR_TYPES.STRING },
            email: { required: true, type: VALIDATOR_TYPES.STRING },
            phone: { type: VALIDATOR_TYPES.STRING },
            password: { required: true, type: VALIDATOR_TYPES.STRING, min: 12 }
        });

        if (typeof data.password === 'string' && data.password.length < 12) {
            errors.password = 'min';
        }
        if (!uploadedLogo) errors.logo = 'required';
        if (typeof data.companyName === 'string' && data.companyName.trim() === '') {
            errors.companyName = 'required';
        }
        if (typeof data.companyName === 'string' && data.companyName.length > 255) {
            errors.companyName = 'too_long';
        }
        if (typeof data.email === 'string'
            && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
            errors.email = 'invalid_format';
        }
        if (typeof data.email === 'string' && data.email.length > 255) {
            errors.email = 'too_long';
        }
        if (typeof data.phone === 'string' && data.phone.length > 20) {
            errors.phone = 'too_long';
        }

        if (Object.keys(errors).length > 0) {
            await FileManager.deleteRequestTempFiles(FOLDERS.TMP, res.locals.files);
            ResponseManager.problem(
                req,
                res,
                PROBLEMS.VALIDATION_FAILED,
                'Vérifiez le logo, le nom, le courriel, le téléphone et le mot de passe du client.',
                { errors }
            );
            return false;
        }

        const apiKey = AuthenticationManager.generateApiKey('api_sk_client');
        const companyLogo = uploadedLogo.tempFilename;
        let passwordHash;
        let id;

        try {
            passwordHash = await AuthenticationManager.hashPassword(data.password);
            await FileManager.move(FOLDERS.TMP, uploadedLogo.tempFilename, FOLDERS.PUBLIC, companyLogo);
            id = await UserModel.insertClient({
                apiKeyHash: AuthenticationManager.hashKey(apiKey),
                passwordHash,
                companyName: data.companyName.trim(),
                companyLogo,
                email: data.email.trim().toLowerCase(),
                phone: data.phone?.trim() ?? ''
            });
        } catch (err) {
            await FileManager.deleteRequestTempFiles(FOLDERS.TMP, res.locals.files);
            await FileManager.deleteFile(FOLDERS.PUBLIC, companyLogo);

            if (err instanceof ErrorTypes.DuplicateEntryError) {
                ResponseManager.problem(req, res, PROBLEMS.DUPLICATE, 'Ce courriel est déjà utilisé.');
                return false;
            }
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }

        ResponseManager.send(req, res, 201, {
            id,
            company_name: data.companyName.trim(),
            company_logo: companyLogo,
            company_logo_url: new URL(encodeURIComponent(companyLogo), `${CDN_CONFIG.baseUrl}/`).href,
            email: data.email.trim().toLowerCase(),
            phone: data.phone?.trim() ?? null,
            revoked: 0,
            apiKey
        });
        return true;
    },

    update: async (req, res) => {
        const id = Number(res.locals.url?.params?.id);
        if (!Number.isInteger(id) || id < 1) {
            ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Identifiant client invalide.');
            return false;
        }

        await parseBody(req, res);
        const data = res.locals.body ?? {};
        const changes = {};
        const errors = {};

        if (Object.hasOwn(data, 'companyName')) {
            if (typeof data.companyName !== 'string' || data.companyName.trim() === '') {
                errors.companyName = 'invalid_value';
            } else if (data.companyName.length > 255) {
                errors.companyName = 'too_long';
            } else {
                changes.companyName = data.companyName.trim();
            }
        }
        if (Object.hasOwn(data, 'email')) {
            if (typeof data.email !== 'string'
                || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
                errors.email = 'invalid_format';
            } else if (data.email.length > 255) {
                errors.email = 'too_long';
            } else {
                changes.email = data.email.trim().toLowerCase();
            }
        }
        if (Object.hasOwn(data, 'phone')) {
            if (typeof data.phone !== 'string' || data.phone.length > 20) {
                errors.phone = 'invalid_value';
            } else {
                changes.phone = data.phone.trim();
            }
        }
        if (Object.hasOwn(data, 'password')) {
            if (typeof data.password !== 'string') {
                errors.password = 'invalid_type';
            } else if (data.password.length < 12) {
                errors.password = 'too_short';
            }
        }
        if (Object.hasOwn(data, 'suspended')) {
            if (typeof data.suspended !== 'boolean') {
                errors.suspended = 'invalid_type';
            } else {
                changes.suspended = data.suspended;
            }
        }

        if (Object.keys(errors).length > 0
            || (Object.keys(changes).length === 0 && !Object.hasOwn(data, 'password'))) {
            ResponseManager.problem(
                req,
                res,
                PROBLEMS.VALIDATION_FAILED,
                'Aucune modification valide à enregistrer.',
                { errors }
            );
            return false;
        }

        if (Object.hasOwn(data, 'password')) {
            changes.passwordHash = await AuthenticationManager.hashPassword(data.password);
        }

        try {
            if (!await UserModel.updateClient(id, changes)) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
                return false;
            }

            res.statusCode = 204;
            res.removeHeader('Content-Type');
            res.end();
            return true;
        } catch (err) {
            if (err instanceof ErrorTypes.DuplicateEntryError) {
                ResponseManager.problem(req, res, PROBLEMS.DUPLICATE, 'Ce courriel est déjà utilisé.');
                return false;
            }
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }
    },

    updateLogo: async (req, res) => {
        const id = Number(res.locals.url?.params?.id);
        if (!Number.isInteger(id) || id < 1) {
            ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Identifiant client invalide.');
            return false;
        }

        let client;
        try {
            client = await UserModel.selectClientById(id);
        } catch (err) {
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }

        if (!client) {
            ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
            return false;
        }

        if (!await parseClientUpload(req, res)) return false;

        const uploadedLogo = res.locals.files?.logo;
        if (!uploadedLogo) {
            await FileManager.deleteRequestTempFiles(FOLDERS.TMP, res.locals.files);
            ResponseManager.problem(
                req,
                res,
                PROBLEMS.VALIDATION_FAILED,
                'Le fichier logo est obligatoire.',
                { errors: { logo: 'required' } }
            );
            return false;
        }

        const companyLogo = uploadedLogo.tempFilename;
        let updated;
        try {
            await FileManager.move(FOLDERS.TMP, uploadedLogo.tempFilename, FOLDERS.PUBLIC, companyLogo);
            updated = await UserModel.updateClient(id, { companyLogo });
        } catch (err) {
            await FileManager.deleteRequestTempFiles(FOLDERS.TMP, res.locals.files);
            await FileManager.deleteFile(FOLDERS.PUBLIC, companyLogo);

            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }

        if (!updated) {
            await FileManager.deleteFile(FOLDERS.PUBLIC, companyLogo);
            ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
            return false;
        }

        if (client.company_logo) {
            await FileManager.deleteFile(FOLDERS.PUBLIC, client.company_logo);
        }

        res.statusCode = 204;
        res.removeHeader('Content-Type');
        res.end();
        return true;
    },

    rotateApiKey: async (req, res) => {
        const id = Number(res.locals.url?.params?.id);
        if (!Number.isInteger(id) || id < 1) {
            ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Identifiant client invalide.');
            return false;
        }

        try {
            if (!await UserModel.selectClientById(id)) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
                return false;
            }

            const apiKey = AuthenticationManager.generateApiKey('api_sk_client');
            if (!await UserModel.updateClientApiKey(id, AuthenticationManager.hashKey(apiKey))) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
                return false;
            }

            ResponseManager.send(req, res, 200, { apiKey });
            return true;
        } catch (err) {
            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }
            throw err;
        }
    },

    destroy: async (req, res) => {
        const id = Number(res.locals.url?.params?.id);
        if (!Number.isInteger(id) || id < 1) {
            ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Identifiant client invalide.');
            return false;
        }
        if (id === res.locals.user.id) {
            ResponseManager.problem(req, res, PROBLEMS.BAD_REQUEST, 'Vous ne pouvez pas supprimer votre propre compte administrateur.');
            return false;
        }

        try {
            const client = await UserModel.selectClientById(id);
            if (!client) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
                return false;
            }

            if (!await UserModel.deleteClient(id)) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Ce compte client n’existe plus.');
                return false;
            }

            if (client.company_logo) {
                await FileManager.deleteFile(FOLDERS.PUBLIC, client.company_logo);
            }

            res.statusCode = 204;
            res.removeHeader('Content-Type');
            res.end();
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

export default ClientController;
