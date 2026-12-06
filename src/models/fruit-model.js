import pool from '#infrastructure/db.js';
import { handleDBError } from '#tools';
import MemoryCache from '#utils/memory-cache.js';

const COLUMNS = {
    id: 'id',
    category: 'category',
    nom: 'name',
    prix: 'price',
    stock: 'stock',
    origine: 'origin',
    image: 'picture'
};
const ALLOWED_DIRECTIONS = ['ASC', 'DESC'];
const CACHE_PREFIX = 'fruits:list:';
const CACHE_TTL_MS = 30_000;

const invalidateFruitCache = (id) => {
    MemoryCache.deleteByPrefix(CACHE_PREFIX);
    if (id !== undefined) MemoryCache.delete(`fruits:item:${id}`);
};

const FruitModel = {

    selectAll: async (filters = {}, sortData = {}) => {
        const cacheKey = `${CACHE_PREFIX}${JSON.stringify({ filters, sortData })}`;
        const cached = MemoryCache.get(cacheKey);
        if (cached.hit) return cached.value;

        try {

            const whereClauses = [];
            const params = {};

            if (filters.category) {
                whereClauses.push('category = :category');
                params.category = filters.category;
            }

            let whereSql = '';
            if (whereClauses.length > 0) {
                whereSql = ' WHERE ' + whereClauses.join(' AND ');
            }

            let orderBy = '';
            const sort = [];

            for (const [key, value] of Object.entries(sortData)) {
                const direction = String(value).toUpperCase();
                if (Object.hasOwn(COLUMNS, key) && ALLOWED_DIRECTIONS.includes(direction)) {
                    sort.push(`${COLUMNS[key]} ${direction}`);
                }
            }

            if (sort.length > 0) {
                orderBy = ' ORDER BY ' + sort.join(', ');
            }

            const query = `SELECT id, category, name AS nom, price AS prix, stock, origin AS origine, picture AS image FROM fruit` + whereSql + orderBy;

            const rows = await pool.query(query, params);

            MemoryCache.set(cacheKey, rows, CACHE_TTL_MS);
            return rows;

        } catch (err) {

            handleDBError(err);

        }

    },

    selectById: async (id) => {
        const cacheKey = `fruits:item:${id}`;
        const cached = MemoryCache.get(cacheKey);
        if (cached.hit) return cached.value;

        try {

            const params = {
                id
            };

            const [row] = await pool.query(
                'SELECT id, category, name AS nom, price AS prix, stock, origin AS origine, picture AS image FROM fruit WHERE id = :id',
                params
            );

            MemoryCache.set(cacheKey, row ?? null, CACHE_TTL_MS);
            return row;

        } catch (err) {

            handleDBError(err);

        }

    },

    insertOne: async (category, nom, prix, stock, origine, image = null) => {

        try {

            const params = {
                category,
                nom,
                prix,
                stock,
                origine,
                image
            };

            const result = await pool.query(
                'INSERT INTO fruit (category, name, price, stock, origin, picture) VALUES (:category, :nom, :prix, :stock, :origine, :image)',
                params
            );

            invalidateFruitCache();
            return Number(result.insertId);

        } catch (err) {

            handleDBError(err);

        }

    },

    updateById: async (id, category, nom, prix, stock, origine) => {

        try {

            const params = {
                id,
                category,
                nom,
                prix,
                stock,
                origine
            };

            const result = await pool.query(
                'UPDATE fruit SET category = :category, name = :nom, price = :prix, stock = :stock, origin = :origine WHERE id = :id',
                params
            );

            if (result.affectedRows > 0) invalidateFruitCache(id);
            return result.affectedRows > 0;

        } catch (err) {

            handleDBError(err);

        }

    },

    modifyById: async (id, data) => {

        try {

            const safeEntries = Object.entries(data).filter(([key]) =>
                Object.hasOwn(COLUMNS, key) && key !== 'id'
            );

            if (safeEntries.length === 0) {
                return false;
            }

            const params = {
                id,
                ...Object.fromEntries(safeEntries)
            };

            const fields = safeEntries
                .map(([key]) => `${COLUMNS[key]} = :${key}`)
                .join(', ');

            const query = `UPDATE fruit SET ${fields} WHERE id = :id`;

            const result = await pool.query(query, params);

            if (result.affectedRows > 0) invalidateFruitCache(id);
            return result.affectedRows > 0;

        } catch (err) {

            handleDBError(err);

        }

    },

    deleteById: async (id) => {

        try {

            const params = {
                id
            };

            const result = await pool.query(
                'DELETE FROM fruit WHERE id = :id',
                params
            );

            if (result.affectedRows > 0) invalidateFruitCache(id);
            return result.affectedRows > 0;

        } catch (err) {

            handleDBError(err);

        }

    }

};

export default FruitModel;