const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const Sort = require('../models/Sort');
const { productUpload, compressUploadedImages } = require('../config/multer');
const { trackLocationAsync } = require('../config/asyncTracking');
const { responseCacheUtils } = require('../config/cache');
const { buildActiveProductsPipeline, addPagination, getCachedCategory } = require('../config/queryHelpers');
const verifyToken = require('../middleware/auth');

router.post('/create', verifyToken, productUpload.array('images', 10), compressUploadedImages, async (req, res) => {
    try {
        let data = req.body;

        // Get the uploaded files and extract their filenames
        if (req.files && req.files.length > 0) {
            data.images = req.files.map(file => file.filename);
        }

        let product = new Product(data);
        let savedProduct = await product.save();

        // Clear relevant caches
        responseCacheUtils.clearAll();

        res.status(200).send(savedProduct);

    } catch (err) {
        res.status(400).send(err);
    }
});


// Get all products with populated data (with pagination)
router.get('/all', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            Product.find()
                .select('name images actualPrice originalPrice stock isActive createdAt description specifications warranty etat')
                .populate('categoryId', 'name')
                .populate('brandId', 'name')
                .populate('sortId', 'name')
                .skip(skip)
                .limit(limit)
                .lean(),
            Product.countDocuments()
        ]);

        res.status(200).send({
            products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/active/full/all', async (req, res) => {
    try {
        const cacheKey = 'active_products_full';
        const cached = responseCacheUtils.get(cacheKey);

        if (cached) {
            return res.status(200).send(cached);
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;

        const pipeline = buildActiveProductsPipeline();
        const paginatedPipeline = addPagination(pipeline, page, limit);

        const [products, totalResult] = await Promise.all([
            Product.aggregate(paginatedPipeline),
            Product.aggregate([...pipeline, { $count: 'total' }])
        ]);

        const total = totalResult[0]?.total || 0;
        const result = {
            products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };

        // Cache for 5 minutes
        responseCacheUtils.set(cacheKey, result, 300);

        res.status(200).send(result);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/active/all', async (req, res) => {
    try {
        const cacheKey = 'active_products_simple';
        const cached = responseCacheUtils.get(cacheKey);

        if (cached) {
            return res.status(200).send(cached);
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            Product.find({ isActive: true })
                .select('name images actualPrice originalPrice stock etat description specifications warranty isActive statistics') // ← ADD statistics HERE
                .populate('categoryId', 'name')
                .populate('brandId', 'name')
                .populate('sortId', 'name')
                .skip(skip)
                .limit(limit)
                .lean(),
            Product.countDocuments({ isActive: true })
        ]);

        const result = {
            products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };

        // Cache for 5 minutes
        responseCacheUtils.set(cacheKey, result, 300);

        res.status(200).send(result);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/inactive/all', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const [products, total] = await Promise.all([
            Product.find({ isActive: false })
                .select('name images actualPrice originalPrice stock description specifications warranty isActive statistics etat') // ← ADD statistics HERE
                .populate('categoryId', 'name')
                .populate('brandId', 'name')
                .populate('sortId', 'name')
                .skip(skip)
                .limit(limit)
                .lean(),
            Product.countDocuments({ isActive: false })
        ]);

        res.status(200).send({
            products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        res.status(400).send(err);
    }
});
// Get products by category name with populated data
router.get('/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;

        // Find category by name
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });
        if (!category) {
            return res.status(404).send('Category not found');
        }

        // Find products in this category with populated data
        let products = await Product.find({
            categoryId: category._id,
        })
            .populate('categoryId', 'name')
            .populate('brandId', 'name')
            .populate('sortId', 'name');

        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Similarly update the active products route
router.get('/active/full/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let products = await Product.find({
            categoryId: category._id,
            isActive: true
        })
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });

        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
// Similarly update the active products route
router.get('/active/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let products = await Product.find({
            categoryId: category._id,
            isActive: true
        })
            .populate('categoryId', 'name')
            .populate('brandId', 'name')
            .populate('sortId', 'name');

        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/inactive/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let products = await Product.find({
            categoryId: category._id,
            isActive: false
        })
            .populate('categoryId', 'name')
            .populate('brandId', 'name')
            .populate('sortId', 'name');

        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/active/all/:categoryName/:sortId', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const sortId = req.params.sortId;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });
        // const sort = await Sort.findOne({
        //     name: new RegExp(`^${sortId}$`, 'i')
        // });
        if (!category) {
            return res.status(404).send('Category not found');
        }
        let products = await Product.find({
            categoryId: category._id,
            sortId: sortId,
            isActive: true
        })
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });

        res.status(200).send(products);
    }
    catch (err) {
        res.status(400).send(err);
    }
});
router.get('/active/filter/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const { brandId, minPrice, maxPrice } = req.query;

        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let query = {
            categoryId: category._id,
            isActive: true
        };

        if (brandId) {
            query.brandId = brandId;
        }

        if (minPrice || maxPrice) {
            query.actualPrice = {};
            if (minPrice) {
                query.actualPrice.$gte = Number(minPrice);
            }
            if (maxPrice) {
                query.actualPrice.$lte = Number(maxPrice);
            }
        }

        let products = await Product.find(query)
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });


        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
// Search all active products
router.get('/active/search', async (req, res) => {
    try {
        const searchTerm = req.query.q;

        if (!searchTerm) {
            return res.status(400).send('Search term is required');
        }

        let products = await Product.find({
            isActive: true,
            name: { $regex: searchTerm, $options: 'i' }
        })
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });


        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Search products by category
router.get('/active/search/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const searchTerm = req.query.q;

        if (!searchTerm) {
            return res.status(400).send('Search term is required');
        }

        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let products = await Product.find({
            categoryId: category._id,
            isActive: true,
            name: { $regex: searchTerm, $options: 'i' }
        })
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });


        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/getbyid/:productId', async (req, res) => {
    try {
        let productId = req.params.productId;
        let matchedProduct = await Product.findById(productId)
            .populate('categoryId', 'name')
            .populate('brandId', 'name')
            ;
        res.status(200).send(matchedProduct);
    }
    catch (err) {
        res.status(400).send(err);
    }
});
// Get 10 most recent active products
router.get('/active/recent', async (req, res) => {
    try {
        let products = await Product.find({
            isActive: true
        })
            .sort({ createdAt: -1 }) // Sort by creation date, newest first
            .limit(10)
            .populate({
                path: 'categoryId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'brandId',
                select: 'name isActive',
                match: { isActive: true }
            })
            .populate({
                path: 'sortId',
                select: 'name isActive',
                match: { isActive: true }
            });

        // Filter out products where category or brand is inactive
        products = products.filter(product => {
            // Category and Brand must be active
            if (!product.categoryId || !product.brandId) {
                return false;
            }

            // For sortId: if it was populated but is null, it means it's inactive
            // This is a limitation - we can't distinguish between "not set" and "inactive"
            // So we'll keep products where sortId is either undefined or has a value
            if (product.sortId === null) {
                return false;
            }

            return true;
        });


        res.status(200).send(products);
    } catch (err) {
        res.status(400).send(err);
    }
});
// Add this BEFORE module.exports at the end of the file
router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const mongoose = require('mongoose');

        // Validate MongoDB ObjectId format
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID format"
            });
        }

        // Find and delete the product
        const deletedProduct = await Product.findByIdAndDelete(id);

        // Check if product was found
        if (!deletedProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // ✅ CRITICAL: Clear all caches after deletion
        responseCacheUtils.clearAll();

        // Clear cache headers to prevent browser caching
        res.set({
            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
            'Pragma': 'no-cache',
            'Expires': '0'
        });

        // Send success response
        res.status(200).json({
            success: true,
            message: "Product deleted successfully",
            deletedProductId: id
        });

    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({
            success: false,
            message: "Error deleting product",
            error: error.message
        });
    }
});
router.put('/update/:id', verifyToken, productUpload.array('images', 10), compressUploadedImages, async (req, res) => {
    try {
        let id = req.params.id;
        let data = req.body;

        // Get the existing product first
        const existingProduct = await Product.findById(id);
        if (!existingProduct) {
            return res.status(404).send({ message: 'Product not found' });
        }

        // Create an array to track which positions were deleted
        const deletedPositions = [];
        let updatedImages = [...existingProduct.images];

        if (data.imagesToDelete) {
            const filenamesToDelete = JSON.parse(data.imagesToDelete);

            // Track which positions are being deleted
            filenamesToDelete.forEach(filename => {
                const position = updatedImages.indexOf(filename);
                if (position !== -1) {
                    deletedPositions.push(position);

                    // Delete the physical file
                    const fs = require('fs');
                    const path = require('path');
                    const filePath = path.join(__dirname, '../uploads/product/images', filename);

                    try {
                        if (fs.existsSync(filePath)) {
                            fs.unlinkSync(filePath);
                        }
                    } catch (err) {
                        console.error('Failed to delete file:', filename, err);
                    }

                    // Set to null instead of removing (maintains positions)
                    updatedImages[position] = null;
                }
            });

            delete data.imagesToDelete;
        }

        // Handle new image uploads - intelligently place them
        if (req.files && req.files.length > 0) {
            const newImages = req.files.map(file => file.filename);

            // Sort deleted positions to fill them in order
            deletedPositions.sort((a, b) => a - b);

            let newImageIndex = 0;

            // First, fill in the deleted positions with new images
            deletedPositions.forEach(position => {
                if (newImageIndex < newImages.length) {
                    updatedImages[position] = newImages[newImageIndex];
                    newImageIndex++;
                }
            });

            // If there are remaining new images, append them to the end
            while (newImageIndex < newImages.length) {
                updatedImages.push(newImages[newImageIndex]);
                newImageIndex++;
            }
        }

        // Filter out null values from the images array
        updatedImages = updatedImages.filter(img => img !== null && img !== undefined && img !== '');

        // Validate: must have at least one image
        if (updatedImages.length === 0) {
            return res.status(400).send({
                message: 'At least one image is required. Cannot update product without any images.'
            });
        }

        // Set the final images array
        data.images = updatedImages;

        // Update the product
        let updatedProduct = await Product.findByIdAndUpdate(
            id,
            data,
            { new: true, runValidators: true }
        );

        // Clear caches
        responseCacheUtils.clearAll();

        res.status(200).send(updatedProduct);
    } catch (err) {
        console.error('Update error:', err);
        res.status(400).send(err);
    }
});

// Track product view (ASYNC - non-blocking)
router.post('/track/view/:productId', async (req, res) => {
    try {
        const productId = req.params.productId;

        // Get user's IP address with multiple fallbacks
        const ipAddress = req.ip ||
            req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            req.connection?.socket?.remoteAddress;

        // Immediately increment view count and respond
        await Product.findByIdAndUpdate(
            productId,
            { $inc: { 'statistics.view': 1 } }
        );

        // Send immediate response
        res.status(200).send({ success: true });

        // Track location asynchronously (fire-and-forget)
        trackLocationAsync(productId, ipAddress).catch(err =>
            console.error('Async location tracking failed:', err)
        );
    } catch (err) {
        console.error('Error tracking view:', err);
        res.status(400).send({ error: err.message });
    }
});

// Track buy button click
router.post('/track/buy/:productId', async (req, res) => {
    try {
        const productId = req.params.productId;
        await Product.findByIdAndUpdate(
            productId,
            {
                $inc: { 'statistics.buy_clicks': 1 },
                $push: { 'statistics_history.buy_clicks': { timestamp: new Date() } }
            }
        );
        res.status(200).send({ success: true });
    } catch (err) {
        res.status(400).send(err);
    }
});

// Track add to cart
router.post('/track/cart/:productId', async (req, res) => {
    try {
        const productId = req.params.productId;
        await Product.findByIdAndUpdate(
            productId,
            {
                $inc: { 'statistics.cart_additions': 0.5 },
                $push: { 'statistics_history.cart_additions': { timestamp: new Date() } }
            }
        );
        res.status(200).send({ success: true });
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get statistics for a product
router.get('/statistics/:productId', async (req, res) => {
    try {
        const product = await Product.findById(req.params.productId)
            .select('statistics name');
        res.status(200).send(product);
    } catch (err) {
        res.status(400).send(err);
    }
});
// Get total statistics for entire store
router.get('/statistics/total/all', async (req, res) => {
    try {
        const result = await Product.aggregate([
            {
                $group: {
                    _id: null,
                    totalViews: { $sum: '$statistics.view' },
                    totalBuyClicks: { $sum: '$statistics.buy_clicks' },
                    totalCartAdditions: { $sum: '$statistics.cart_additions' },
                    totalProducts: { $count: {} },
                    totalActivatedProducts: {
                        $sum: {
                            $cond: [{ $eq: ['$isActive', true] }, 1, 0]
                        }
                    },
                }
            }
        ]);

        // If no products, return zeros
        if (result.length === 0) {
            return res.status(200).send({
                totalViews: 0,
                totalBuyClicks: 0,
                totalCartAdditions: 0,
                totalProducts: 0,
                totalActivatedProducts: 0
            });
        }

        res.status(200).send(result[0]);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get top performing products
router.get('/statistics/top/view/products', async (req, res) => {
    try {
        const topProducts = await Product.find()
            .select('name statistics images actualPrice')
            .sort({ 'statistics.view': -1 })
            .limit(5);

        res.status(200).send(topProducts);
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/statistics/top/buy_clicks/products', async (req, res) => {
    try {
        const topProducts = await Product.find()
            .select('name statistics images actualPrice')
            .sort({ 'statistics.buy_clicks': -1 })
            .limit(5);

        res.status(200).send(topProducts);
    } catch (err) {
        res.status(400).send(err);
    }
});
router.get('/statistics/top/cart_additions/products', async (req, res) => {
    try {
        const topProducts = await Product.find()
            .select('name statistics images actualPrice')
            .sort({ 'statistics.cart_additions': -1 })
            .limit(5);

        res.status(200).send(topProducts);
    } catch (err) {
        res.status(400).send(err);
    }
});
// Get views over time - FIXED VERSION
router.get('/statistics/history/views-over-time', async (req, res) => {
    try {
        const daysAgo = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysAgo);

        const result = await Product.aggregate([
            // First, filter products that have views history
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$statistics_history.views.timestamp"
                        }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    date: '$_id',
                    count: 1
                }
            }
        ]);

        // Return empty array if no data instead of error
        res.status(200).send(result);
    } catch (err) {
        console.error('Error in views-over-time:', err);
        res.status(500).send({ error: err.message });
    }
});

// Get buy clicks over time - FIXED VERSION
router.get('/statistics/history/buy-clicks-over-time', async (req, res) => {
    try {
        const daysAgo = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysAgo);

        const result = await Product.aggregate([
            {
                $match: {
                    'statistics_history.buy_clicks': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.buy_clicks' },
            {
                $match: {
                    'statistics_history.buy_clicks.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$statistics_history.buy_clicks.timestamp"
                        }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    date: '$_id',
                    count: 1
                }
            }
        ]);

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in buy-clicks-over-time:', err);
        res.status(500).send({ error: err.message });
    }
});

// Get cart additions over time - FIXED VERSION
router.get('/statistics/history/cart-additions-over-time', async (req, res) => {
    try {
        const daysAgo = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysAgo);

        const result = await Product.aggregate([
            {
                $match: {
                    'statistics_history.cart_additions': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.cart_additions' },
            {
                $match: {
                    'statistics_history.cart_additions.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$statistics_history.cart_additions.timestamp"
                        }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    date: '$_id',
                    count: 1
                }
            }
        ]);

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in cart-additions-over-time:', err);
        res.status(500).send({ error: err.message });
    }
});

// Get conversion rate over time - FIXED VERSION
router.get('/statistics/history/conversion-over-time', async (req, res) => {
    try {
        const daysAgo = parseInt(req.query.days) || 30;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysAgo);

        // Get views by date
        const views = await Product.aggregate([
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$statistics_history.views.timestamp"
                        }
                    },
                    views: { $sum: 1 }
                }
            }
        ]);

        // Get buy clicks by date
        const buyClicks = await Product.aggregate([
            {
                $match: {
                    'statistics_history.buy_clicks': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.buy_clicks' },
            {
                $match: {
                    'statistics_history.buy_clicks.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$statistics_history.buy_clicks.timestamp"
                        }
                    },
                    buyClicks: { $sum: 1 }
                }
            }
        ]);

        // Merge and calculate conversion rate
        const dateMap = {};

        views.forEach(v => {
            dateMap[v._id] = { date: v._id, views: v.views, buyClicks: 0 };
        });

        buyClicks.forEach(b => {
            if (dateMap[b._id]) {
                dateMap[b._id].buyClicks = b.buyClicks;
            } else {
                dateMap[b._id] = { date: b._id, views: 0, buyClicks: b.buyClicks };
            }
        });

        const result = Object.values(dateMap).map(d => ({
            date: d.date,
            views: d.views,
            buyClicks: d.buyClicks,
            conversionRate: d.views > 0 ? ((d.buyClicks / d.views) * 100).toFixed(2) : 0
        })).sort((a, b) => a.date.localeCompare(b.date));

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in conversion-over-time:', err);
        res.status(500).send({ error: err.message });
    }
});

// Get monthly performance - FIXED VERSION
router.get('/statistics/history/monthly-performance', async (req, res) => {
    try {
        const monthsAgo = parseInt(req.query.months) || 6;
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - monthsAgo);

        // Get views by month
        const views = await Product.aggregate([
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m",
                            date: "$statistics_history.views.timestamp"
                        }
                    },
                    views: { $sum: 1 }
                }
            }
        ]);

        // Get buy clicks by month
        const buyClicks = await Product.aggregate([
            {
                $match: {
                    'statistics_history.buy_clicks': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.buy_clicks' },
            {
                $match: {
                    'statistics_history.buy_clicks.timestamp': { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m",
                            date: "$statistics_history.buy_clicks.timestamp"
                        }
                    },
                    buyClicks: { $sum: 1 }
                }
            }
        ]);

        // Merge data
        const monthMap = {};

        views.forEach(v => {
            monthMap[v._id] = { month: v._id, views: v.views, buyClicks: 0 };
        });

        buyClicks.forEach(b => {
            if (monthMap[b._id]) {
                monthMap[b._id].buyClicks = b.buyClicks;
            } else {
                monthMap[b._id] = { month: b._id, views: 0, buyClicks: b.buyClicks };
            }
        });

        const result = Object.values(monthMap).map(d => ({
            month: d.month,
            views: d.views,
            buyClicks: d.buyClicks,
            conversionRate: d.views > 0 ? ((d.buyClicks / d.views) * 100).toFixed(2) : '0.00'
        })).sort((a, b) => a.month.localeCompare(b.month));

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in monthly-performance:', err);
        res.status(500).send({ error: err.message });
    }
});
router.get('/statistics/location/views-by-country', async (req, res) => {
    try {
        const result = await Product.aggregate([
            // First check if views array exists and is not empty
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            // Filter out entries without country data
            {
                $match: {
                    'statistics_history.views.country': { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: '$statistics_history.views.country',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 },
            {
                $project: {
                    _id: 0,
                    country: '$_id',
                    views: '$count'
                }
            }
        ]);

        // Return empty array if no data
        res.status(200).send(result);
    } catch (err) {
        console.error('Error in views-by-country:', err);
        res.status(200).send([]); // Return empty array instead of error
    }
});

// Get views by city
router.get('/statistics/location/views-by-city', async (req, res) => {
    try {
        const result = await Product.aggregate([
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.city': { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: {
                        city: '$statistics_history.views.city',
                        country: '$statistics_history.views.country',
                        quartier: '$statistics_history.views.quartier'  // ← NEW: Add this
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 },
            {
                $project: {
                    _id: 0,
                    city: '$_id.city',
                    country: '$_id.country',
                    quartier: '$_id.quartier',  // ← NEW: Add this
                    views: '$count'
                }
            }
        ]);

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in views-by-city:', err);
        res.status(200).send([]);
    }
});

// Get geographic coordinates for map visualization - FIXED
router.get('/statistics/location/views-map-data', async (req, res) => {
    try {
        const result = await Product.aggregate([
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.latitude': { $exists: true, $ne: null },
                    'statistics_history.views.longitude': { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: {
                        city: '$statistics_history.views.city',
                        lat: '$statistics_history.views.latitude',
                        lng: '$statistics_history.views.longitude'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    _id: 0,
                    city: '$_id.city',
                    latitude: '$_id.lat',
                    longitude: '$_id.lng',
                    views: '$count'
                }
            }
        ]);

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in views-map-data:', err);
        res.status(200).send([]); // Return empty array instead of error
    }
});
// Get views by Morocco cities and quartiers
router.get('/statistics/location/morocco-details', async (req, res) => {
    try {
        const result = await Product.aggregate([
            {
                $match: {
                    'statistics_history.views': { $exists: true, $ne: [] }
                }
            },
            { $unwind: '$statistics_history.views' },
            {
                $match: {
                    'statistics_history.views.country': 'Morocco',
                    'statistics_history.views.city': { $exists: true, $ne: null }
                }
            },
            {
                $group: {
                    _id: {
                        city: '$statistics_history.views.city',
                        quartier: '$statistics_history.views.quartier',
                        latitude: '$statistics_history.views.latitude',
                        longitude: '$statistics_history.views.longitude'
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            {
                $project: {
                    _id: 0,
                    city: '$_id.city',
                    quartier: '$_id.quartier',
                    latitude: '$_id.latitude',
                    longitude: '$_id.longitude',
                    views: '$count'
                }
            }
        ]);

        res.status(200).send(result);
    } catch (err) {
        console.error('Error in morocco-details:', err);
        res.status(200).send([]);
    }
});
// Validate cart products
router.post('/validate-cart', async (req, res) => {
    try {
        const { productIds } = req.body;

        if (!productIds || !Array.isArray(productIds)) {
            return res.status(400).send('Invalid product IDs');
        }

        // Find products that are active
        let products = await Product.find({
            _id: { $in: productIds },
            isActive: true
        })
            .populate('categoryId', 'name isActive')
            .populate('brandId', 'name isActive')
            .populate('sortId', 'name isActive');

        const validProducts = products.filter(product => {
            // Check Category
            if (!product.categoryId || !product.categoryId.isActive) return false;

            // Check Brand
            if (!product.brandId || !product.brandId.isActive) return false;

            // Check Sort (only if it exists on the product)
            if (product.sortId && !product.sortId.isActive) return false;

            return true;
        });

        res.status(200).send(validProducts);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/active/full/discounted', async (req, res) => {
    try {
        const cacheKey = 'active_products_discounted';
        const cached = responseCacheUtils.get(cacheKey);

        if (cached) {
            return res.status(200).send(cached);
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;

        // Start with the base pipeline for active products
        const pipeline = buildActiveProductsPipeline();

        // Add the discount filter: actualPrice < originalPrice
        pipeline.push({
            $match: {
                $expr: { $lt: ["$actualPrice", "$originalPrice"] }
            }
        });

        const paginatedPipeline = addPagination(pipeline, page, limit);

        const [products, totalResult] = await Promise.all([
            Product.aggregate(paginatedPipeline),
            Product.aggregate([...pipeline, { $count: 'total' }])
        ]);

        const total = totalResult[0]?.total || 0;
        const result = {
            products,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };

        // Cache for 5 minutes
        responseCacheUtils.set(cacheKey, result, 300);

        res.status(200).send(result);
    } catch (err) {
        res.status(400).send(err);
    }
});

module.exports = router;