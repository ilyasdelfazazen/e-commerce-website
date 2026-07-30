const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    fr: { type: String, required: true },
    en: { type: String },
    ar: { type: String }
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true,
  },
  icon: {
    type: String,
    required: true,
  }
}, {
  timestamps: true
});

// Index for frequently queried fields (unique index on fr name)
categorySchema.index({ 'name.fr': 1 }, { unique: true });
categorySchema.index({ 'name.en': 1 });
categorySchema.index({ 'name.ar': 1 });
categorySchema.index({ isActive: 1 });

module.exports = mongoose.model('Category', categorySchema);