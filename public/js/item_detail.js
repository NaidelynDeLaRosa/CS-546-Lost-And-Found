
(function () {
  const mapDiv = document.getElementById('map');
  try {
    const lat = parseFloat(mapDiv.dataset.lat);
    const lng = parseFloat(mapDiv.dataset.lng);
    if (typeof L !== 'undefined' && Number.isFinite(lat) && Number.isFinite(lng)) {
      const map = L.map('map', { scrollWheelZoom: false }).setView([lat, lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);
      L.marker([lat, lng]).addTo(map);
    } else {
      mapDiv.hidden = true;
    }
  } catch (e) {
    console.error('Map failed to load:', e);
    mapDiv.hidden = true;
  }

  const deleteButton = document.getElementById('delete-button');
  if (!deleteButton) return;

  const dialog = document.getElementById('delete-dialog');
  const cancelButton = document.getElementById('cancel-delete');
  const confirmButton = document.getElementById('confirm-delete');
  const errorList = document.getElementById('error-list');

  function showError(message) {
    errorList.innerHTML = '';
    const li = document.createElement('li');
    li.textContent = message;
    errorList.appendChild(li);
    errorList.hidden = false;
  }

  deleteButton.addEventListener('click', () => {
    errorList.hidden = true;
    dialog.showModal();
  });

  cancelButton.addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  confirmButton.addEventListener('click', async () => {
    confirmButton.disabled = true;
    cancelButton.disabled = true;
    confirmButton.textContent = 'Deleting...';

    try {
      const response = await fetch(`/items/${deleteButton.dataset.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (response.ok) {
        window.location.href = result.redirect;
        return;
      }
      dialog.close();
      showError((result.errors && result.errors[0]) || 'Could not delete the post.');
    } catch (e) {
      dialog.close();
      showError('Could not reach the server. Please try again.');
    }

    confirmButton.disabled = false;
    cancelButton.disabled = false;
    confirmButton.textContent = 'Yes, delete';
  });
})();