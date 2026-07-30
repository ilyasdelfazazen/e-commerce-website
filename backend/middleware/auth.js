const jwt = require('jsonwebtoken');

/**
 * JWT authentication middleware.
 * Attach to any route that must be protected (POST/PUT/DELETE admin operations).
 * Usage: router.delete('/delete/:id', verifyToken, async (req, res) => { ... })
 */
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
        return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    // Support both "Bearer <token>" and raw token formats
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.admin = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ message: 'Invalid or expired token.' });
    }
}

module.exports = verifyToken;
