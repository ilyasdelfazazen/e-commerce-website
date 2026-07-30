const express = require('express');
const router = express.Router();
const Website = require('../models/Website');
const multer = require('multer');
const verifyToken = require('../middleware/auth');

// Storage for logo
const logoStorage = multer.diskStorage({
    destination: './uploads/general/website-logo',
    filename: (req, file, redirect) => {
        let date = Date.now();
        let fln = date + '.' + file.mimetype.split('/')[1];
        redirect(null, fln);
    }
});

// Storage for icon
const iconStorage = multer.diskStorage({
    destination: './uploads/general/website-icon',
    filename: (req, file, redirect) => {
        let date = Date.now();
        let fln = date + '.' + file.mimetype.split('/')[1];
        redirect(null, fln);
    }
});

// Create separate upload instances
const uploadLogo = multer({ storage: logoStorage });
const uploadIcon = multer({ storage: iconStorage });

// Create upload middleware that handles both fields
const uploadFields = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            // Route to different folders based on field name
            if (file.fieldname === 'logo_website') {
                cb(null, './uploads/general/website-logo');
            } else if (file.fieldname === 'icon_website') {
                cb(null, './uploads/general/website-icon');
            } else {
                cb(null, './uploads/general');
            }
        },
        filename: (req, file, cb) => {
            let date = Date.now();
            let fln = date + '.' + file.mimetype.split('/')[1];
            cb(null, fln);
        }
    })
});

// Create endpoint - keep original for logo only
router.post('/create', verifyToken, uploadLogo.any('logo_website'), async (req, res) => {
    try {
        let data = req.body;
        let website = new Website(data);

        if (req.files && req.files.length > 0) {
            website.logo_website = req.files[0].filename;
        }

        let savedWebsite = await website.save();
        res.status(200).send(savedWebsite);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get all endpoint
router.get('/all', async (req, res) => {
    try {
        let website = await Website.findOne();
        res.status(200).send(website);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Update endpoint - handles both logo and icon
router.put('/update/', verifyToken, uploadFields.fields([
    { name: 'logo_website', maxCount: 1 },
    { name: 'icon_website', maxCount: 1 }
]), async (req, res) => {
    try {
        let data = req.body;

        // Handle uploaded files
        if (req.files) {
            // Handle logo
            if (req.files['logo_website'] && req.files['logo_website'].length > 0) {
                data.logo_website = req.files['logo_website'][0].filename;
            }

            // Handle icon
            if (req.files['icon_website'] && req.files['icon_website'].length > 0) {
                data.icon_website = req.files['icon_website'][0].filename;
            }
        }

        const updatedWebsite = await Website.findOneAndUpdate(
            {},
            data,
            { new: true, upsert: true }
        );

        res.status(200).send(updatedWebsite);
    } catch (err) {
        console.error('Update error:', err);
        res.status(400).send(err);
    }
});

// Get defaults endpoint
router.get('/defaults', async (req, res) => {
    try {
        const WebsiteModel = require('../models/Website');
        const defaults = WebsiteModel.schema.obj;

        const cleanDefaults = {};
        for (let key in defaults) {
            if (defaults[key].default !== undefined) {
                cleanDefaults[key] = defaults[key].default;
            }
        }

        res.status(200).send(cleanDefaults);
    } catch (err) {
        res.status(400).send(err);
    }
});

module.exports = router;