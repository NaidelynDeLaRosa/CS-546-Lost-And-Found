const categories = [
    'Electronics',
    'Clothing',
    'Accessories',
    'Bags/Luggage',
    'Keys/Access Cards',
    'Wallets',
    'Books/Documents',
    'Medical/Personal Care',
    'Sports/Outdoors',
    'Other'
];

const zones = [
    'Downtown',
    'Uptown',
    'Midtown',
    'Stevens Institute of Technology',
    'Waterfront'
];

// coordinates
export function validateCoordinates(latitude, longitude) {
    for (const value of [latitude, longitude]) {
        if ((typeof value !== 'number' &&
            typeof value !== 'string') ||
            String(value).trim() === '') {
            throw new Error('Please select a valid location');
        }
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new Error('Invalid location');
    }

    return { latitude: lat, longitude: lng };
}

// search filters
export function validateSearchFilters(input = {}) {
    if (!input || typeof input !== 'object' ||
        Array.isArray(input)) {
        throw new Error('Invalid search filters');
    }

    const filters = {};

    for (const key of [
        'keyword',
        'type',
        'category',
        'tag',
        'startDate',
        'endDate',
        'eventDate',
        'locationName',
        'zoneTag',
        'sortBy'
    ]) {
        if (input[key] !== undefined) {
            if (typeof input[key] !== 'string') {
                throw new Error('Invalid ' + key + '.');
            }

            filters[key] = input[key].trim();
        }
    }

    if ((filters.keyword || '').length > 500 ||
        (filters.tag || '').length > 20 ||
        (filters.locationName || '').length > 50) {
        throw new Error('Search input is too long');
    }

    if (filters.type &&
        !['lost', 'found'].includes(filters.type.toLowerCase())) {
        throw new Error('Invalid item type');
    }

    if (filters.category && !categories.some(category =>
        category.toLowerCase() === filters.category.toLowerCase())) {
        throw new Error('Invalid category');
    }

    if (filters.zoneTag && !zones.some(zone =>
        zone.toLowerCase() === filters.zoneTag.toLowerCase())) {
        throw new Error('Invalid area');
    }

    for (const date of [
        filters.startDate, filters.endDate, filters.eventDate
    ]) {
        if (date) {
            const parsed = new Date(date);

            if (!Number.isFinite(parsed.getTime()) ||
                parsed.toISOString().slice(0, 10) !== date) {
                throw new Error('Invalid date');
            }
        }
    }

    if (filters.startDate && filters.endDate &&
        filters.startDate > filters.endDate) {
        throw new Error('Invalid date range');
    }

    if (filters.sortBy !== undefined &&
        !['relevance', 'recent', 'nearby'].includes(filters.sortBy)) {
        throw new Error('Invalid sort option');
    }

    if (input.radiusMiles !== undefined) {
        const radius = Number(input.radiusMiles);

        if ((typeof input.radiusMiles !== 'string' &&
            typeof input.radiusMiles !== 'number') ||
            ![0.5, 1, 3, 5].includes(radius)) {
            throw new Error('Invalid search radius');
        }

        filters.radiusMiles = radius;
    }

    if (filters.sortBy === 'nearby' ||
        input.latitude !== undefined ||
        input.longitude !== undefined ||
        input.radiusMiles !== undefined) {

        const coords = validateCoordinates(
            input.latitude, input.longitude
        );

        filters.latitude = coords.latitude;
        filters.longitude = coords.longitude;
    }

    return filters;
}

// matching items
export function validateMatchingItem(item) {
    if (!item || typeof item !== 'object' ||
        Array.isArray(item)) {
        throw new Error('Invalid item');
    }

    for (const key of ['type', 'category', 'description']) {
        if (typeof item[key] !== 'string' || !item[key].trim()) {
            throw new Error('Invalid ' + key + '.');
        }
    }

    const location = item.location ?? {};

    if (typeof location !== 'object' ||
        Array.isArray(location)) {
        throw new Error('Invalid location');
    }

    let date = item.eventDate;

    if (date instanceof Date) {
        if (!Number.isFinite(date.getTime())) {
            throw new Error('Invalid event date');
        }

        date = date.toISOString().slice(0, 10);
    }

    validateSearchFilters({
        type: item.type,
        category: item.category,
        keyword: item.description,
        eventDate: date ?? undefined,
        locationName: location.locationName,
        zoneTag: location.zoneTag,
        latitude: location.latitude ?? undefined,
        longitude: location.longitude ?? undefined
    });

    const tags = item.tags ?? [];

    if (!Array.isArray(tags) || tags.length > 10 ||
        tags.some(tag => typeof tag !== 'string' ||
            !tag.trim() || tag.trim().length > 20)) {
        throw new Error('Invalid tags');
    }
}