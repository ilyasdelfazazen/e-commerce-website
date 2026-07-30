/**
 * Script to generate embeddings for all existing products
 * Run with: node scripts/generate-embeddings.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/MOMAYAZ_DATABASE';

/**
 * Create a simple embedding based on text features
 * This matches the implementation in chat.js
 */
async function createSimpleEmbedding(text) {
    const dimension = 384; // Standard embedding dimension
    const embedding = new Array(dimension).fill(0);

    // Simple feature extraction based on text characteristics
    const words = text.toLowerCase().split(/\s+/);
    const textLength = text.length;

    // Distribute values across the embedding vector
    for (let i = 0; i < words.length && i < dimension; i++) {
        const word = words[i];
        const hash = word.split('').reduce((acc, char) => {
            return ((acc << 5) - acc) + char.charCodeAt(0);
        }, 0);
        embedding[i % dimension] += Math.sin(hash) * 0.1;
    }

    // Normalize the embedding
    const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (norm > 0) {
        for (let i = 0; i < embedding.length; i++) {
            embedding[i] /= norm;
        }
    }

    return embedding;
}

/**
 * Generate product description for embedding
 */
function generateProductText(product) {
    const parts = [
        product.name,
        product.description || '',
        product.categoryId?.name || '',
        product.brandId?.name || '',
    ];

    // Add specifications
    if (product.specifications) {
        const specs = product.specifications;
        Object.keys(specs).forEach(key => {
            if (specs[key]) {
                parts.push(`${key}: ${specs[key]}`);
            }
        });
    }

    return parts.filter(p => p).join(' ');
}

/**
 * Main function to generate embeddings
 */
async function generateEmbeddings() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB successfully');

        // Get all active products
        console.log('Fetching products...');
        const products = await Product.find({ isActive: true })
            .populate('categoryId', 'name')
            .populate('brandId', 'name');

        console.log(`Found ${products.length} active products`);

        if (products.length === 0) {
            console.log('No products found. Exiting...');
            await mongoose.connection.close();
            return;
        }

        let successCount = 0;
        let errorCount = 0;
        let skippedCount = 0;
        const errors = [];

        console.log('\nGenerating embeddings...\n');

        // Process products one by one with progress indication
        for (let i = 0; i < products.length; i++) {
            const product = products[i];

            try {
                // Check if product already has embedding
                if (product.embedding && product.embedding.length > 0) {
                    console.log(`[${i + 1}/${products.length}] Skipped (already has embedding): ${product.name}`);
                    skippedCount++;
                    continue;
                }

                // Generate text representation of product
                const productText = generateProductText(product);

                // Generate embedding
                const embedding = await createSimpleEmbedding(productText);

                // Update product with embedding
                await Product.findByIdAndUpdate(product._id, {
                    embedding: embedding
                });

                successCount++;
                console.log(`[${i + 1}/${products.length}] ✓ Generated: ${product.name}`);

            } catch (error) {
                errorCount++;
                errors.push({
                    productId: product._id,
                    productName: product.name,
                    error: error.message
                });
                console.error(`[${i + 1}/${products.length}] ✗ Error: ${product.name} - ${error.message}`);
            }

            // Small delay to avoid overwhelming the system
            if (i < products.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        // Summary
        console.log('\n' + '='.repeat(50));
        console.log('EMBEDDING GENERATION COMPLETE');
        console.log('='.repeat(50));
        console.log(`Total products: ${products.length}`);
        console.log(`Successfully generated: ${successCount}`);
        console.log(`Skipped (already had embeddings): ${skippedCount}`);
        console.log(`Errors: ${errorCount}`);

        if (errors.length > 0) {
            console.log('\nErrors:');
            errors.forEach(err => {
                console.log(`- ${err.productName}: ${err.error}`);
            });
        }

        console.log('\nClosing database connection...');
        await mongoose.connection.close();
        console.log('Done!');

    } catch (error) {
        console.error('Fatal error:', error);
        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.close();
        }
        process.exit(1);
    }
}

// Run the script
console.log('='.repeat(50));
console.log('PRODUCT EMBEDDING GENERATION SCRIPT');
console.log('='.repeat(50));
console.log('');

generateEmbeddings();
