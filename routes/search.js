import { Router } from 'express';
import { items } from '../config/mongoCollections.js';
import { filterItems } from '../data/search.js';

const router = Router();

router.get('/', async (req, res) => {
    const {
        keyword,
        type,
        category,
        tag,
        startDate,
        endDate
    } = req.query;

    // Validate filter parameters
    const filters = {
        keyword,
        type,
        category,
        tag,
        startDate,
        endDate
    };

    for (const key of Object.keys(filters)) {
        if (filters[key] !== undefined) {
            if (typeof filters[key] !== 'string') {
                return res.status(400).json({
                    error: 'Invalid filter parameters.'
                });
            }

            filters[key] = filters[key].trim();
        }
    }

    if (filters.type &&
        !['lost', 'found'].includes(filters.type.toLowerCase())) {
        return res.status(400).json({
            error: 'Invalid item type.'
        });
    }

    // Validate dates
    for (const date of [filters.startDate, filters.endDate]) {
        if (date) {
            const parsedDate = new Date(date);

            if (!Number.isFinite(parsedDate.getTime()) ||
                parsedDate.toISOString().slice(0, 10) !== date) {
                return res.status(400).json({
                    error: 'Invalid date.'
                });
            }
        }
    }

    if (filters.startDate && filters.endDate &&
        filters.startDate > filters.endDate) {
        return res.status(400).json({
            error: 'Invalid date range.'
        });
    }

    // Optional radius filter
    const { latitude, longitude, radiusMiles } = req.query;

    if (latitude !== undefined ||
        longitude !== undefined ||
        radiusMiles !== undefined) {

        if (typeof latitude !== 'string' ||
            typeof longitude !== 'string' ||
            typeof radiusMiles !== 'string' ||
            !latitude.trim() ||
            !longitude.trim()) {
            return res.status(400).json({
                error: 'Location and radius are required.'
            });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);
        const radius = Number(radiusMiles);

        if (!Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            lat < -90 || lat > 90 ||
            lng < -180 || lng > 180 ||
            ![0.5, 1, 3, 5].includes(radius)) {
            return res.status(400).json({
                error: 'Invalid location or radius.'
            });
        }

        filters.latitude = lat;
        filters.longitude = lng;
        filters.radiusMiles = radius;
    }

    try {
        const itemCollection = await items();

        const allItems = await itemCollection.find(
            { status: { $ne: 'returned' } },
            { projection: { claims: 0, comments: 0 } }
        ).toArray();

        const results = filterItems(allItems, filters);

        return res.json(results);

    } catch (e) {
        return res.status(500).json({
            error: 'Could not search items.'
        });
    }
});

export default router;