'use strict';

const form = document.getElementById('login-form');
const errorBox = document.getElementById('login-error');
const submitButton = document.getElementById('login-submit');
const API_BASE = (window.SIBUKU_API_URL || '/api').replace(/\/$/, '');

form.addEventListener('submit', async event => {
  event.preventDefault();
  errorBox.classList.add('d-none');
  submitButton.disabled = true;

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || 'Login gagal. Periksa kembali akun Anda.');
    }

    sessionStorage.setItem('sibukuToken', result.token);
    window.location.replace('/index.html');
  } catch (error) {
    errorBox.textContent = error.message || 'Tidak dapat terhubung ke server.';
    errorBox.classList.remove('d-none');
    submitButton.disabled = false;
  }
});
