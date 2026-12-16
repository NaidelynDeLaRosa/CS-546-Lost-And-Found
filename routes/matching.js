import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { items } from '../config/mongoCollections.js';
import { findMatches } from '../data/matching.js';
import {validateMatchingItem} from '../public/js/searchValidation.js';

const router = Router();

router.get('/:itemId', async (req, res) => {
    const itemId = req.params.itemId;

    if (!ObjectId.isValid(itemId)) {
        return res.status(400).json({
            error: 'Invalid item ID.'
        });
    }

    try {
        const itemCollection = await items();

        const item = await itemCollection.findOne({
            _id: new ObjectId(itemId)
        });

        if (!item) {
            return res.status(404).json({
                error: 'Item not found.'
            });
        }

        const allItems = await itemCollection.find({}).toArray();

        const results = findMatches(item, allItems);

        return res.json(results);

    } catch (e) {
        return res.status(500).json({
            error: 'Could not retrieve matching items.'
        });
    }
});

    router.post('/', async (req, res) => {
    const body = req.body || {};
    const str = value =>
        typeof value === 'string' ? value.trim() : '';

    const targetType = str(body.targetType).toLowerCase();
    const category = str(body.category);
    const description = str(body.description);
    const eventDate = str(body.eventDate);

    const tags = str(body.tags)
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag);

    if (!['lost', 'found'].includes(targetType)) {
        return res.status(400).json({
            error: 'Invalid item type.'
        });
    }

    if (!category || !description) {
        return res.status(400).json({
            error: 'Category and description are required.'
        });
    }

    const date = new Date(eventDate);

    if (!Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== eventDate) {
        return res.status(400).json({
            error: 'Invalid event date.'
        });
    }

    const lat = str(body.latitude);
    const lng = str(body.longitude);

    let latitude = null;
    let longitude = null;

    if (lat || lng) {
        latitude = Number(lat);
        longitude = Number(lng);

        if (!lat || !lng ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 ||
            longitude < -180 || longitude > 180) {
            return res.status(400).json({
                error: 'Invalid location.'
            });
        }
    }

    const queryItem = {
        type: targetType === 'found' ? 'lost' : 'found',
        category,
        description,
        tags,
        eventDate,
        location: {
            locationName: str(body.locationName),
            zoneTag: str(body.zoneTag),
            latitude,
            longitude
        }
    };

    try {
        validateMatchingItem(queryItem);
    } catch (e) {
        return res.status(400).json({
            error: e.message
        });
    }

    try {
        const itemCollection = await items();
        const allItems = await itemCollection.find({}).toArray();

        const results = findMatches(queryItem, allItems);

        return res.json(results);
    } catch (e) {
        return res.status(500).json({
            error: 'Could not retrieve matching items.'
        });
    }
});

export default router;