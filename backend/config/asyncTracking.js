const Product = require('../models/Product');
const getLocationFromIP = require('./geolocation');

/**
 * Track product view asynchronously without blocking the response
 * @param {string} productId - Product ID
 * @param {string} ipAddress - User's IP address
 */
async function trackLocationAsync(productId, ipAddress) {
    try {
        console.log('Tracking location for product:', productId);

        // Initialize view entry with basic data
        const viewEntry = {
            timestamp: new Date(),
            ipAddress: ipAddress || 'unknown'
        };

        // Try to get location data
        try {
            const locationData = await getLocationFromIP(ipAddress);

            if (locationData) {
                console.log('Location data retrieved:', locationData);
                Object.assign(viewEntry, locationData);
            } else {
                console.log('No location data available, using defaults');
                viewEntry.country = 'Unknown';
                viewEntry.city = 'Unknown';
                viewEntry.region = 'Unknown';
                viewEntry.quartier = 'Unknown';
                viewEntry.latitude = 0;
                viewEntry.longitude = 0;
            }
        } catch (locationError) {
            console.error('Error fetching location:', locationError);
            // Add default values if location fetch fails
            viewEntry.country = 'Unknown';
            viewEntry.city = 'Unknown';
            viewEntry.region = 'Unknown';
            viewEntry.quartier = 'Unknown';
            viewEntry.latitude = 0;
            viewEntry.longitude = 0;
        }

        // Update the product with the view entry
        await Product.findByIdAndUpdate(
            productId,
            {
                $push: { 'statistics_history.views': viewEntry }
            }
        );

        console.log('Location tracked successfully');
    } catch (err) {
        console.error('Error in async location tracking:', err);
        // Don't throw - this is fire-and-forget
    }
}

module.exports = {
    trackLocationAsync
};
