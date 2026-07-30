const express = require('express');
const router = express.Router();
const Offre = require('../models/Offre');

router.post('/create', async (req, res) => {
    try{
        let data = req.body;
        let offre = new Offre(data);
        let savedOffre = await offre.save();
        res.status(200).send(savedOffre);
    }
    catch(err){
        res.status(400).send(err);
    }
});
router.get('/all', async (req, res) => {
    try{
        let offres = await Offre.find()
            .populate('productId', 'name');
        res.status(200).send(offres);
    }
    catch(err){
        res.status(400).send(err);
    }
});
router.get('/:tagName', async (req, res) => {
    try{
        let tagName = req.params.tagName;
        let offres = await Offre.find({
            tag: tagName,
        })
            .populate({
                path: 'productId',
                match: { isActive: true },
                select: '_id categoryId name images originalPrice actualPrice',
                populate: { //populate inside populate
                    path: 'categoryId',
                    select: 'name'
                }
            });
        res.status(200).send(offres);
    }
    catch(err){
        res.status(400).send(err);
    }
});
router.put('/update/:id', async (req, res) => {
    try{
        let id = req.params.id;
        let newData = req.body;
        let updatedOffre= await Offre.findByIdAndUpdate(id,newData);
        res.status(200).send(updatedOffre);
    }
    catch(err){
        res.status(400).send(err);
    }
});

module.exports = router;