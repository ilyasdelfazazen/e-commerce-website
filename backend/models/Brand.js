const mongoose = require('mongoose');

const brandSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  icon: {
    type: String,
    required: true
  },
}, {
  timestamps: true
});

// Index for frequently queried fields
brandSchema.index({ categoryId: 1, isActive: 1 });
brandSchema.index({ name: 1 });
brandSchema.index({ isActive: 1 });

module.exports = mongoose.model('Brand', brandSchema);