'use strict';

let editingBookId = null;

// ── Render tabel ──────────────────────────────────────────────────────────────
function renderBooks(filter = '') {
  const books    = DB.getBooks();
  const keyword  = filter.toLowerCase().trim();
  const filtered = keyword
    ? books.filter(b =>
        b.title.toLowerCase().includes(keyword)   ||
        b.author.toLowerCase().includes(keyword)  ||
        b.category.toLowerCase().includes(keyword))
    : books;

  const tbody = document.getElementById('books-tbody');
  const countLabel = document.getElementById('book-count');
  if (countLabel) {
    const available = books.reduce((sum, book) => sum + Number(book.stock || 0), 0);
    countLabel.textContent = `${filtered.length} dari ${books.length} judul · ${available} eksemplar tersedia`;
  }
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7">
      <div class="empty-state">
        <div class="empty-icon"><i class="bi bi-journal-x"></i></div>
        <p class="mb-0">Tidak ada buku ditemukan.</p>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(b => {
    const stockClass = b.stock === 0 ? 'stock-zero'
                      : b.stock <= 1 ? 'stock-low'
                      : 'stock-ok';
    return `
    <tr>
      <td class="text-muted small">${escHtml(b.id)}</td>
      <td><span class="cell-primary">${escHtml(b.title)}</span><span class="cell-secondary">${escHtml(b.publisher || 'Penerbit belum diisi')}</span></td>
      <td>${escHtml(b.author)}</td>
      <td><span class="badge rounded-pill badge-category">${escHtml(b.category)}</span></td>
      <td>${b.year}</td>
      <td class="stock-cell"><span class="${stockClass}">${b.stock} / ${b.total}</span><div class="stock-meter" aria-label="${b.stock} dari ${b.total} eksemplar tersedia"><span style="width:${b.total ? Math.max(0, Math.min(100, b.stock / b.total * 100)) : 0}%"></span></div></td>
      <td>
        <button class="btn btn-sm btn-outline-secondary icon-action me-1 mb-1" onclick="openEditBook('${b.id}')" aria-label="Ubah ${escHtml(b.title)}" title="Ubah buku">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger icon-action mb-1" onclick="deleteBook('${b.id}')" aria-label="Hapus ${escHtml(b.title)}" title="Hapus buku">
          <i class="bi bi-trash3"></i>
        </button>
      </td>
    </tr>`;
  }).join('');
}

// ── Add / Edit ────────────────────────────────────────────────────────────────
function openAddBook() {
  editingBookId = null;
  document.getElementById('bookModalLabel').textContent = 'Tambah Buku';
  document.getElementById('book-form').reset();
  document.getElementById('book-id-field').value = '';
  openModal('bookModal');
}

function openEditBook(id) {
  const book = DB.getBooks().find(b => b.id === id);
  if (!book) return;
  editingBookId = id;
  document.getElementById('bookModalLabel').textContent = 'Edit Buku';
  document.getElementById('book-id-field').value  = book.id;
  document.getElementById('book-title').value     = book.title;
  document.getElementById('book-author').value    = book.author;
  document.getElementById('book-category').value  = book.category;
  document.getElementById('book-year').value      = book.year;
  document.getElementById('book-total').value     = book.total;
  openModal('bookModal');
}

async function saveBook() {
  const title    = document.getElementById('book-title').value.trim();
  const author   = document.getElementById('book-author').value.trim();
  const category = document.getElementById('book-category').value.trim();
  const year     = parseInt(document.getElementById('book-year').value);
  const total    = parseInt(document.getElementById('book-total').value);

  if (!title || !author || !category || isNaN(year) || isNaN(total)) {
    showToast('Semua field wajib diisi!', 'danger'); return;
  }
  if (total < 0) {
    showToast('Stok total tidak boleh negatif!', 'danger'); return;
  }
  if (year < 1900 || year > new Date().getFullYear() + 1) {
    showToast('Tahun tidak valid!', 'danger'); return;
  }

  const books = DB.getBooks();

  if (editingBookId) {
    const idx  = books.findIndex(b => b.id === editingBookId);
    if (idx === -1) return;
    const old  = books[idx];
    const diff = total - old.total;
    const newStock = Math.max(0, old.stock + diff);
    books[idx] = { ...old, title, author, category, year, total, stock: newStock };
    try { await DB.saveBooks(books); } catch (_) { return; }
    showToast(`Buku "${title}" berhasil diperbarui.`, 'success');
  } else {
    const newBook = {
      id:       generateId('B', books),
      title, author, category, year,
      total,
      stock:    total,
    };
    books.push(newBook);
    try { await DB.saveBooks(books); } catch (_) { return; }
    showToast(`Buku "${title}" berhasil ditambahkan.`, 'success');
  }

  closeModal('bookModal');
  renderBooks(document.getElementById('search-book').value);
}

// ── Delete ────────────────────────────────────────────────────────────────────
async function deleteBook(id) {
  const borrowings = DB.getBorrowings();
  const hasActive  = borrowings.some(l => l.bookId === id && l.status === 'Dipinjam');
  if (hasActive) {
    showToast('Buku tidak dapat dihapus karena masih dipinjam!', 'danger');
    return;
  }
  const book = DB.getBooks().find(b => b.id === id);
  if (!book) return;
  if (!confirm(`Hapus buku "${book.title}"? Tindakan ini tidak dapat dibatalkan.`)) return;

  const books = DB.getBooks().filter(b => b.id !== id);
  try { await DB.saveBooks(books); } catch (_) { return; }
  showToast(`Buku "${book.title}" berhasil dihapus.`, 'success');
  renderBooks(document.getElementById('search-book').value);
}

// ── Escape HTML ───────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('btn-reset').addEventListener('click', async () => {
    if (!confirm('Reset semua data ke kondisi awal? Semua perubahan akan hilang.')) return;
    try { await resetData(); renderBooks(); showToast('Data berhasil direset ke kondisi awal.', 'warning'); }
    catch (e) { showToast(e.message, 'danger'); }
  });
  try { await DB.ready; } catch (_) { return; }
  renderBooks();

  document.getElementById('search-book').addEventListener('input', e => {
    renderBooks(e.target.value);
  });

  document.getElementById('btn-add-book').addEventListener('click', openAddBook);
  document.getElementById('btn-save-book').addEventListener('click', saveBook);

});
