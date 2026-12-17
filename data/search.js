import { getWords, calculateMatchScore } from './matching.js';
import {validateSearchFilters,validateCoordinates
} from '../public/js/searchValidation.js';

function normalize(text) {
    return (text || "").trim().toLowerCase();
}

// Calculate distance in miles
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 3958.8;
    const toRadians = degrees => degrees * Math.PI / 180;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Search and filter items

export function filterItems(allItems, filters = {}) {

    if (!Array.isArray(allItems)) {
        throw new Error('Items must be an array');
    }

    filters = validateSearchFilters(filters);

    const {
        keyword,
        type,
        category,
        zoneTag,
        tag,
        startDate,
        endDate,
        latitude,
        longitude,
        radiusMiles
    } = filters;

    return allItems.filter(item => {

        // 1. Keyword search
        if (keyword) {
            const text = [
                item.title,
                item.description,
                ...(item.tags || [])
            ].join(" ");

            const words = getWords(keyword);
            const itemWords = getWords(text);

            if (!words.some(word => itemWords.some(itemWord => itemWord === word ||
                (word.length >= 3 && itemWord.startsWith(word))
            )
)) {
    return false;
}
        }

        // 2. Type filter
        if (type && normalize(item.type) !== normalize(type)) {
            return false;
        }

        // 3. Category filter
        if (category &&
            normalize(item.category) !== normalize(category)) {
            return false;
        }

        // Area filter
        if (zoneTag) {
            if (!item.location ||
            normalize(item.location.zoneTag) !== normalize(zoneTag)) {
            return false;
            }
        }

        // 4. Tag filter
        if (tag) {
            const tags = (item.tags || []).map(normalize);

            if (!tags.includes(normalize(tag))) {
                return false;
            }
        }

        // 5. Date filter
        if (startDate || endDate) {
            const date = new Date(item.eventDate);

            if (!item.eventDate ||
                !Number.isFinite(date.getTime())) {
                return false;
            }

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            const itemDate = `${year}-${month}-${day}`;

            if (startDate && itemDate < startDate) {
                return false;
            }

            if (endDate && itemDate > endDate) {
                return false;
            }
        }

        // 6. Distance filter
        if (radiusMiles !== undefined) {
            const loc = item.location;

            if (!loc ||
                !Number.isFinite(loc.latitude) ||
                !Number.isFinite(loc.longitude)) {
                return false;
            }

            const distance = getDistance(
                latitude,
                longitude,
                loc.latitude,
                loc.longitude
            );

            if (!Number.isFinite(distance) ||
                distance > radiusMiles) {
                return false;
            }
        }

        return true;
    });
}

export function sortNearbyItems(allItems, latitude, longitude) {

    if (!Array.isArray(allItems)) {
    throw new Error('Items must be an array');
}

const coords = validateCoordinates(latitude, longitude);
latitude = coords.latitude;
longitude = coords.longitude;

    return allItems
        .filter(item =>
            item.location &&
            Number.isFinite(item.location.latitude) &&
            Number.isFinite(item.location.longitude)
        )
        .map(item => ({
            ...item,
            distanceMiles: getDistance(
                latitude,
                longitude,
                item.location.latitude,
                item.location.longitude
            )
        }))
        .filter(item => Number.isFinite(item.distanceMiles))
        .sort((a, b) => a.distanceMiles - b.distanceMiles);
}

export function rankSearchItems(allItems, filters = {}) {

    if (!Array.isArray(allItems)) {
    throw new Error('Items must be an array.');
}

filters = validateSearchFilters(filters);
    
    const query = {
        category: filters.category || '',
        description: filters.keyword || '',
        tags: filters.tag ? [filters.tag] : [],
        eventDate: filters.eventDate,
        location: {
            locationName: filters.locationName || '',
            zoneTag: filters.zoneTag || '',
            latitude: filters.latitude,
            longitude: filters.longitude
        }
    };

    return allItems.map(item => {
        const candidate = {
            ...item,
            description: [
                item.title,
                item.description,
                ...(item.tags || [])
            ].join(' ')
        };

        const score = normalize(item.type) === 'found'
            ? calculateMatchScore(query, candidate)
            : calculateMatchScore(candidate, query);

        const queryWords = getWords(filters.keyword || '');
        const itemWords = getWords(candidate.description);

        const partialScore = queryWords.filter(word =>
            !itemWords.includes(word) && 
            word.length >= 3 && itemWords.some(itemWord => itemWord.startsWith(word))).length;

return { item, score: score + partialScore };
    })
    .sort((a, b) => b.score - a.score)
    .map(result => result.item);
}