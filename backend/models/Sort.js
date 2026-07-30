const mongoose = require('mongoose');
const sortSchema = new mongoose.Schema({
    name: {
        fr: { type: String, required: true },
        en: { type: String },
        ar: { type: String }
    },
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
    },
    isActive: {
        type: Boolean,
        default: true,
        required: true,
    },
    icon: {
        type: String,
        required: false,
    }
}, {
    timestamps: true
}
);

// Index for frequently queried fields
sortSchema.index({ categoryId: 1, isActive: 1 });
sortSchema.index({ 'name.fr': 1 });
sortSchema.index({ isActive: 1 });

module.exports = mongoose.model('Sort', sortSchema);