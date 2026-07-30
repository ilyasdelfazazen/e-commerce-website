const axios = require('axios');

async function getLocationFromIP(ip) {
    try {
        // Skip for local IPs
        if (ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168') || ip.startsWith('::ffff:127') || ip.startsWith('::ffff:192.168')) {
            console.log('Local IP detected, returning default location');
            return {
                country: 'Local',
                city: 'Local',
                region: 'Local',
                quartier: 'Local',  // ← NEW: Add quartier
                latitude: 0,
                longitude: 0
            };
        }

        // Clean the IP address
        const cleanIp = ip.replace('::ffff:', '');
        console.log(`Fetching location for IP: ${cleanIp}`);

        const response = await axios.get(`http://ip-api.com/json/${cleanIp}`, {
            timeout: 5000
        });

        const data = response.data;

        if (data.status === 'success') {
            console.log('Location data retrieved:', data);
            
            let locationData = {
                country: data.country,
                city: data.city,
                region: data.regionName,
                quartier: null,  // ← NEW: Initialize as null
                latitude: data.lat,
                longitude: data.lon
            };

            // ← NEW: If Morocco, get detailed address with quartier
            if (data.country === 'Morocco') {
                console.log('Morocco detected, fetching quartier...');
                const quartier = await getQuartierFromCoordinates(data.lat, data.lon);
                locationData.quartier = quartier;
            }

            return locationData;
        } else {
            console.log('IP-API returned failure status:', data);
        }
    } catch (error) {
        console.error('Geolocation error:', error.message);
    }

    return null;
}
const locationCache = new Map(); // Simple in-memory cache
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
// ← NEW FUNCTION: Reverse geocoding for Morocco only
async function getQuartierFromCoordinates(lat, lon) {
    // Round coordinates to 3 decimals (~100m accuracy)
    const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    
    // Check cache first
    const cached = locationCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
        console.log('Returning cached quartier:', cached.quartier);
        return cached.quartier;
    }
    try {
        await new Promise(resolve => setTimeout(resolve, 1100));
        // Using Nominatim (OpenStreetMap) - FREE
        const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
            params: {
                lat: lat,
                lon: lon,
                format: 'json',
                addressdetails: 1,
                zoom: 18  // Max detail level
            },
            headers: {
                'User-Agent': 'YourStoreName/1.0'  // ← REPLACE with your store name
            },
            timeout: 5000
        });

        const address = response.data.address;
        
        // Extract quartier/neighborhood (OSM calls it different things)
        const quartier = address.suburb || 
                        address.neighbourhood || 
                        address.quarter || 
                        address.hamlet || 
                        'Unknown';
        // Store in cache
        locationCache.set(cacheKey, {
            quartier: quartier,
            timestamp: Date.now()
        });
        console.log('Quartier found and cached:', quartier);
        return quartier;
        
    } catch (error) {
        // Retry logic
        if (retries > 0 && error.response?.status === 429) { // 429 = Rate limit exceeded
            console.log(`Rate limit hit, retrying... (${retries} attempts left)`);
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
            return getQuartierFromCoordinates(lat, lon, retries - 1);
        }
        
        console.error('Error fetching quartier:', error.message);
        return 'Unknown';
    }
}

module.exports = getLocationFromIP;