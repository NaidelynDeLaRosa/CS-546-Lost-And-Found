(function () {
  function showErrors(list, errors) {
    list.innerHTML = '';
    errors.forEach((msg) => {
      const li = document.createElement('li');
      li.textContent = msg;
      list.appendChild(li);
    });
    list.hidden = errors.length === 0;
  }

  async function putJson(url, body) {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (response.redirected) {
      window.location.href = response.url;
      return null;
    }
    let data = {};
    try {
      data = await response.json();
    } catch (e) {
      data = {};
    }
    if (!response.ok) {
      const err = new Error('request failed');
      err.list = data.errors || ['Something went wrong. Please try again.'];
      throw err;
    }
    return data;
  }

  function passwordProblems(password) {
    const errors = [];
    if (/\s/.test(password)) errors.push('Password cannot contain spaces.');
    if (password.length < 8) errors.push('Password must be at least 8 characters.');
    if (!/[A-Z]/.test(password)) errors.push('Password must contain an uppercase letter.');
    if (!/[a-z]/.test(password)) errors.push('Password must contain a lowercase letter.');
    if (!/[0-9]/.test(password)) errors.push('Password must contain a number.');
    if (!/[^A-Za-z0-9]/.test(password)) errors.push('Password must contain a special character.');
    return errors;
  }

  const detailsForm = document.getElementById('details-form');
  const detailsErrors = document.getElementById('details-errors');
  const detailsButton = document.getElementById('details-button');

  detailsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const firstName = detailsForm.elements.firstName.value.trim();
    const lastName = detailsForm.elements.lastName.value.trim();
    const username = detailsForm.elements.username.value.trim();
    const email = detailsForm.elements.email.value.trim();

    const errors = [];
    if (!/^[a-zA-Z]{1,20}$/.test(firstName)) errors.push('First name must be 1-20 letters.');
    if (!/^[a-zA-Z]{1,20}$/.test(lastName)) errors.push('Last name must be 1-20 letters.');
    if (!/^[a-zA-Z0-9]{5,15}$/.test(username)) errors.push('Username must be 5-15 letters or numbers.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email is not valid.');
    if (errors.length > 0) return showErrors(detailsErrors, errors);
    showErrors(detailsErrors, []);

    detailsButton.disabled = true;
    detailsButton.textContent = 'Saving...';
    try {
      const data = await putJson('/profile', { firstName, lastName, username, email });
      if (data) {
        window.location.href = data.redirect;
        return;
      }
    } catch (e) {
      showErrors(detailsErrors, e.list || ['Could not reach the server. Please try again.']);
    }
    detailsButton.disabled = false;
    detailsButton.textContent = 'Save Changes';
  });

  const passwordForm = document.getElementById('password-form');
  const passwordErrors = document.getElementById('password-errors');
  const passwordSuccess = document.getElementById('password-success');
  const passwordButton = document.getElementById('password-button');

  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    passwordSuccess.hidden = true;
    const currentPassword = passwordForm.elements.currentPassword.value;
    const newPassword = passwordForm.elements.newPassword.value;
    const confirmPassword = passwordForm.elements.confirmPassword.value;

    const errors = [];
    if (!currentPassword) errors.push('Please enter your current password.');
    errors.push(...passwordProblems(newPassword));
    if (newPassword && newPassword === currentPassword) errors.push('New password must be different from your current password.');
    if (newPassword !== confirmPassword) errors.push('New passwords do not match.');
    if (errors.length > 0) return showErrors(passwordErrors, errors);
    showErrors(passwordErrors, []);

    passwordButton.disabled = true;
    passwordButton.textContent = 'Saving...';
    try {
      const data = await putJson('/profile/password', { currentPassword, newPassword, confirmPassword });
      if (data) {
        passwordForm.reset();
        passwordSuccess.hidden = false;
      }
    } catch (e) {
      showErrors(passwordErrors, e.list || ['Could not reach the server. Please try again.']);
    }
    passwordButton.disabled = false;
    passwordButton.textContent = 'Change Password';
  });
})();