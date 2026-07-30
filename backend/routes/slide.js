const express = require('express');
const router = express.Router();
const Slide = require('../models/Slide');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const verifyToken = require('../middleware/auth');

const mystorage = multer.diskStorage({
    destination: './uploads/slides/images',
    filename: (req, file, redirect) => {
        let date = Date.now();
        let fln = date + '.' + file.mimetype.split('/')[1];
        redirect(null, fln);
        // Store on req object to avoid race condition with global variable
        req.uploadedFilename = fln;
    }
});
const upload = multer({ storage: mystorage });

router.post('/create', verifyToken, upload.any('image'), async (req, res) => {
    try {
        let data = req.body;
        let slide = new Slide(data);
        slide.image = req.uploadedFilename || '';
        let savedSlide = await slide.save();
        res.status(200).send(savedSlide);
    } catch (err) {
        res.status(500).send(err);
    }
});

router.get('/all', async (req, res) => {
    try {
        let slides = await Slide.find();
        res.status(200).send(slides);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/all/desktop', async (req, res) => {
    try {
        let desktopSlides = await Slide.find({ 'isMobile': false });
        res.status(200).send(desktopSlides);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/all/mobile', async (req, res) => {
    try {
        let mobileSlides = await Slide.find({ 'isMobile': true });
        res.status(200).send(mobileSlides);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.get('/activatedSlides', async (req, res) => {
    try {
        let slides = await Slide.find({ isActive: true });
        res.status(200).send(slides);
    } catch (err) {
        res.status(400).send(err);
    }
});

router.put('/update/:id', verifyToken, upload.any('image'), async (req, res) => {
    try {
        const slideId = req.params.id;
        let data = req.body;

        // If a new image is uploaded, update it
        if (req.uploadedFilename) {
            data.image = req.uploadedFilename;
        }

        const updatedSlide = await Slide.findByIdAndUpdate(
            slideId,
            data,
            { new: true }
        );

        if (!updatedSlide) {
            return res.status(404).send({ message: 'Slide not found' });
        }

        res.status(200).send(updatedSlide);
    } catch (err) {
        res.status(500).send(err);
    }
});

router.delete('/delete/:id', verifyToken, async (req, res) => {
    try {
        const slideId = req.params.id;

        const slide = await Slide.findById(slideId);
        if (!slide) {
            return res.status(404).send({ message: 'Slide not found' });
        }

        // Delete image from disk if exists
        if (slide.image) {
            const imagePath = path.join(
                __dirname,
                '../uploads/slides/images',
                slide.image
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await Slide.findByIdAndDelete(slideId);

        res.status(200).send({ message: 'Slide deleted successfully' });
    } catch (err) {
        res.status(500).send(err);
    }
});

module.exports = router;