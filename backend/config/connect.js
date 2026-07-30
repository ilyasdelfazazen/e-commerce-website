const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Website = require('../models/Website');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/MOMAYAZ_DATABASE';

async function seedAdmin() {
    try {
        const count = await Admin.countDocuments();
        if (count === 0) {
            const username = process.env.DEFAULT_ADMIN_USERNAME;
            const plainPassword = process.env.DEFAULT_ADMIN_PASSWORD;
            if (!username || !plainPassword) {
                console.warn("⚠️  Skipping admin seed: set DEFAULT_ADMIN_USERNAME and DEFAULT_ADMIN_PASSWORD in .env");
                return;
            }
            const password = await bcrypt.hash(plainPassword, 10);
            await Admin.create({ username, password });
            console.log("✅ Default admin created");
        }
    } catch (error) {
        console.error("Error seeding admin:", error);
    }
}

async function seedWebsite() {
    try {
        const count = await Website.countDocuments();
        if (count === 0) {
            await Website.create({
                name_website: 'MOMAYAZ',
                logo_website: 'frontend\\src\\assets\\defaultImages\\default.png',
                icon_website: 'frontend\\src\\assets\\defaultImages\\default.png',
                email_website: 'email@momayaz.com',
                telephone_website: '+212688990110',
                store_googleMapLink: 'https://maps.app.goo.gl/GjXpyyhw7rihq1wx6',
                store_latitude: 35.7473437,
                store_longitude: -5.8177693,
                store_address: 'Quartier El khair 3, Tanger 90000, Morocco',
                facebook_link: 'https://web.facebook.com/momayaz2',
                instagram_link: 'https://www.instagram.com/momayaz3/'
            });
            console.log("✅ Default website created");
        }
    } catch (error) {
        console.error("Error seeding website:", error);
    }
}

mongoose.connect(MONGODB_URI, {
    maxPoolSize: 10,
    minPoolSize: 2,
    socketTimeoutMS: 45000,
    serverSelectionTimeoutMS: 5000,
})
    .then(
        () => {
            console.log('Connected to DATABASE');
            seedAdmin();
            seedWebsite();
        }
    )
    .catch(
        (err) => {
            console.log('Database connection error:', err);
        }
    );