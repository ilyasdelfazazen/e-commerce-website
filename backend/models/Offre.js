const mongoose = require('mongoose');
const offreSchema = new mongoose.Schema({
    tag: {
        type: String,
        required: true,
        enum: ['Bundle_Offers', 'Day_Deal', 'Big_Save']
    },
    productId: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    }]
}, { timestamps: true });
module.exports = mongoose.model('Offer', offreSchema);