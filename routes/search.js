import { Router } from 'express';
import { items } from '../config/mongoCollections.js';
import {filterItems,
        sortNearbyItems,
        rankSearchItems
} from '../data/search.js';
import {validateSearchFilters} from '../public/js/searchValidation.js';

const router = Router();

router.get('/', async (req, res) => {
    
    let filters;

    try {
        filters = validateSearchFilters(req.query);
    } catch (e) {
        return res.status(400).json({
            error: e.message
        });
    }

const sortBy = filters.sortBy || 'relevance';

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