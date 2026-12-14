import { Router } from 'express';
import { items } from '../config/mongoCollections.js';
import { filterItems } from '../data/search.js';

const router = Router();

router.get('/', async (req, res) => {
    const { latitude, longitude, radiusMiles } = req.query;

    // Validate input
    if (
        typeof latitude !== 'string' ||
        typeof longitude !== 'string' ||
        typeof radiusMiles !== 'string' ||
        !latitude.trim() ||
        !longitude.trim()
    ) {
        return res.status(400).json({
            error: 'Location and radius are required.'
        });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    const radius = Number(radiusMiles);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 || lat > 90 ||
        lng < -180 || lng > 180 ||
        ![0.5, 1, 3, 5].includes(radius)
    ) {
        return res.status(400).json({
            error: 'Invalid location or radius.'
        });
    }

    try {
        const itemCollection = await items();

        const allItems = await itemCollection.find(
            { status: { $ne: 'returned' } },
            { projection: { claims: 0, comments: 0 } }
        ).toArray();

        const results = filterItems(allItems, {
            latitude: lat,
            longitude: lng,
            radiusMiles: radius
        });

        return res.json(results);

    } catch (e) {
        return res.status(500).json({
            error: 'Could not retrieve nearby items.'
        });
    }
});

export default router;