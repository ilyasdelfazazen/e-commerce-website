const NodeCache = require('node-cache');

// Create cache instances with different TTLs
const categoryCache = new NodeCache({ stdTTL: 600 }); // 10 minutes
const responseCache = new NodeCache({ stdTTL: 300 }); // 5 minutes

// Category caching utilities
const categoryCacheUtils = {
    /**
     * Get category by name with caching
     * @param {Model} Category - Mongoose Category model
     * @param {string} name - Category name to search for
     * @returns {Promise<Object|null>} Category document or null
     */
    async getCategoryByName(Category, name) {
        const cacheKey = `category_name_${name.toLowerCase()}`;
        const cached = categoryCache.get(cacheKey);

        if (cached) {
            return cached;
        }

        const category = await Category.findOne({
            'name.fr': new RegExp(`^${name}$`, 'i')
        });

        if (category) {
            categoryCache.set(cacheKey, category);
        }

        return category;
    },

    /**
     * Clear category cache (call when categories are updated)
     */
    clearCategoryCache() {
        categoryCache.flushAll();
    }
};

// Response caching utilities
const responseCacheUtils = {
    /**
     * Get cached response
     * @param {string} key - Cache key
     * @returns {any} Cached data or undefined
     */
    get(key) {
        return responseCache.get(key);
    },

    /**
     * Set cached response
     * @param {string} key - Cache key
     * @param {any} data - Data to cache
     * @param {number} ttl - Time to live in seconds (optional)
     */
    set(key, data, ttl) {
        if (ttl) {
            responseCache.set(key, data, ttl);
        } else {
            responseCache.set(key, data);
        }
    },

    /**
     * Clear specific cache key
     * @param {string} key - Cache key to clear
     */
    clear(key) {
        responseCache.del(key);
    },

    /**
     * Clear all response cache
     */
    clearAll() {
        responseCache.flushAll();
    }
};

module.exports = {
    categoryCacheUtils,
    responseCacheUtils
};
