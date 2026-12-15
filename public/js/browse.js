const form = document.getElementById('browse-form');
const mode = document.getElementById('mode');
const results = document.getElementById('browse-results');
const errorList = document.getElementById('browse-errors');
const emptyResults = document.getElementById('empty-results');
const submitButton = document.getElementById('browse-submit');

const originalCards = Array.from(results.children);

let latitude = '';
let longitude = '';

// Switch search modes
function updateMode() {
    const matching = mode.value === 'match';

    document.querySelectorAll('[data-mode]').forEach(element => {
        const active = element.dataset.mode === mode.value;

        element.hidden = !active;

        if ('disabled' in element) {
            element.disabled = !active;
        }
    });

    document.getElementById('type').required = matching;
    document.getElementById('category').required = matching;
    document.getElementById('description').required = matching;
    document.getElementById('eventDate').required = matching;

    submitButton.textContent = matching ? 'Find Matches' : 'Search';
}

const toggleButton = document.getElementById('toggle-match-mode');

toggleButton.addEventListener('click', () => {
    if (mode.value === 'search') {
        mode.value = 'match';
        toggleButton.textContent = 'Back to Search';
    } else {
        mode.value = 'search';
        toggleButton.textContent = 'Find Matches';
    }

    updateMode();
});

updateMode();

// Initialize map
const map = L.map('browse-map')
    .setView([40.7448, -74.0256], 14);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let marker;

map.on('click', event => {
    latitude = String(event.latlng.lat);
    longitude = String(event.latlng.lng);

    if (marker) {
        marker.setLatLng(event.latlng);
    } else {
        marker = L.marker(event.latlng).addTo(map);
    }

    document.getElementById('pin-status').textContent =
        'Location selected.';
});

document.getElementById('clear-pin').addEventListener('click', () => {
    if (marker) {
        map.removeLayer(marker);
        marker = null;
    }

    latitude = '';
    longitude = '';

    document.getElementById('pin-status').textContent =
        'No location selected.';
});

// Display search or matching results
function displayResults(items) {
    results.replaceChildren();

    for (const item of items) {
        const id = item.itemId || item._id;
        const href = '/items/' + encodeURIComponent(id);

        const original = originalCards.find(card =>
            card.getAttribute('href') === href
        );

        let card;

        if (original) {
            card = original.cloneNode(true);
        } else {
            card = document.createElement('a');
            card.className = 'item-card';
            card.href = href;

            const body = document.createElement('div');
            body.className = 'item-card-body';

            const title = document.createElement('h2');
            title.textContent = item.title;

            body.appendChild(title);
            card.appendChild(body);
        }

        if (item.matchScore !== undefined) {
            const score = document.createElement('p');
            score.className = 'badge badge-status';
            score.textContent = 'Match Score: ' + item.matchScore;

            card.querySelector('.item-card-body').appendChild(score);
        }

        if (Number.isFinite(item.distanceMiles)) {
            const distance = document.createElement('p');
            distance.className = 'hint';
            distance.textContent =
            item.distanceMiles.toFixed(2) + ' miles away';

        card.querySelector('.item-card-body').appendChild(distance);
    }
        results.appendChild(card);
    }

    emptyResults.hidden = items.length !== 0;
}

// Submit search form
form.addEventListener('submit', async event => {
    event.preventDefault();

    errorList.hidden = true;
    errorList.replaceChildren();
    submitButton.disabled = true;

    try {
        let response;

        if (mode.value === 'match') {
            response = await fetch('/matching', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    targetType: form.elements.type.value,
                    category: form.elements.category.value,
                    description: form.elements.description.value,
                    tags: form.elements.tags.value,
                    eventDate: form.elements.eventDate.value,
                    locationName: form.elements.locationName.value,
                    zoneTag: form.elements.zoneTag.value,
                    latitude,
                    longitude
                })
            });
        } else {
            const params = new URLSearchParams();

            for (const key of [
                'keyword', 'type', 'category',
                'tag', 'startDate', 'endDate'
            ]) {
                const value = form.elements[key].value.trim();

                if (value) {
                    params.set(key, value);
                }
            }

            const sortBy = form.elements.sortBy.value;
            const radius = form.elements.radiusMiles.value;

            params.set('sortBy', sortBy);

            if (radius || sortBy === 'nearby') {
                if (!latitude || !longitude) {
                throw new Error('Please select a location on the map.');
                }

                params.set('latitude', latitude);
                params.set('longitude', longitude);

                if (radius) {
                    params.set('radiusMiles', radius);
                }
            }

            response = await fetch('/search?' + params.toString());
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Search failed.');
        }

        document.getElementById('results-heading').textContent =
            mode.value === 'match'
                ? 'Potential Matches'
                : 'Search Results';

        displayResults(data);

        sessionStorage.setItem('browseSearch', JSON.stringify({
            mode: mode.value,
            fields: Object.fromEntries(new FormData(form)),
            latitude,
            longitude
        }));

    } catch (e) {
        const li = document.createElement('li');
        li.textContent = e.message;
        errorList.appendChild(li);
        errorList.hidden = false;

    } finally {
        submitButton.disabled = false;
    }
});

const savedSearch = sessionStorage.getItem('browseSearch');

if (savedSearch) {
    const saved = JSON.parse(savedSearch);

    mode.value = saved.mode;

    toggleButton.textContent =
        mode.value === 'match'
            ? 'Back to Search'
            : 'Find Matches';

    updateMode();

    for (const key of Object.keys(saved.fields)) {
        if (form.elements[key]) {
            form.elements[key].value = saved.fields[key];
        }
    }

    latitude = saved.latitude;
    longitude = saved.longitude;

    if (latitude && longitude) {
        const point = [Number(latitude), Number(longitude)];

        marker = L.marker(point).addTo(map);
        map.setView(point, 14);

        document.getElementById('pin-status').textContent =
            'Location selected.';
    }

    form.requestSubmit();
}
const resetLink = form.querySelector('a[href="/items"]');

resetLink.addEventListener('click', () => {
    sessionStorage.removeItem('browseSearch');
});