// Isi URL API Render sebelum deploy frontend ke Vercel.
// Contoh: https://sibuku-api.onrender.com/api
const isLocalFrontend = ['localhost', '127.0.0.1'].includes(window.location.hostname);
window.SIBUKU_API_URL = isLocalFrontend
  ? 'http://localhost:5000/api'
  : '';
