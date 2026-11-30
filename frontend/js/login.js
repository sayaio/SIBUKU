'use strict';

const API_BASE = window.SIBUKU_API_URL || 'https://sibuku-production.up.railway.app/api';

const form = document.getElementById('login-form');
const errorBox = document.getElementById('login-error');
const submitButton = document.getElementById('login-submit');

form.addEventListener('submit', async event => {
  event.preventDefault();
  errorBox.classList.add('d-none');
  submitButton.disabled = true;

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || 'Login gagal. Periksa kembali akun Anda.');
    }

    if (result.token) {
      sessionStorage.setItem('sibuku_token', result.token);
    }

window.location.replace('/index.html');

    window.location.replace('/index.html');
  } catch (error) {
    errorBox.textContent = error.message || 'Tidak dapat terhubung ke server.';
    errorBox.classList.remove('d-none');
    submitButton.disabled = false;
  }
});