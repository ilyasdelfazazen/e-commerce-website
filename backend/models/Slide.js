const mongoose = require('mongoose');
const slideSchema = new mongoose.Schema({
    image: {
        type: String,
        required:true
    },
    isMobile:{
        type: Boolean,
        required: true,
    },
    isActive:{
        type: Boolean,
        required:true
    }
}, {
    timestamps: true,
    }
);
module.exports = mongoose.model('slide',slideSchema);