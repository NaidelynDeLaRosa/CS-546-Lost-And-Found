(function () {
  const codeEl = document.getElementById('my-code');
  const toggle = document.getElementById('toggle-code');
  const regenerate = document.getElementById('regenerate-code');
  const message = document.getElementById('code-message');
  if (!codeEl) return;

  const HIDDEN_TEXT = '\u2022\u2022\u2022-\u2022\u2022\u2022';
  let shown = false;

  function render() {
    codeEl.textContent = shown ? codeEl.dataset.code : HIDDEN_TEXT;
    toggle.textContent = shown ? 'Hide' : 'Show';
  }

  function showMessage(text) {
    message.textContent = text;
    message.hidden = false;
  }

  if (!codeEl.dataset.code) {
    toggle.disabled = true;
    showMessage('Could not load your code. Try "Get a new code".');
  }

  toggle.addEventListener('click', () => {
    shown = !shown;
    render();
  });

  regenerate.addEventListener('click', async () => {
    regenerate.disabled = true;
    regenerate.textContent = 'Generating...';
    try {
      const response = await fetch('/verify/regenerate', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        codeEl.dataset.code = data.code;
        shown = true;
        toggle.disabled = false;
        render();
        codeEl.classList.remove('flash');
        void codeEl.offsetWidth;
        codeEl.classList.add('flash');
        showMessage('New code created. Your old code no longer works.');
      } else {
        showMessage((data.errors && data.errors[0]) || 'Could not create a new code.');
      }
    } catch (e) {
      showMessage('Could not reach the server. Please try again.');
    }
    regenerate.disabled = false;
    regenerate.textContent = 'Get a new code';
  });
})();