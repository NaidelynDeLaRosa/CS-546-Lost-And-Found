import { Router } from 'express';
import { items } from '../config/mongoCollections.js';
import {
    filterItems,
    sortNearbyItems,
    rankSearchItems
} from '../data/search.js';

const router = Router();

router.get('/', async (req, res) => {
    const {
        keyword,
        type,
        category,
        tag,
        startDate,
        endDate,
        eventDate,
        locationName,
        zoneTag
    } = req.query;

    // Validate filter parameters
    const filters = {
        keyword,
        type,
        category,
        tag,
        startDate,
        endDate,
        eventDate,
        locationName,
        zoneTag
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
    for (const date of [filters.startDate, filters.endDate,filters.eventDate]) {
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
     const sortBy = req.query.sortBy ?? 'relevance';

    if (!['relevance','recent', 'nearby'].includes(sortBy)) {
        return res.status(400).json({
            error: 'Invalid sort option.'
        });
    }

    // Optional radius filter or distance sorting
    const { latitude, longitude, radiusMiles } = req.query;

    if (sortBy === 'nearby' ||
        latitude !== undefined ||
        longitude !== undefined ||
        radiusMiles !== undefined) {

        if (typeof latitude !== 'string' ||
            typeof longitude !== 'string' ||
            !latitude.trim() ||
            !longitude.trim()) {
            return res.status(400).json({
                error: 'Please select a location.'
            });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (!Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            lat < -90 || lat > 90 ||
            lng < -180 || lng > 180) {
            return res.status(400).json({
                error: 'Invalid location.'
            });
        }

        filters.latitude = lat;
        filters.longitude = lng;

        if (radiusMiles !== undefined) {
            const radius = Number(radiusMiles);

            if (typeof radiusMiles !== 'string' ||
                ![0.5, 1, 3, 5].includes(radius)) {
                return res.status(400).json({
                    error: 'Invalid radius.'
                });
            }

            filters.radiusMiles = radius;
        }
    }

    try {
        const itemCollection = await items();

        const allItems = await itemCollection.find(
            { status: { $ne: 'returned' } },
            { projection: { claims: 0, comments: 0 } }
            ).sort({ _id: -1 }).toArray();

        const results = filterItems(allItems, filters);

        if (sortBy === 'nearby') {
            return res.json(sortNearbyItems(
                results, filters.latitude, filters.longitude
            ));
        }

        if (sortBy === 'recent') {
            return res.json(results);
        }

        return res.json(rankSearchItems(results, filters));

    } catch (e) {
        return res.status(500).json({
            error: 'Could not search items.'
        });
    }
});

export default router;