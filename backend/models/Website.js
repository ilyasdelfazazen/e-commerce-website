const mongoose = require('mongoose');
const websiteSchema = new mongoose.Schema({
    name_website: {
        type: String,
        required: true,
        default: 'MOMAYAZ'
    },
    logo_website: {
        type: String,
        required: true,
    },
    icon_website: {
        type: String,
        required: true,
    },
    email_website: {
        type: String,
        required: false,
        default: 'email@momayaz.com'
    },
    telephone_website: {
        type: String,
        required: false,
        default: '+212688990110'
    },
    // NEW: Store location coordinates
    store_googleMapLink: {
        type: String,
        required: false,
        default: 'https://maps.app.goo.gl/GjXpyyhw7rihq1wx6'
    },
    store_latitude: {
        type: Number,
        required: false,
        default: 35.7473437
    },
    store_longitude: {
        type: Number,
        required: false,
        default: -5.8177693
    },
    store_address: {
        type: String,
        required: false,
        default: 'Quartier El khair 3, Tanger 90000, Morocco'
    },
    facebook_link: {
        type: String,
        required: false,
        default: 'https://web.facebook.com/momayaz2'
    },
    instagram_link: {
        type: String,
        required: false,
        default: 'https://www.instagram.com/momayaz3/'
    }
});
module.exports = mongoose.model('Website', websiteSchema);