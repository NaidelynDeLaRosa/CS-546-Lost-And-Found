(function () {
  const form = document.getElementById('verify-form');
  const errorList = document.getElementById('error-list');
  const button = document.getElementById('verify-button');
  const result = document.getElementById('verify-result');
  const resultTitle = document.getElementById('verify-result-title');
  const resultText = document.getElementById('verify-result-text');
  const usernameInput = document.getElementById('username');
  const codeInput = document.getElementById('code');

  function showErrors(errors) {
    errorList.innerHTML = '';
    errors.forEach((msg) => {
      const li = document.createElement('li');
      li.textContent = msg;
      errorList.appendChild(li);
    });
    errorList.hidden = errors.length === 0;
  }

  function showResult(ok, title, text) {
    result.hidden = false;
    result.classList.toggle('success', ok);
    result.classList.toggle('failure', !ok);
    resultTitle.textContent = title;
    resultText.textContent = text;
    result.style.animation = 'none';
    void result.offsetWidth;
    result.style.animation = '';
  }

  codeInput.addEventListener('input', () => {
    const raw = codeInput.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    codeInput.value = raw.length > 3 ? `${raw.slice(0, 3)}-${raw.slice(3)}` : raw;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim();
    const code = codeInput.value.replace(/[\s-]/g, '');

    const errors = [];
    if (!username) errors.push('Please enter their username.');
    else if (!/^[a-zA-Z0-9]{5,15}$/.test(username)) errors.push('Usernames are 5-15 letters or numbers.');
    if (code.length !== 6) errors.push('The verification code must be 6 characters.');
    if (errors.length > 0) {
      showErrors(errors);
      result.hidden = true;
      return;
    }
    showErrors([]);

    button.disabled = true;
    button.textContent = 'Checking...';
    try {
      const response = await fetch('/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, code })
      });
      const data = await response.json();

      if (!response.ok) {
        showErrors(data.errors || ['Something went wrong. Please try again.']);
        result.hidden = true;
      } else if (data.verified) {
        showResult(
          true,
          'Verified',
          data.isSelf
            ? `This is your own account (@${data.username}).`
            : `This person is ${data.displayName} (@${data.username}). It is safe to continue the handoff.`
        );
      } else {
        showResult(
          false,
          'Not verified',
          'The username and code do not match. Double-check them, and do not hand over the item until they match.'
        );
      }
    } catch (e) {
      showErrors(['Could not reach the server. Please try again.']);
    }
    button.disabled = false;
    button.textContent = 'Verify';
  });
})();