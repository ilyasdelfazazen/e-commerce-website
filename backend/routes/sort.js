const express = require('express');
const router = express.Router();
const Sort = require('../models/Sort');
const Category = require('../models/Category');
const Product = require('../models/Product');
const verifyToken = require('../middleware/auth');

// Create new sort
router.post('/create', verifyToken, async (req, res) => {
    try {
        let data = req.body;

        // Validate multilingual name structure
        if (!data.name || !data.name.fr) {
            return res.status(400).send({ error: 'French name (name.fr) is required' });
        }

        // Validate categoryId
        if (!data.categoryId) {
            return res.status(400).send({ error: 'Category is required' });
        }

        let sort = new Sort(data);
        let savedSort = await sort.save();

        // Populate category details before sending response
        savedSort = await Sort.findById(savedSort._id).populate('categoryId', 'name');

        res.status(200).send(savedSort);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all sorts
router.get('/all', async (req, res) => {
    try {
        let sorts = await Sort.find()
            .populate('categoryId', 'name');
        res.status(200).send(sorts);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all sorts by category name
router.get('/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let sorts = await Sort.find({
            categoryId: category._id,
        }).populate('categoryId', 'name');

        res.status(200).send(sorts);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get active sorts by category name
router.get('/active/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let sorts = await Sort.find({
            categoryId: category._id,
            isActive: true,
        }).populate('categoryId', 'name');

        res.status(200).send(sorts);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all active sorts
router.get('/active/all', async (req, res) => {
    try {
        let sorts = await Sort.find({ isActive: true })
            .populate('categoryId', 'name');
        res.status(200).send(sorts);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get sort by ID
router.get('/getbyid/:id', async (req, res) => {
    try {
        let id = req.params.id;
        let matchedSort = await Sort.findById(id)
            .populate('categoryId', 'name');
        res.status(200).send(matchedSort);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Update sort
router.put('/update/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;
        let newData = req.body;

        // Validate if updating name
        if (newData.name && !newData.name.fr) {
            return res.status(400).send({ error: 'French name (name.fr) is required' });
        }

        // Validate if updating categoryId
        if (newData.categoryId !== undefined && !newData.categoryId) {
            return res.status(400).send({ error: 'Category is required' });
        }

        let updatedSort = await Sort.findByIdAndUpdate(id, newData, {
            new: true,
            runValidators: true
        }).populate('categoryId', 'name');

        if (!updatedSort) {
            return res.status(404).send({ error: 'Sort not found' });
        }

        res.status(200).send(updatedSort);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Delete sort with cascade delete of products
router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;

        // First, delete all products associated with this sort
        const deleteResult = await Product.deleteMany({ sortId: id });

        // Then delete the sort
        let deletedSort = await Sort.findByIdAndDelete(id);

        res.status(200).send({
            sort: deletedSort,
            deletedProductsCount: deleteResult.deletedCount
        });
    } catch (err) {
        res.status(400).send(err);
    }
});

module.exports = router;