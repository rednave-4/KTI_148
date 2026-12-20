document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  loadAdminStats();
  loadAdminAnnouncements();

  const searchInput = document.getElementById('admin-search');
  let searchDebounce = null;
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchDebounce);
      const q = e.target.value.trim();
      searchDebounce = setTimeout(() => {
        loadAdminAnnouncements(q);
      }, 350);
    });
  }

  document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch (err) {}
    window.location.href = '/admin/login.html';
  });
});

async function checkAuth() {
  try {
    const res = await fetch('/api/admin/auth/me');
    const data = await res.json();
    if (!data.loggedIn) window.location.href = '/admin/login.html';
  } catch (err) {
    window.location.href = '/admin/login.html';
  }
}

let adminChartInstance = null;

async function loadAdminStats() {
  try {
    const res = await fetch('/api/announcements/admin/stats');
    const result = await res.json();

    if (result.success && result.data) {
      document.getElementById('stat-total').textContent = result.data.total;
      document.getElementById('stat-aktif').textContent = result.data.aktif;
      document.getElementById('stat-selesai').textContent = result.data.selesai;
      document.getElementById('stat-draft').textContent = result.data.draft;
      const ctx = document.getElementById('categoryChart');
      if (ctx && result.data.chartCategories) {
        if (adminChartInstance) adminChartInstance.destroy();
        const labels = result.data.chartCategories.map(c => c.category.toUpperCase());
        const dataCounts = result.data.chartCategories.map(c => c.count);
        const bgColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];
        adminChartInstance = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: dataCounts,
              backgroundColor: bgColors,
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            plugins: {
              legend: { position: 'bottom', labels: { color: document.documentElement.classList.contains('dark') ? '#fff' : '#333' } }
            }
          }
        });
      }
    }
  } catch (err) { console.error('Gagal memuat statistik:', err); }
}

const categoryLabels = {
  umum: 'Umum',
  osis: 'OSIS',
  akademik: 'Akademik',
  lomba: 'Lomba',
  ekstrakurikuler: 'Ekstrakurikuler',
  lainnya: 'Lainnya'
};

async function loadAdminAnnouncements(searchQuery = '') {
  const tbody = document.getElementById('admin-tbody');
  if (tbody) {
    tbody.innerHTML = Array(5).fill(`
      <tr>
        <td><input type="checkbox" disabled></td>
        <td><div class="skeleton skeleton-text" style="width: 80%;"></div></td>
        <td><div class="skeleton skeleton-text" style="width: 50%;"></div></td>
        <td><div class="skeleton skeleton-text" style="width: 50%;"></div></td>
        <td><div class="skeleton skeleton-text" style="width: 60%;"></div></td>
        <td><div class="skeleton skeleton-text" style="width: 40%;"></div></td>
        <td><div class="skeleton skeleton-text" style="width: 90%;"></div></td>
      </tr>
    `).join('');
  }
  const selectAll = document.getElementById('select-all-ann');
  const bulkBtn = document.getElementById('execute-bulk-btn');
  if (selectAll) selectAll.checked = false;
  if (bulkBtn) bulkBtn.disabled = true;

  try {
    const trimmedQuery = String(searchQuery || '').trim();
    const url = trimmedQuery
      ? `/api/announcements/admin/list?search=${encodeURIComponent(trimmedQuery)}`
      : '/api/announcements/admin/list';
    const res = await fetch(url);
    const result = await res.json();

    if (result.success && result.data && result.data.length > 0) {
      tbody.innerHTML = '';

      result.data.forEach(item => {
        const status = (item.status || '').toLowerCase();
        const isPublished = status === 'published';
        const isPinned = item.is_pinned == 1;

        let badgeStyle = 'background: #fef9c3; color: #854d0e';
        if (isPublished) {
          badgeStyle = 'background: #dcfce7; color: #166534';
        } else if (status === 'archived') {
          badgeStyle = 'background: #f1f5f9; color: #475569';
        }

        const cat = (item.category || 'umum').toLowerCase();
        const catLabel = categoryLabels[cat] || cat;
        const pinBadge = isPinned
          ? `<span style="display:inline-block;margin-right:0.35rem;padding:0.15rem 0.45rem;border-radius:4px;font-size:0.7rem;font-weight:700;background:#fee2e2;color:#991b1b;">📌 PIN</span>`
          : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><input type="checkbox" class="ann-checkbox" value="${item.announcement_id}"></td>
          <td>
            ${pinBadge}<strong>${escapeHtml(item.title)}</strong><br>
            <small style="color:var(--text-light)">Oleh: ${escapeHtml(item.author_name || '-')}</small>
          </td>
          <td>${catLabel}</td>
          <td>${item.event_date ? String(item.event_date).split('T')[0] : '-'}</td>
          <td>${escapeHtml(item.location_name || '-')}</td>
          <td>
            <span style="padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.75rem; ${badgeStyle}">
              ${status.toUpperCase()}
            </span>
          </td>
          <td style="white-space: nowrap;">
            <button type="button" onclick="window.location.href='/admin/announcement-form.html?id=${item.announcement_id}'" class="btn" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; margin-right: 0.2rem;">Edit</button>
            <button type="button" onclick="window.location.href='/admin/announcement-form.html?clone=${item.announcement_id}'" class="btn btn-secondary" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; margin-right: 0.2rem; background: #e0f2fe; color: #0369a1;">Clone</button>
            <button type="button" onclick="deleteItem(${item.announcement_id})" class="btn btn-secondary" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; background: #fee2e2; color: #991b1b;">Hapus</button>
          </td>
        `;
        tbody.appendChild(tr);
      });

      setupBulkActions();
    } else {
      const emptyMessage = trimmedQuery ? 'Tidak ada hasil pencarian.' : 'Belum ada data pengumuman.';
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center;">${emptyMessage}</td></tr>`;
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #dc2626; padding: 1.5rem;">Gagal memuat data.</td></tr>`;
  }
}

function setupBulkActions() {
  const selectAll = document.getElementById('select-all-ann');
  const checkboxes = document.querySelectorAll('.ann-checkbox');
  const btn = document.getElementById('execute-bulk-btn');
  const actionSelect = document.getElementById('bulk-action-select');

  if (!selectAll || !btn || !actionSelect) return;

  const getCheckedValues = () =>
    Array.from(document.querySelectorAll('.ann-checkbox'))
      .filter(c => c.checked)
      .map(c => c.value);

  const syncButtonState = () => {
    const allBoxes = Array.from(document.querySelectorAll('.ann-checkbox'));
    const checkedCount = allBoxes.filter(c => c.checked).length;
    selectAll.checked = allBoxes.length > 0 && checkedCount === allBoxes.length;
    btn.disabled = checkedCount === 0;
  };

  selectAll.onchange = (e) => {
    document.querySelectorAll('.ann-checkbox').forEach(cb => {
      const row = cb.closest('tr');
      if (row && row.style.display === 'none') {
        cb.checked = false;
        return;
      }
      cb.checked = e.target.checked;
    });
    syncButtonState();
  };

  checkboxes.forEach(cb => {
    cb.onchange = syncButtonState;
  });

  btn.onclick = async () => {
    const action = actionSelect.value;
    if (!action) {
      showToast('Pilih aksi terlebih dahulu!', 'error');
      return;
    }

    const selectedIds = getCheckedValues();
    if (selectedIds.length === 0) {
      showToast('Pilih minimal satu data!', 'error');
      return;
    }

    const currentSearch = document.getElementById('admin-search')?.value.trim() || '';

    // ===== KHUSUS CLONE MASSAL =====
    if (action === 'clone') {
      if (selectedIds.length !== 1) {
        alert('Pilih TEPAT 1 pengumuman untuk Clone Massal.');
        return;
      }
      const countInput = prompt('Berapa kali pengumuman ini ingin di-clone? (1 - 50)', '10');
      if (countInput === null) return;
      const count = Number.parseInt(countInput, 10);
      if (Number.isNaN(count) || count < 1 || count > 50) {
        alert('Jumlah clone harus berupa angka antara 1 sampai 50.');
        return;
      }
      if (!confirm(`Yakin ingin membuat ${count} salinan (draft) dari pengumuman terpilih?`)) return;

      btn.disabled = true;
      btn.textContent = 'Meng-clone...';
      try {
        const res = await fetch('/api/announcements/admin/bulk-clone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: Number(selectedIds[0]), count })
        });
        const result = await res.json();
        if (result.success) {
          showToast(result.message || `${count} pengumuman berhasil di-clone.`, 'success');
          actionSelect.value = '';
          await Promise.all([loadAdminAnnouncements(currentSearch), loadAdminStats()]);
        } else {
          showToast(result.message || 'Gagal melakukan clone massal.', 'error');
        }
      } catch (err) {
        showToast('Terjadi kesalahan server saat clone massal.', 'error');
      } finally {
        btn.textContent = 'Terapkan ke yang Dipilih';
        syncButtonState();
      }
      return;
    }

    if (action === 'delete' && !confirm(`Yakin ingin menghapus ${selectedIds.length} pengumuman sekaligus?`)) {
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Memproses...';

    try {
      const res = await fetch('/api/announcements/admin/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, action })
      });
      const result = await res.json();

      if (result.success) {
        showToast(result.message || 'Aksi massal berhasil!', 'success');
        actionSelect.value = '';
        await Promise.all([loadAdminAnnouncements(currentSearch), loadAdminStats()]);
      } else {
        showToast(result.message || 'Gagal menerapkan aksi massal.', 'error');
      }
    } catch (err) {
      showToast('Terjadi kesalahan server.', 'error');
    } finally {
      btn.textContent = 'Terapkan ke yang Dipilih';
      syncButtonState();
    }
  };
}

async function deleteItem(id) {
  if (!confirm('Apakah Anda yakin ingin menghapus pengumuman ini?')) return;
  try {
    const res = await fetch(`/api/announcements/admin/${id}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.success) {
      const currentSearch = document.getElementById('admin-search')?.value.trim() || '';
      await Promise.all([loadAdminAnnouncements(currentSearch), loadAdminStats()]);
      showToast(result.message || 'Pengumuman berhasil dihapus.', 'success');
    } else {
      showToast(result.message || 'Gagal menghapus.', 'error');
    }
  } catch (err) {
    showToast('Terjadi kesalahan pada server.', 'error');
  }
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast-notification toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}