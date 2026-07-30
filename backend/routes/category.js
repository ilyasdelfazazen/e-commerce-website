const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const Brand = require('../models/Brand');
const Sort = require('../models/Sort');
const verifyToken = require('../middleware/auth');

// Get all categories
router.get('/all', async (req, res) => {
    try {
        let categories = await Category.find();
        res.status(200).send(categories);
    }
    catch (err) {
        res.status(400).send(err);
    }
});

// Get active categories only
router.get('/active/all', async (req, res) => {
    try {
        let categories = await Category.find({
            isActive: true,
        });
        res.status(200).send(categories);
    }
    catch (err) {
        res.status(400).send(err);
    }
});

// Get category by ID
router.get('/getbyid/:id', async (req, res) => {
    try {
        let id = req.params.id;
        let matchedCategory = await Category.findById(id);
        res.status(200).send(matchedCategory);
    }
    catch (err) {
        res.status(400).send(err);
    }
});

// Create new category
router.post('/create', verifyToken, async (req, res) => {
    try {
        let data = req.body;

        // Validate multilingual name structure
        if (!data.name || !data.name.fr) {
            return res.status(400).send({ error: 'French name (name.fr) is required' });
        }

        // Validate icon
        if (!data.icon) {
            return res.status(400).send({ error: 'Icon is required' });
        }

        let category = new Category(data);
        let savedCategory = await category.save();
        res.status(200).send(savedCategory);
    }
    catch (err) {
        // Handle duplicate key error
        if (err.code === 11000) {
            return res.status(400).send({
                error: 'A category with this French name already exists'
            });
        }
        res.status(500).send(err);
    }
});

// Delete category with cascade delete of products
router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;

        // Delete all associated data in parallel for better performance
        const [deleteProductsResult, deleteBrandsResult, deleteSortsResult, deletedCategory] = await Promise.all([
            Product.deleteMany({ categoryId: id }),
            Brand.deleteMany({ categoryId: id }),
            Sort.deleteMany({ categoryId: id }),
            Category.findByIdAndDelete(id)
        ]);

        res.status(200).send({
            category: deletedCategory,
            deletedProductsCount: deleteProductsResult.deletedCount,
            deletedBrandsCount: deleteBrandsResult.deletedCount,
            deletedSortsCount: deleteSortsResult.deletedCount
        });
    }
    catch (err) {
        res.status(400).send(err);
    }
});

// Update category
router.put('/update/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;
        let newData = req.body;

        // Validate if updating name
        if (newData.name && !newData.name.fr) {
            return res.status(400).send({ error: 'French name (name.fr) is required' });
        }

        // Validate if updating icon
        if (newData.icon !== undefined && !newData.icon) {
            return res.status(400).send({ error: 'Icon is required' });
        }

        let updatedCategory = await Category.findByIdAndUpdate(id, newData, {
            new: true,
            runValidators: true
        });

        if (!updatedCategory) {
            return res.status(404).send({ error: 'Category not found' });
        }

        res.status(200).send(updatedCategory);
    }
    catch (err) {
        // Handle duplicate key error
        if (err.code === 11000) {
            return res.status(400).send({
                error: 'A category with this French name already exists'
            });
        }
        res.status(400).send(err);
    }
});

module.exports = router;