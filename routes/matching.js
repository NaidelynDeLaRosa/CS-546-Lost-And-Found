import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { items } from '../config/mongoCollections.js';
import { findMatches } from '../data/matching.js';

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

export default router;