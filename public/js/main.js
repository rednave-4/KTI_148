const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') {
  document.documentElement.classList.add('dark');
}

document.addEventListener('DOMContentLoaded', () => {
  const navLinks = document.querySelector('.nav-links');
  if (navLinks) {
    const searchLi = document.createElement('li');
    searchLi.innerHTML = `<a href="#" id="open-search" style="font-size:1.1rem;" aria-label="Pencarian Global">🔍</a>`;
    navLinks.insertBefore(searchLi, navLinks.firstChild);
    const overlay = document.createElement('div');
    overlay.className = 'global-search-overlay';
    overlay.innerHTML = `
      <div class="global-search-box">
        <input type="text" class="global-search-input" id="global-search-input" placeholder="Cari pengumuman, gedung, atau kontak...">
        <div class="global-search-results" id="global-search-results"></div>
      </div>
    `;
    document.body.appendChild(overlay);
    const input = document.getElementById('global-search-input');
    const resultsDiv = document.getElementById('global-search-results');
    const openSearchBtn = document.getElementById('open-search');
    let searchTimeout = null;

    const closeSearch = () => {
      overlay.classList.remove('active');
      if (input) input.value = '';
      if (resultsDiv) resultsDiv.innerHTML = '';
    };

    openSearchBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      overlay.classList.add('active');
      input?.focus();
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSearch();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) {
        closeSearch();
      }
    });

    input?.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      const q = e.target.value.trim();
      if (q.length < 2) {
        resultsDiv.innerHTML = '';
        return;
      }

      searchTimeout = setTimeout(async () => {
        resultsDiv.innerHTML = '<div style="padding:1rem; text-align:center; color:var(--text-light);">Mencari...</div>';
        try {
          const res = await fetch(`/api/announcements/search/global?q=${encodeURIComponent(q)}`);
          const result = await res.json();

          if (result.data && result.data.length > 0) {
            resultsDiv.innerHTML = result.data.map(item => {
              let url = '#';
              let badgeClass = '';
              let badgeText = '';

              if (item.type === 'pengumuman') {
                url = `/announcement-detail.html?id=${encodeURIComponent(item.id)}`;
                badgeClass = 'badge-pengumuman';
                badgeText = 'Pengumuman';
              } else if (item.type === 'lokasi') {
                url = `/map.html?location_id=${encodeURIComponent(item.id)}`;
                badgeClass = 'badge-lokasi';
                badgeText = 'Lokasi';
              } else if (item.type === 'kontak') {
                url = `/contacts.html`;
                badgeClass = 'badge-kontak';
                badgeText = 'Kontak';
              }

              return `
                <a href="${url}" class="search-item">
                  <span>${escapeHtml(item.name)}</span>
                  <span class="search-badge ${badgeClass}">${badgeText}</span>
                </a>
              `;
            }).join('');
          } else {
            resultsDiv.innerHTML = '<div style="padding:1rem; text-align:center; color:var(--text-light);">Tidak ada hasil ditemukan.</div>';
          }
        } catch (err) {
          resultsDiv.innerHTML = '<div style="padding:1rem; color:red;">Terjadi kesalahan.</div>';
        }
      }, 400);
    });
  }

  fetchLatestAnnouncements();
  updateAuthNav();
  setupThemeToggle();
});
async function updateAuthNav() {
  const nav = document.querySelector('.nav-links');
  if (!nav) return;

  try {
    const res = await fetch('/api/admin/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) return;

    const data = await res.json();

    const loginLi = Array.from(nav.querySelectorAll('li')).find((li) => {
      const a = li.querySelector('a');
      return a && /login\.html/i.test(a.getAttribute('href') || '');
    });

    const oldDash = document.getElementById('admin-dashboard-link');
    if (oldDash) oldDash.remove();

    if (data && data.loggedIn) {
      if (loginLi) loginLi.remove();

      const li = document.createElement('li');
      li.id = 'admin-dashboard-link';
      li.innerHTML = `<a href="/admin/dashboard.html" style="font-weight: 600;">Dashboard</a>`;
      nav.appendChild(li);
    } else {
      if (!loginLi) {
        const li = document.createElement('li');
        li.innerHTML = `<a href="/admin/login.html">Login</a>`;
        nav.appendChild(li);
      }
    }
  } catch (err) {
    console.warn('Gagal cek status login:', err);
  }
}

function setupThemeToggle() {
  const themeToggleBtn = document.getElementById('theme-toggle');
  if (!themeToggleBtn) return;

  if (themeToggleBtn.dataset.themeBound === '1') {
    const isDark = document.documentElement.classList.contains('dark');
    themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
    return;
  }
  themeToggleBtn.dataset.themeBound = '1';

  const updateThemeIcon = () => {
    const isDark = document.documentElement.classList.contains('dark');
    themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  };

  updateThemeIcon();

  themeToggleBtn.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    updateThemeIcon();
  });
}

async function fetchLatestAnnouncements() {
  const container = document.getElementById('latest-announcements-container');
  if (!container) return;

  container.innerHTML = Array(3).fill(`
    <div class="card" style="margin-bottom: 1rem;">
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-text" style="width: 40%;"></div>
      <div class="skeleton skeleton-text" style="width: 90%; margin-top: 1rem;"></div>
      <div class="skeleton skeleton-text" style="width: 80%;"></div>
    </div>
  `).join('');

  try {
    const response = await fetch('/api/announcements');
    const result = await response.json();

    if (result.success && result.data.length > 0) {
      container.innerHTML = '';
      const latest = result.data.slice(0, 3);

      latest.forEach((item) => {
        const dateStr = new Date(item.event_date).toLocaleDateString('id-ID', {
          day: 'numeric', month: 'long', year: 'numeric'
        });

        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = DOMPurify.sanitize(item.description || '');
        const cleanText = tempDiv.textContent || tempDiv.innerText || "";
        const excerpt = cleanText.substring(0, 100) + '...';

        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
          <h3 style="margin-bottom: 0.5rem; color: var(--primary);">${escapeHtml(item.title)}</h3>
          <p style="font-size: 0.85rem; color: var(--text-light); margin-bottom: 1rem;">
            📅 ${dateStr} | 📍 ${escapeHtml(item.location_name || 'Area Sekolah')}
          </p>
          <p style="margin-bottom: 1.5rem; font-size: 0.95rem;">${escapeHtml(excerpt)}</p>
          <a href="/announcement-detail.html?id=${item.announcement_id}" class="btn" style="font-size: 0.85rem; padding: 0.4rem 0.8rem;">Baca Selengkapnya</a>
        `;
        container.appendChild(card);
      });
    } else {
      container.innerHTML = '<p style="color: var(--text-light);">Belum ada pengumuman yang diterbitkan.</p>';
    }
  } catch (error) {
    console.error('Gagal memuat pengumuman:', error);
    container.innerHTML = '<p style="color: red;">Gagal terhubung ke server.</p>';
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