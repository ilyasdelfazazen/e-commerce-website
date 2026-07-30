const express = require('express');
const router = express.Router();
const Brand = require('../models/Brand');
const Category = require('../models/Category');
const Product = require('../models/Product');
const verifyToken = require('../middleware/auth');

const multer = require('multer');
const mystorage = multer.diskStorage({
    destination: './uploads/brands/icons',
    filename: (req, file, redirect) => {
        let date = Date.now();
        let fln = date + '.' + file.mimetype.split('/')[1];
        redirect(null, fln);
        // Store on req to avoid global variable race condition
        req.uploadedFilename = fln;
    }
});
const upload = multer({ storage: mystorage });

// Get all brands
router.get('/all', async (req, res) => {
    try {
        let brands = await Brand.find()
            .populate('categoryId', 'name');
        res.status(200).send(brands);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all brands by category name
router.get('/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let brands = await Brand.find({
            categoryId: category._id,
        }).populate('categoryId', 'name');

        res.status(200).send(brands);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get active brands by category name
router.get('/active/all/:categoryName', async (req, res) => {
    try {
        const categoryName = req.params.categoryName;
        const category = await Category.findOne({
            'name.fr': new RegExp(`^${categoryName}$`, 'i')
        });

        if (!category) {
            return res.status(404).send('Category not found');
        }

        let brands = await Brand.find({
            categoryId: category._id,
            isActive: true
        }).populate('categoryId', 'name');

        res.status(200).send(brands);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all active brands
router.get('/active/all', async (req, res) => {
    try {
        let brands = await Brand.find({ isActive: true })
            .populate('categoryId', 'name');
        res.status(200).send(brands);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get brand by ID
router.get('/getbyid/:id', async (req, res) => {
    try {
        let id = req.params.id;
        let matchedBrand = await Brand.findById(id)
            .populate('categoryId', 'name');
        res.status(200).send(matchedBrand);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Create new brand
router.post('/create', verifyToken, upload.any('icon'), async (req, res) => {
    try {
        let data = req.body;
        const filename = req.uploadedFilename || '';

        // Validate name
        if (!data.name) {
            return res.status(400).send({ error: 'Brand name is required' });
        }

        // Validate categoryId
        if (!data.categoryId) {
            return res.status(400).send({ error: 'Category is required' });
        }

        // Validate icon upload
        if (!filename || filename.length === 0) {
            return res.status(400).send({ error: 'Brand logo/icon is required' });
        }

        const brandData = {
            name: data.name,
            categoryId: data.categoryId,
            isActive: data.isActive === 'true' || data.isActive === true,
            icon: filename
        };

        let brand = new Brand(brandData);
        let savedBrand = await brand.save();

        // Populate category details before sending response
        savedBrand = await Brand.findById(savedBrand._id).populate('categoryId', 'name');

        res.status(200).send(savedBrand);
    } catch (err) {
        res.status(500).send(err);
    }
});

// Update brand
router.put('/update/:id', verifyToken, upload.any('icon'), async (req, res) => {
    try {
        let id = req.params.id;
        let data = req.body;
        const filename = req.uploadedFilename || '';

        // Validate if updating name
        if (data.name !== undefined && !data.name) {
            return res.status(400).send({ error: 'Brand name is required' });
        }

        // Validate if updating categoryId
        if (data.categoryId !== undefined && !data.categoryId) {
            return res.status(400).send({ error: 'Category is required' });
        }

        const updateData = {
            name: data.name,
            categoryId: data.categoryId,
            isActive: data.isActive === 'true' || data.isActive === true
        };

        // Add icon to update data if a new file was uploaded
        if (filename && filename.length > 0) {
            updateData.icon = filename;
        }

        let updatedBrand = await Brand.findByIdAndUpdate(id, updateData, {
            new: true,
            runValidators: true
        }).populate('categoryId', 'name');

        if (!updatedBrand) {
            return res.status(404).send({ error: 'Brand not found' });
        }

        res.status(200).send(updatedBrand);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Delete brand with cascade delete of products
router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;

        // First, delete all products associated with this brand
        const deleteResult = await Product.deleteMany({ brandId: id });

        // Then delete the brand
        let deletedBrand = await Brand.findByIdAndDelete(id);

        res.status(200).send({
            brand: deletedBrand,
            deletedProductsCount: deleteResult.deletedCount
        });
    } catch (err) {
        res.status(400).send(err);
    }
});

module.exports = router;