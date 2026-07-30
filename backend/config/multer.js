const multer = require('multer');
const path = require('path');
const sharp = require('sharp');
const fs = require('fs').promises;

// Ensure upload directories exist
const uploadDirs = {
    products: './uploads/product/images',
    brands: './uploads/brands/icons',
    admin: './uploads/admin/images'
};

// Create directories if they don't exist
Object.values(uploadDirs).forEach(async (dir) => {
    try {
        await fs.mkdir(dir, { recursive: true });
    } catch (err) {
        console.error(`Error creating directory ${dir}:`, err);
    }
});

// Storage configuration for products with compression
const productStorage = multer.diskStorage({
    destination: uploadDirs.products,
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// Storage configuration for brands
const brandStorage = multer.diskStorage({
    destination: uploadDirs.brands,
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now();
        cb(null, uniqueSuffix + '.' + file.mimetype.split('/')[1]);
    }
});

// Storage configuration for admin
const adminStorage = multer.diskStorage({
    destination: uploadDirs.admin,
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now();
        cb(null, uniqueSuffix + '.' + file.mimetype.split('/')[1]);
    }
});

// File filter for images only
const imageFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.'), false);
    }
};

// Multer configurations
const productUpload = multer({
    storage: productStorage,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100MB limit
        files: 10
    },
    fileFilter: imageFilter
});

const brandUpload = multer({
    storage: brandStorage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: imageFilter
});

const adminUpload = multer({
    storage: adminStorage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: imageFilter
});

/**
 * Compress and optimize uploaded image
 * @param {string} filePath - Path to the uploaded file
 * @param {number} maxWidth - Maximum width (default: 1920)
 * @param {number} quality - JPEG quality (default: 85)
 */
async function compressImage(filePath, maxWidth = 1920, quality = 85) {
    try {
        const ext = path.extname(filePath).toLowerCase();
        const tempPath = filePath + '.tmp';

        // Read the original image
        const image = sharp(filePath);
        const metadata = await image.metadata();

        // Only resize if image is larger than maxWidth
        let pipeline = image;
        if (metadata.width > maxWidth) {
            pipeline = pipeline.resize(maxWidth, null, {
                fit: 'inside',
                withoutEnlargement: true
            });
        }

        // Compress based on format
        if (ext === '.jpg' || ext === '.jpeg') {
            pipeline = pipeline.jpeg({ quality, progressive: true });
        } else if (ext === '.png') {
            pipeline = pipeline.png({ quality, compressionLevel: 9 });
        } else if (ext === '.webp') {
            pipeline = pipeline.webp({ quality });
        }

        // Save to temp file
        await pipeline.toFile(tempPath);

        // Small delay to ensure file handles are released
        await new Promise(resolve => setTimeout(resolve, 100));

        // Replace original with compressed version
        try {
            await fs.unlink(filePath);
            await fs.rename(tempPath, filePath);
            console.log(`Compressed image: ${filePath}`);
        } catch (unlinkErr) {
            // If we can't delete the original, just use the temp file
            console.warn(`Could not replace original file, keeping temp: ${unlinkErr.message}`);
            // Clean up temp file if rename failed
            try {
                await fs.unlink(tempPath);
            } catch (e) {
                // Ignore cleanup errors
            }
        }
    } catch (err) {
        console.error(`Error compressing image ${filePath}:`, err);
        // If compression fails, keep the original file
    }
}

/**
 * Middleware to compress uploaded images
 */
const compressUploadedImages = async (req, res, next) => {
    try {
        if (req.files && req.files.length > 0) {
            // Compress all uploaded files in parallel
            await Promise.all(
                req.files.map(file => compressImage(file.path))
            );
        } else if (req.file) {
            // Single file upload
            await compressImage(req.file.path);
        }
        next();
    } catch (err) {
        console.error('Error in compression middleware:', err);
        next(); // Continue even if compression fails
    }
};

module.exports = {
    productUpload,
    brandUpload,
    adminUpload,
    compressImage,
    compressUploadedImages
};
