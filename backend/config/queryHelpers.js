const { categoryCacheUtils } = require('../config/cache');

/**
 * Build aggregation pipeline for active products with active related entities
 * @param {Object} matchStage - Initial match conditions
 * @returns {Array} Aggregation pipeline
 */
function buildActiveProductsPipeline(matchStage = {}) {
    return [
        { $match: { isActive: true, ...matchStage } },
        {
            $lookup: {
                from: 'categories',
                localField: 'categoryId',
                foreignField: '_id',
                as: 'category'
            }
        },
        { $unwind: '$category' },
        { $match: { 'category.isActive': true } },
        {
            $lookup: {
                from: 'brands',
                localField: 'brandId',
                foreignField: '_id',
                as: 'brand'
            }
        },
        { $unwind: '$brand' },
        { $match: { 'brand.isActive': true } },
        {
            $lookup: {
                from: 'sorts',
                localField: 'sortId',
                foreignField: '_id',
                as: 'sort'
            }
        },
        {
            $addFields: {
                sort: {
                    $cond: {
                        if: { $gt: [{ $size: '$sort' }, 0] },
                        then: { $arrayElemAt: ['$sort', 0] },
                        else: null
                    }
                }
            }
        },
        // Filter out products with inactive sorts (if sort exists)
        {
            $match: {
                $or: [
                    { sort: null },
                    { 'sort.isActive': true }
                ]
            }
        },
        // Project only needed fields
        {
            $project: {
                name: 1,
                images: 1,
                actualPrice: 1,
                originalPrice: 1,
                stock: 1,
                warranty: 1,
                description: 1,
                specifications: 1,
                isActive: 1,
                createdAt: 1,
                categoryId: { _id: '$category._id', name: '$category.name' },
                brandId: { _id: '$brand._id', name: '$brand.name' },
                sortId: { _id: '$sort._id', name: '$sort.name' }
            }
        }
    ];
}

/**
 * Add pagination to aggregation pipeline
 * @param {Array} pipeline - Existing pipeline
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Array} Pipeline with pagination
 */
function addPagination(pipeline, page, limit) {
    const skip = (page - 1) * limit;
    return [
        ...pipeline,
        { $skip: skip },
        { $limit: limit }
    ];
}

/**
 * Get category by name with caching
 * @param {Model} Category - Category model
 * @param {string} categoryName - Category name
 * @returns {Promise<Object|null>} Category or null
 */
async function getCachedCategory(Category, categoryName) {
    return await categoryCacheUtils.getCategoryByName(Category, categoryName);
}

module.exports = {
    buildActiveProductsPipeline,
    addPagination,
    getCachedCategory
};
