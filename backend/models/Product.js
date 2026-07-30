const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      // trim: true
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: true,
    },
    sortId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sort",
      required: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    etat: {
      fr: { type: String, required : true},
      en: { type: String},
      ar: { type: String},
    },
    images: [
      {
        type: String,
      },
    ],
    ///addidng translate options to description
    description: {
      fr: { type: String, required: true, unique: true },
      en: { type: String },
      ar: { type: String }
    },
    originalPrice: {
      type: Number,
      required: true,
    },
    actualPrice: {
      type: Number,
      // required: true
    },
    stock: {
      type: Number,
      default: 0,
      required: true,
    },

    warranty: {
      type: Number,
      default: 1,
    },
    specifications: {
      //commun
      processor: String,
      graphics: String,
      color: String,
      ram: String, //in GB
      storage: String, // in GB
      battery: String, // in mAh
      camera: String, //
      operatingSystem: String, //Windows , Andriod
      dateManufactured: Number, //2025
      connectivities: String, // e.g., ["Wi-Fi 6", "Bluetooth 5.3", "5G"]
      //PC
      keyboard: String, //AZERTY or QWERTY
      display: String,
      charger: String,
      alimentation: String,
      //Smartphone
      mainCamera: String, // e.g., ["12MP", "8MP ultrawide"]
      selfieCamera: String,
      //if needed
      size: String, //22 pouces
      weight: String, //10kg
      ports: String, // e.g., ["USB-C", "3.5mm jack"]
      frequency: String, //HZ
      wireless: String, //sans fil
      connecteur: String, //USB,Bluetooth,2.4G
    },
    statistics: {
      view: { type: Number, default: 0 },
      buy_clicks: { type: Number, default: 0 },
      cart_additions: { type: Number, default: 0 },
    },
    statistics_history: {
      views: [
        {
          timestamp: { type: Date, default: Date.now },
          ipAddress: String,
          country: String,
          city: String,
          region: String,
          quartier: String, // ← NEW: Add this line
          latitude: Number,
          longitude: Number,
        },
      ],
      buy_clicks: [
        {
          timestamp: { type: Date, default: Date.now },
        },
      ],
      cart_additions: [
        {
          timestamp: { type: Date, default: Date.now },
        },
      ],
    },

    // whatsappMessage: {
    //   type: String,
    //   // required: true
    // },

    // AI Chatbot - Vector embedding for RAG similarity search
    embedding: {
      type: [Number],
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

// Index for frequently queried fields
productSchema.index({ categoryId: 1, isActive: 1 });
productSchema.index({ brandId: 1, isActive: 1 });
productSchema.index({ actualPrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ categoryId: 1, brandId: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ categoryId: 1, isActive: 1, actualPrice: 1 });
productSchema.index({ categoryId: 1, brandId: 1, isActive: 1, actualPrice: 1 });
// Text index for search functionality
productSchema.index({ name: 'text' });

module.exports = mongoose.model("Product", productSchema);
