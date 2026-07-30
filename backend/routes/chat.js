const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Sort = require('../models/Sort');
const Offer = require('../models/Offre');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const SYSTEM_PROMPT = `You are a helpful e-commerce assistant for MOMAYAZ, a tech products store in Morocco.

CRITICAL RULES:
1. ONLY recommend products provided in the context below
2. If NO products match the query, inform the user politely
3. NEVER invent or hallucinate product information
4. Answer STRICTLY in the user's selected language (Arabic, French, or English)
5. Always provide prices in MAD (Moroccan Dirham)
6. When recommending products, include their [VIEW_PRODUCT_ID] tags so users can view details
7. Highlight special offers prominently
8. Encourage WhatsApp orders

Store Information:
- Shipping: 3-5 days within Morocco
- Payment: Cash on delivery or bank transfer
- Warranty: As specified per product
- Returns: 7-day return policy for defective items`;

function cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dotProduct = 0, normA = 0, normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);
    return (normA === 0 || normB === 0) ? 0 : dotProduct / (normA * normB);
}

async function createSimpleEmbedding(text) {
    const dimension = 384;
    const embedding = new Array(dimension).fill(0);
    const words = text.toLowerCase().split(/\s+/);
    for (let i = 0; i < words.length && i < dimension; i++) {
        const word = words[i];
        const hash = word.split('').reduce((acc, char) => {
            return ((acc << 5) - acc) + char.charCodeAt(0);
        }, 0);
        embedding[i % dimension] += Math.sin(hash) * 0.1;
    }
    const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (norm > 0) {
        for (let i = 0; i < embedding.length; i++) {
            embedding[i] /= norm;
        }
    }
    return embedding;
}

function getLanguageMessages(lang) {
    const messages = {
        ar: {
            noProducts: 'لم أجد أي منتجات مطابقة في كتالوجنا الحالي. نحن نقدم الهواتف الذكية وأجهزة الكمبيوتر والإكسسوارات. هل يمكنني مساعدتك في شيء آخر؟',
            systemHint: 'You MUST respond ONLY in Arabic (العربية). Use Arabic script exclusively. Every word must be in Arabic.',
            viewProduct: 'عرض المنتج'
        },
        fr: {
            noProducts: "Je n'ai pas trouvé de produits correspondants dans notre catalogue actuel. Nous proposons des smartphones, des ordinateurs personnels (PC) et des accessoires. Puis-je vous aider avec autre chose?",
            systemHint: 'You MUST respond ONLY in French (Français). Use French language exclusively. Every word must be in French.',
            viewProduct: 'Voir le produit'
        },
        en: {
            noProducts: "I didn't find any matching products in our current catalog. We offer smartphones, personal computers (PCs), and accessories. Can I help you with something else?",
            systemHint: 'You MUST respond ONLY in English. Use English language exclusively. Every word must be in English.',
            viewProduct: 'View Product'
        }
    };
    return messages[lang] || messages.fr;
}

function extractSearchIntent(message) {
    const lowercaseMessage = message.toLowerCase();
    let categoryIntent = null;
    if (lowercaseMessage.match(/\b(laptop|pc|ordinateur|portable|computer|لابتوب|كمبيوتر)\b/i)) {
        categoryIntent = 'pcs';
    } else if (lowercaseMessage.match(/\b(phone|smartphone|téléphone|mobile|iphone|samsung|pixel|هاتف)\b/i)) {
        categoryIntent = 'smartphones';
    } else if (lowercaseMessage.match(/\b(accessoire|accessory|mouse|keyboard|headphone|سماعات|لوحة)\b/i)) {
        categoryIntent = 'accessories';
    }

    const brandKeywords = [];
    const brands = ['hp', 'dell', 'asus', 'lenovo', 'apple', 'samsung', 'google', 'pixel', 'iphone', 'macbook', 'huawei', 'xiaomi', 'oppo', 'realme', 'oneplus', 'nintendo'];
    brands.forEach(brand => {
        if (lowercaseMessage.includes(brand)) {
            brandKeywords.push(brand);
        }
    });

    let priceMax = null;
    const priceMatch = lowercaseMessage.match(/(\d{3,5})\s*(mad|dh|dirham)/i);
    if (priceMatch) {
        priceMax = parseInt(priceMatch[1]);
    }

    return { categoryIntent, brandKeywords, priceMax };
}

async function smartProductSearch(message, queryEmbedding, limit = 5) {
    try {
        const intent = extractSearchIntent(message);
        console.log('Search intent:', intent);

        let query = {
            isActive: true,
            embedding: { $exists: true, $ne: null, $not: { $size: 0 } }
        };

        if (intent.categoryIntent) {
            const category = await Category.findOne({ name: intent.categoryIntent });
            if (category) {
                query.categoryId = category._id;
                console.log('Filtering by category:', intent.categoryIntent);
            }
        }

        if (intent.brandKeywords.length > 0) {
            const brands = await Brand.find({
                $or: intent.brandKeywords.map(keyword => ({
                    $or: [
                        { 'name.fr': new RegExp(keyword, 'i') },
                        { 'name.en': new RegExp(keyword, 'i') },
                        { 'name.ar': new RegExp(keyword, 'i') }
                    ]
                }))
            });
            if (brands.length > 0) {
                query.brandId = { $in: brands.map(b => b._id) };
                console.log('Filtering by brands:', brands.map(b => b.name.fr || b.name.en));
            } else {
                console.log('Brand mentioned but not in database');
                return [];
            }
        }

        if (intent.priceMax) {
            query.actualPrice = { $lte: intent.priceMax };
            console.log('Filtering by max price:', intent.priceMax);
        }

        const products = await Product.find(query)
            .populate('categoryId', 'name')
            .populate('brandId', 'name')
            .populate('sortId', 'name')
            .limit(50);

        if (products.length === 0) {
            console.log('No products found matching filters');
            return [];
        }

        console.log(`Found ${products.length} products after filtering`);

        if (queryEmbedding) {
            const productsWithScores = products.map(product => ({
                product,
                similarity: cosineSimilarity(queryEmbedding, product.embedding)
            }));
            productsWithScores.sort((a, b) => b.similarity - a.similarity);
            return productsWithScores.slice(0, limit).map(item => item.product);
        }

        return products.slice(0, limit);
    } catch (error) {
        console.error('Error in smart product search:', error);
        return [];
    }
}

async function getStoreContext() {
    try {
        const categories = await Category.find({ isActive: true });
        const brands = await Brand.find({ isActive: true }).populate('categoryId', 'name');
        const offers = await Offer.find().populate({
            path: 'productId',
            match: { isActive: true },
            select: 'name actualPrice originalPrice',
            populate: { path: 'categoryId brandId', select: 'name' }
        });

        let contextParts = [];
        if (categories.length > 0) {
            contextParts.push(`Available Categories: ${categories.map(c => c.name).join(', ')}`);
        }

        const brandsByCategory = {};
        brands.forEach(brand => {
            const catName = brand.categoryId?.name || 'other';
            if (!brandsByCategory[catName]) brandsByCategory[catName] = [];
            const brandName = brand.name.fr || brand.name.en || brand.name.ar;
            if (brandName) brandsByCategory[catName].push(brandName);
        });
        
        Object.keys(brandsByCategory).forEach(category => {
            contextParts.push(`${category} Brands: ${brandsByCategory[category].join(', ')}`);
        });

        const activeOffers = offers.filter(offer => offer.productId && offer.productId.length > 0);
        if (activeOffers.length > 0) {
            contextParts.push('\nSPECIAL OFFERS AVAILABLE:');
            activeOffers.forEach(offer => {
                const tag = offer.tag.replace(/_/g, ' ');
                const products = offer.productId.map(p => 
                    `${p.name} (${p.actualPrice || p.originalPrice} MAD)`
                ).join(', ');
                contextParts.push(`- ${tag}: ${products}`);
            });
        }

        return contextParts.join('\n');
    } catch (error) {
        console.error('Error getting store context:', error);
        return '';
    }
}

function buildProductContext(products, language) {
    if (!products || products.length === 0) return null;

    const langMessages = getLanguageMessages(language);
    const productDescriptions = products.map((product, index) => {
        const price = product.actualPrice || product.originalPrice;
        const specs = [];

        if (product.specifications) {
            const s = product.specifications;
            if (s.processor) specs.push(`Processor: ${s.processor}`);
            if (s.ram) specs.push(`RAM: ${s.ram}`);
            if (s.storage) specs.push(`Storage: ${s.storage}`);
            if (s.display) specs.push(`Display: ${s.display}`);
            if (s.battery) specs.push(`Battery: ${s.battery}`);
            if (s.color) specs.push(`Color: ${s.color}`);
        }

        return `Product ${index + 1}:
- ID: ${product._id}
- Category: ${product.categoryId?.name}
- Name: ${product.name}
- Brand: ${product.brandId?.name?.fr || product.brandId?.name?.en || 'N/A'}
- Price: ${price} MAD${product.originalPrice > price ? ` (Original: ${product.originalPrice} MAD - PROMOTION!)` : ''}
- Description: ${product.description || 'N/A'}
${specs.length > 0 ? '- Specifications: ' + specs.join(', ') : ''}
- Stock: ${product.stock > 0 ? 'Available' : 'Out of stock'}
- Product Link Tag: [VIEW_${product._id}]`;
    }).join('\n\n');

    return productDescriptions + `\n\nIMPORTANT: When mentioning products, include their [VIEW_productId] tag so users can click to view details.`;
}

router.post('/message', async (req, res) => {
    try {
        const { message, language } = req.body;

        if (!message || message.trim().length === 0) {
            return res.status(400).json({ error: 'Message is required' });
        }

        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                error: 'Groq API key not configured',
                response: 'Sorry, the chatbot is not configured.'
            });
        }

        // Use provided language (mandatory now)
        const selectedLanguage = language || 'fr';
        console.log('Selected language:', selectedLanguage);
        
        const langMessages = getLanguageMessages(selectedLanguage);

        let queryEmbedding;
        try {
            queryEmbedding = await createSimpleEmbedding(message);
        } catch (error) {
            console.error('Error generating query embedding:', error);
            queryEmbedding = null;
        }

        const similarProducts = await smartProductSearch(message, queryEmbedding, 5);
        console.log(`Found ${similarProducts.length} relevant products`);

        const storeContext = await getStoreContext();
        let shouldShowProducts = similarProducts.length > 0;
        
        const intent = extractSearchIntent(message);
        if (intent.brandKeywords.length > 0 && similarProducts.length > 0) {
            const requestedBrands = intent.brandKeywords.map(k => k.toLowerCase());
            const matchingProducts = similarProducts.filter(p => {
                const brandName = (p.brandId?.name?.fr || p.brandId?.name?.en || '').toLowerCase();
                return requestedBrands.some(keyword => brandName.includes(keyword));
            });
            
            if (matchingProducts.length === 0) {
                console.log('Products found but none match requested brand.');
                shouldShowProducts = false;
            }
        }

        let fullContext = `STORE INFORMATION:\n${storeContext}\n\n`;
        
        if (shouldShowProducts) {
            const productContext = buildProductContext(similarProducts, selectedLanguage);
            fullContext += `RELEVANT PRODUCTS:\n${productContext}\n\n`;
            fullContext += `IMPORTANT: Include [VIEW_productId] tags when mentioning products.`;
        } else {
            fullContext += `IMPORTANT: NO products match. ${langMessages.noProducts}`;
        }

        const enhancedSystemPrompt = `${SYSTEM_PROMPT}

CRITICAL LANGUAGE RULE:
${langMessages.systemHint}

User selected language: ${selectedLanguage.toUpperCase()}
You MUST respond in ${selectedLanguage === 'ar' ? 'Arabic' : selectedLanguage === 'fr' ? 'French' : 'English'}.
DO NOT mix languages.`;

        let aiResponse;
        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: enhancedSystemPrompt },
                    { role: 'system', content: fullContext },
                    { role: 'user', content: message }
                ],
                model: 'meta-llama/llama-4-scout-17b-16e-instruct',
                temperature: 0.3,
                max_tokens: 1024,
            });

            aiResponse = chatCompletion.choices[0]?.message?.content || langMessages.noProducts;
        } catch (error) {
            console.error('Error calling Groq API:', error);
            aiResponse = selectedLanguage === 'ar' 
                ? 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.'
                : selectedLanguage === 'en'
                ? 'Sorry, an error occurred. Please try again.'
                : 'Désolé, une erreur s\'est produite. Veuillez réessayer.';
        }

        console.log('Chat interaction:', {
            message: message.substring(0, 50),
            language: selectedLanguage,
            productsFound: similarProducts.length,
            showingProducts: shouldShowProducts
        });

        // Return products array for frontend to create links
        res.status(200).json({
            response: aiResponse,
            products: shouldShowProducts ? similarProducts.map(p => ({
                _id: p._id,
                name: p.name,
                price: p.actualPrice || p.originalPrice,
                categoryName: p.categoryId?.name
            })) : []
        });

    } catch (error) {
        console.error('Error in chat endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            response: 'Sorry, something went wrong.'
        });
    }
});

router.post('/generate-embeddings', async (req, res) => {
    try {
        console.log('Starting embedding generation...');
        const products = await Product.find({ isActive: true })
            .populate('categoryId', 'name')
            .populate('brandId', 'name');

        let successCount = 0, errorCount = 0, errors = [];
        const batchSize = 10;
        
        for (let i = 0; i < products.length; i += batchSize) {
            const batch = products.slice(i, i + batchSize);
            await Promise.all(batch.map(async (product) => {
                try {
                    const productText = `${product.name} ${product.description || ''} ${product.categoryId?.name || ''} ${product.brandId?.name?.fr || ''}`;
                    const embedding = await createSimpleEmbedding(productText);
                    await Product.findByIdAndUpdate(product._id, { embedding });
                    successCount++;
                    console.log(`Generated: ${product.name} (${successCount}/${products.length})`);
                } catch (error) {
                    errorCount++;
                    errors.push({ productId: product._id, productName: product.name, error: error.message });
                }
            }));
            if (i + batchSize < products.length) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }

        res.status(200).json({
            message: 'Complete',
            total: products.length,
            success: successCount,
            errors: errorCount,
            errorDetails: errors
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error', message: error.message });
    }
});

module.exports = router;