const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const verifyToken = require('../middleware/auth');

const mystorage = multer.diskStorage({
    destination: './uploads/admin/images',
    filename: (req, file, redirect) => {
        let date = Date.now();
        let fln = date + '.' + file.mimetype.split('/')[1];
        redirect(null, fln);
        // Store on req to avoid global variable race condition
        req.uploadedFilename = fln;
    }
});
const upload = multer({ storage: mystorage });

// Register new admin
router.post('/register', verifyToken, upload.any('image'), async (req, res) => {
    try {
        let data = req.body;
        const filename = req.uploadedFilename || '';

        // Validate required fields
        if (!data.username) {
            return res.status(400).send({ message: 'Username is required' });
        }

        if (!data.password) {
            return res.status(400).send({ message: 'Password is required' });
        }

        if (data.password.length < 6) {
            return res.status(400).send({ message: 'Password must be at least 6 characters' });
        }

        // Check if username already exists
        const existingAdmin = await Admin.findOne({ username: data.username });
        if (existingAdmin) {
            return res.status(400).send({ message: 'Username already exists' });
        }

        let admin = new Admin(data);

        // Handle image upload
        if (filename) {
            admin.image = filename;
        }

        // Encrypt password
        const salt = bcrypt.genSaltSync(10);
        admin.password = bcrypt.hashSync(data.password, salt);

        let savedAdmin = await admin.save();

        // Remove password from response
        savedAdmin = savedAdmin.toObject();
        delete savedAdmin.password;

        res.status(200).send(savedAdmin);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const admin = await Admin.findOne({ username });

        // Generic error message
        const genericError = { message: "Invalid username or password" };

        if (!admin) {
            // Delay response slightly to mitigate timing attacks (optional)
            return res.status(401).json(genericError);
        }

        // 1. Check if account is ALREADY locked
        // We use new Date() to ensure we are comparing timestamps correctly
        if (admin.lockUntil && new Date(admin.lockUntil) > Date.now()) {
            const remainingTime = Math.ceil((new Date(admin.lockUntil) - Date.now()) / 60000);
            return res.status(423).json({
                message: `Account is locked. Please try again in ${remainingTime} minutes.`,
                minutes: remainingTime > 0 ? remainingTime : 1 // Ensure we never send 0 or negative
            });
        }

        const valid = bcrypt.compareSync(password, admin.password);
        if (!valid) {
            // Increment failed attempts
            admin.failedLoginAttempts += 1;

            // Check if this specific failure should trigger the lock
            if (admin.failedLoginAttempts >= 5) {
                const lockTime = 10; // minutes
                admin.lockUntil = Date.now() + lockTime * 60 * 1000;
                await admin.save();

                // FIX: Return 423 immediately if they just got locked, rather than 401
                return res.status(423).json({
                    message: `Account is locked. Please try again in ${lockTime} minutes.`,
                    minutes: lockTime
                });
            }

            await admin.save();
            return res.status(401).json(genericError);
        }

        // Login successful - reset counters
        admin.failedLoginAttempts = 0;
        admin.lockUntil = null;
        await admin.save();

        const payload = {
            _id: admin._id,
            username: admin.username
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRE
        });

        return res.json({ token });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
});

// Get all admins
router.get('/all', async (req, res) => {
    try {
        let admins = await Admin.find().select('-password');
        res.status(200).send(admins);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Get admin by ID
router.get('/getbyid/:id', async (req, res) => {
    try {
        let id = req.params.id;
        let admin = await Admin.findById(id).select('-password');
        res.status(200).send(admin);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Update admin
router.put('/update/:id', verifyToken, upload.any('image'), async (req, res) => {
    try {
        let id = req.params.id;
        let data = req.body;
        const filename = req.uploadedFilename || '';

        let existingAdmin = await Admin.findById(id);
        if (!existingAdmin) {
            return res.status(404).send({ message: 'Admin not found' });
        }

        if (data.username && data.username !== existingAdmin.username) {
            const duplicateAdmin = await Admin.findOne({ username: data.username });
            if (duplicateAdmin) {
                return res.status(400).send({ message: 'Username already exists' });
            }
        }

        let updateData = {
            username: data.username || existingAdmin.username
        };

        if (data.password) {
            if (data.password.length < 6) {
                return res.status(400).send({ message: 'Password must be at least 6 characters' });
            }
            const salt = bcrypt.genSaltSync(10);
            updateData.password = bcrypt.hashSync(data.password, salt);
        }

        if (filename) {
            updateData.image = filename;
        }

        let updatedAdmin = await Admin.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).send(updatedAdmin);
    } catch (err) {
        res.status(400).send(err);
    }
});

// Delete admin
router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        let id = req.params.id;
        let admin = await Admin.findById(id);
        if (!admin) {
            return res.status(404).send({ message: 'Admin not found' });
        }
        let deletedAdmin = await Admin.findByIdAndDelete(id);
        res.status(200).send({
            message: 'Admin deleted successfully',
            admin: {
                _id: deletedAdmin._id,
                username: deletedAdmin.username
            }
        });
    } catch (err) {
        res.status(400).send(err);
    }
});

module.exports = router;