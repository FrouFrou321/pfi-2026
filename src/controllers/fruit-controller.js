import ResponseManager from '#utils/response-magager.js';
import FruitModel from '#mvc-models/fruit-model.js';
import FruitView from '#mvc-views/fruit-view.js';
import ErrorTypes from '#utils/error-types.js';
import Validator from '#utils/validator.js';
import parseBody from '#utils/parse-body.js';
import parseMultipart from '#utils/parse-multipart.js';
import FileManager from '#utils/file-manager.js';
import PROBLEMS from '#configurations/problems.js';
import { VALIDATOR_TYPES, FOLDERS, UPLOAD_LIMIT, UPLOAD_ALLOWED_TYPES } from '#configs';

const parseProductBody = async (req, res) => {
    if ((req.headers['content-type'] ?? '').startsWith('multipart/form-data')) {
        await parseMultipart(req, res, UPLOAD_LIMIT, UPLOAD_ALLOWED_TYPES, FOLDERS.TMP);
        return;
    }

    await parseBody(req, res);
};

const deleteTempFiles = async (res) => {
    await FileManager.deleteRequestTempFiles(FOLDERS.TMP, res.locals.files);
};

const FruitController = {

    index: async (req, res) => {

        try {

            const allowedColumns = ['id', 'category', 'nom', 'prix', 'stock', 'origine'];
            const allowedOrders = ['asc', 'desc'];
            const query = res.locals.url?.query ?? {};

            const filters = {};
            if (typeof query.category === 'string' && query.category.trim() !== '') {
                filters.category = query.category.trim();
            }

            const sortData = {};
            if (Object.hasOwn(query, 'sort') && allowedColumns.includes(query.sort)) {
                const direction = Object.hasOwn(query, 'order') && allowedOrders.includes(query.order.toLowerCase())
                    ? query.order.toLowerCase()
                    : 'asc';
                sortData[query.sort] = direction;
            }

            const fruits = await FruitModel.selectAll(filters, sortData);

            ResponseManager.send(req, res, 200, FruitView.collection(fruits));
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

        try {

            const rawId = res.locals.url?.params?.id ?? res.locals.route?.params?.id;
            const id = Number(rawId);
            if (!Number.isInteger(id) || id < 1) {
                ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Invalid id parameter.');
                return false;
            }
            const fruit = await FruitModel.selectById(id);

            if (!fruit) {
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Resource does not exist.');
                return false;
            }

            ResponseManager.send(req, res, 200, FruitView.single(fruit));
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
        let destinationFilename;
        let created = false;
        try {
            await parseProductBody(req, res);
            const data = res.locals.body ?? {};
            const uploadedImage = res.locals.files?.image;

            if (Object.keys(res.locals.files ?? {}).some((field) => field !== 'image')) {
                await deleteTempFiles(res);
                ResponseManager.problem(req, res, PROBLEMS.BAD_REQUEST, 'Only the image field is accepted.');
                return false;
            }

            const errors = Validator.validate(data, {
                category: { required: true, type: VALIDATOR_TYPES.STRING },
                nom: { required: true, type: VALIDATOR_TYPES.STRING },
                prix: { required: true, type: VALIDATOR_TYPES.NUMBER, min: 0.01 },
                stock: { required: true, type: VALIDATOR_TYPES.INTEGER, min: 0 },
                origine: { required: true, type: VALIDATOR_TYPES.STRING }
            });

            if (Object.keys(errors).length > 0) {
                await deleteTempFiles(res);
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.VALIDATION_FAILED,
                    'Fields are missing or values are invalid.',
                    { errors }
                );
                return false;
            }

            if (uploadedImage) {
                destinationFilename = uploadedImage.tempFilename;
                await FileManager.move(
                    FOLDERS.TMP,
                    uploadedImage.tempFilename,
                    FOLDERS.PUBLIC,
                    destinationFilename
                );
            }

            const id = await FruitModel.insertOne(
                data.category,
                data.nom,
                data.prix,
                data.stock,
                data.origine,
                destinationFilename ?? null
            );

            created = true;
            const createdFruit = await FruitModel.selectById(id);
            res.setHeader('Location', `${res.locals.url.path}/${id}`);
            ResponseManager.send(req, res, 201, FruitView.single(createdFruit));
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

            if (err instanceof ErrorTypes.DuplicateEntryError) {
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.DUPLICATE,
                    `Fruit '${res.locals.body?.nom}' already exists.`
                );
                return false;
            }

            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }

            throw err;
        } finally {
            await deleteTempFiles(res);
            if (!created && destinationFilename) {
                await FileManager.deleteFile(FOLDERS.PUBLIC, destinationFilename);
            }
        }

    },

    update: async (req, res) => {

        try {

            const rawId = res.locals.url?.params?.id ?? res.locals.route?.params?.id;
            const id = Number(rawId);
            if (!Number.isInteger(id) || id < 1) {
                ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Invalid id parameter.');
                return false;
            }
            await parseBody(req, res);
            const data = res.locals.body ?? {};

            const errors = Validator.validate(data, {
                category: { required: true, type: VALIDATOR_TYPES.STRING },
                nom: { required: true, type: VALIDATOR_TYPES.STRING },
                prix: { required: true, type: VALIDATOR_TYPES.NUMBER, min: 0.01 },
                stock: { required: true, type: VALIDATOR_TYPES.INTEGER, min: 0 },
                origine: { required: true, type: VALIDATOR_TYPES.STRING }
            });

            if (Object.keys(errors).length > 0) {
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.VALIDATION_FAILED,
                    'Fields are missing or values are invalid.',
                    { errors }
                );
                return false;
            }

            const success = await FruitModel.updateById(
                id,
                data.category,
                data.nom,
                data.prix,
                data.stock,
                data.origine
            );

            if (success) {
                res.statusCode = 204;
                res.removeHeader('Content-Type');
                res.end();
                return true;
            }

            ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Resource does not exist.');
            return false;

        } catch (err) {

            if (err instanceof ErrorTypes.MimeTypeError) {
                ResponseManager.problem(req, res, PROBLEMS.UNSUPPORTED_MEDIA_TYPE, err.message);
                return false;
            }

            if (err instanceof ErrorTypes.FileSizeError) {
                ResponseManager.problem(req, res, PROBLEMS.CONTENT_TOO_LARGE, err.message);
                return false;
            }

            if (err instanceof ErrorTypes.DuplicateEntryError) {
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.DUPLICATE,
                    `Fruit '${res.locals.body?.nom}' already exists.`
                );
                return false;
            }

            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }

            throw err;

        }

    },

    modify: async (req, res) => {
        let destinationFilename;
        let updated = false;
        try {

            const rawId = res.locals.url?.params?.id ?? res.locals.route?.params?.id;
            const id = Number(rawId);
            if (!Number.isInteger(id) || id < 1) {
                ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Invalid id parameter.');
                return false;
            }
            await parseProductBody(req, res);
            const data = res.locals.body ?? {};
            const uploadedImage = res.locals.files?.image;

            if (Object.keys(res.locals.files ?? {}).some((field) => field !== 'image')) {
                await deleteTempFiles(res);
                ResponseManager.problem(req, res, PROBLEMS.BAD_REQUEST, 'Only the image field is accepted.');
                return false;
            }

            const allowedFields = ['category', 'nom', 'prix', 'stock', 'origine'];
            const cleanData = allowedFields.reduce((acc, field) => {
                if (Object.hasOwn(data, field)) {
                    acc[field] = data[field];
                }
                return acc;
            }, {});

            const errors = Validator.validate(cleanData, {
                category: { required: false, type: VALIDATOR_TYPES.STRING, min: 1 },
                nom: { required: false, type: VALIDATOR_TYPES.STRING, min: 1 },
                prix: { required: false, type: VALIDATOR_TYPES.NUMBER, min: 0.01 },
                stock: { required: false, type: VALIDATOR_TYPES.INTEGER, min: 0 },
                origine: { required: false, type: VALIDATOR_TYPES.STRING, min: 1 }
            });

            if (Object.keys(cleanData).length === 0 && !uploadedImage) {
                await deleteTempFiles(res);
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.BAD_REQUEST,
                    'Fields are missing or values are invalid.'
                );
                return false;
            }

            if (Object.keys(errors).length > 0) {
                await deleteTempFiles(res);
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.VALIDATION_FAILED,
                    'Fields are missing or values are invalid.',
                    { errors }
                );
                return false;
            }

            const existing = await FruitModel.selectById(id);
            if (!existing) {
                await deleteTempFiles(res);
                ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Resource does not exist.');
                return false;
            }

            if (uploadedImage) {
                destinationFilename = uploadedImage.tempFilename;
                cleanData.image = destinationFilename;
                await FileManager.move(
                    FOLDERS.TMP,
                    uploadedImage.tempFilename,
                    FOLDERS.PUBLIC,
                    destinationFilename
                );
            }

            await FruitModel.modifyById(id, cleanData);
            updated = true;
            res.statusCode = 204;
            res.removeHeader('Content-Type');
            res.end();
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

            if (err instanceof ErrorTypes.DuplicateEntryError) {
                ResponseManager.problem(
                    req,
                    res,
                    PROBLEMS.DUPLICATE,
                    `Fruit '${res.locals.body?.nom}' already exists.`
                );
                return false;
            }

            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }

            throw err;
        } finally {
            await deleteTempFiles(res);
            if (!updated && destinationFilename) {
                await FileManager.deleteFile(FOLDERS.PUBLIC, destinationFilename);
            }
        }

    },

    destroy: async (req, res) => {

        try {

            const rawId = res.locals.url?.params?.id ?? res.locals.route?.params?.id;
            const id = Number(rawId);
            if (!Number.isInteger(id) || id < 1) {
                ResponseManager.problem(req, res, PROBLEMS.VALIDATION_FAILED, 'Invalid id parameter.');
                return false;
            }
            const success = await FruitModel.deleteById(id);

            if (success) {
                res.statusCode = 204;
                res.removeHeader('Content-Type');
                res.end();
                return true;
            }

            ResponseManager.problem(req, res, PROBLEMS.NOT_FOUND, 'Resource does not exist.');
            return false;

        } catch (err) {

            if (err instanceof ErrorTypes.DatabaseError) {
                ResponseManager.problem(req, res, PROBLEMS.SERVICE_UNAVAILABLE, 'Service Unavailable');
                return false;
            }

            throw err;

        }

    }

};

export default FruitController;