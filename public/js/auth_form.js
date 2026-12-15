(function () {
  const errorList = document.getElementById('error-list');

  function showErrors(errors) {
    errorList.innerHTML = '';
    errors.forEach((msg) => {
      const li = document.createElement('li');
      li.textContent = msg; 
      errorList.appendChild(li);
    });
    errorList.hidden = errors.length === 0;
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', (event) => {
      const errors = [];
      const firstName = document.getElementById('firstName').value.trim();
      const lastName = document.getElementById('lastName').value.trim();
      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;

      if (!/^[a-zA-Z]{1,20}$/.test(firstName)) errors.push('First name must be 1-20 letters.');
      if (!/^[a-zA-Z]{1,20}$/.test(lastName)) errors.push('Last name must be 1-20 letters.');
      if (!/^[a-zA-Z0-9]{5,15}$/.test(username)) errors.push('Username must be 5-15 letters or numbers.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email is not valid.');
      if (/\s/.test(password)) errors.push('Password cannot contain spaces.');
      if (password.length < 8) errors.push('Password must be at least 8 characters.');
      if (!/[A-Z]/.test(password)) errors.push('Password must contain an uppercase letter.');
      if (!/[a-z]/.test(password)) errors.push('Password must contain a lowercase letter.');
      if (!/[0-9]/.test(password)) errors.push('Password must contain a digit.');
      if (!/[^A-Za-z0-9]/.test(password)) errors.push('Password must contain a special character.');
      if (password !== confirmPassword) errors.push('Passwords do not match.');

      if (errors.length > 0) {
        event.preventDefault();
        showErrors(errors);
      }
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      const identifier = document.getElementById('identifier').value.trim();
      const password = document.getElementById('password').value;
      if (!identifier || !password) {
        event.preventDefault();
        showErrors(['Please enter your username/email and password.']);
      }
    });
  }
})();