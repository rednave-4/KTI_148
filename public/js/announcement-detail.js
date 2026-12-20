document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    document.getElementById('detail-container').innerHTML = '<p>ID pengumuman tidak valid.</p>';
    return;
  }

  fetchAnnouncementDetail(id);
});

const categoryLabels = {
  umum: 'Umum',
  osis: 'OSIS',
  akademik: 'Akademik',
  lomba: 'Lomba',
  ekstrakurikuler: 'Ekstrakurikuler',
  lainnya: 'Lainnya'
};

function normalizeDescriptionLinks(html) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;

  wrapper.querySelectorAll('a[href]').forEach((anchor) => {
    const rawHref = (anchor.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#')) return;

    const hasScheme = /^(https?:\/\/|mailto:|tel:|\/)/i.test(rawHref);
    const fixedHref = hasScheme ? rawHref : `https://${rawHref}`;

    anchor.setAttribute('href', fixedHref);
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  });

  return wrapper.innerHTML;
}

async function fetchAnnouncementDetail(id) {
  const container = document.getElementById('detail-container');
  container.innerHTML = `
    <div class="skeleton skeleton-text" style="width: 20%; height: 2rem; margin-bottom: 1rem;"></div>
    <div class="skeleton skeleton-title" style="height: 2.5rem; width: 80%; margin-bottom: 1.5rem;"></div>
    <div class="skeleton skeleton-box" style="height: 120px; margin-bottom: 2rem;"></div>
    <div class="skeleton skeleton-text" style="width: 100%;"></div>
    <div class="skeleton skeleton-text" style="width: 95%;"></div>
    <div class="skeleton skeleton-text" style="width: 98%;"></div>
    <div class="skeleton skeleton-text" style="width: 40%;"></div>
  `;
  try {
    const response = await fetch(`/api/announcements/${id}`);
    const result = await response.json();

    if (result.success) {
      const item = result.data;
      document.title = `${item.title} - SMARIDASA`;
      const tempDesc = document.createElement('div');
      tempDesc.innerHTML = item.description || '';
      const plainDesc = (tempDesc.textContent || tempDesc.innerText || '').trim();
      const metaUpdates = {
        'og:title': item.title,
        'og:description': plainDesc.substring(0, 150) + (plainDesc.length > 150 ? '...' : ''),
        'og:image': item.image_path ? window.location.origin + item.image_path : window.location.origin + '/assets/images/hero-1.jpg',
        'og:url': window.location.href
      };
      Object.keys(metaUpdates).forEach(property => {
        let el = document.querySelector(`meta[property="${property}"]`);
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute('property', property);
          document.head.appendChild(el);
        }
        el.setAttribute('content', metaUpdates[property]);
      });
      const dateStr = new Date(item.event_date).toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
      const cat = (item.category || 'umum').toLowerCase();
      const catLabel = categoryLabels[cat] || cat;
      const shareUrl = window.location.href;
      const shareText = encodeURIComponent(`${item.title} - SMARIDASA`);
      const dateOnly = String(item.event_date).split('T')[0];
      const startDateTime = new Date(`${dateOnly}T${item.start_time}`);
      const endDateTime = item.end_time
        ? new Date(`${dateOnly}T${item.end_time}`)
        : new Date(startDateTime.getTime() + 60 * 60 * 1000);
      const formatGCal = (dateObj) => dateObj.toISOString().replace(/-|:|\.\d\d\d/g, '');
      const gcalDates = `${formatGCal(startDateTime)}/${formatGCal(endDateTime)}`;
      const gcalLocation = encodeURIComponent(item.location_name || 'SMA Negeri 10 Samarinda');
      const gcalTitle = encodeURIComponent(item.title);
      const gcalLink = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${gcalTitle}&dates=${gcalDates}&details=Buka+tautan+ini+untuk+info+lengkap:+${encodeURIComponent(shareUrl)}&location=${gcalLocation}`;
      const rawDesc = item.description || '';
      const sanitizedDesc = typeof DOMPurify !== 'undefined'
        ? DOMPurify.sanitize(rawDesc, { ADD_ATTR: ['target', 'rel'] })
        : escapeHtml(rawDesc);
      const cleanDesc = typeof DOMPurify !== 'undefined'
        ? normalizeDescriptionLinks(sanitizedDesc)
        : sanitizedDesc;

      container.innerHTML = `
        ${item.image_path ? `<img src="${item.image_path}" alt="Poster Kegiatan" style="width: 100%; max-height: 400px; object-fit: contain; background: #000; border-radius: 4px; margin-bottom: 1.5rem;">` : ''}
        <div style="margin-bottom: 0.75rem;">
          <span class="category-badge cat-${cat}" style="display:inline-block;padding:0.2rem 0.55rem;border-radius:20px;font-size:0.75rem;font-weight:600;text-transform:uppercase;">
            ${catLabel}
          </span>
        </div>

        <h1 style="color: var(--primary); margin-bottom: 1rem;">${escapeHtml(item.title)}</h1>

        <div class="detail-meta" style="background: var(--bg); border: 1px solid var(--border); padding: 1rem 1.25rem; border-radius: var(--radius); margin-bottom: 1.5rem; display: grid; gap: 0.4rem;">
          <p style="margin: 0;"><strong>📅 Tanggal:</strong> ${dateStr}</p>
          <p style="margin: 0;"><strong>⏰ Waktu:</strong> ${item.start_time || '-'} ${item.end_time ? 's.d. ' + item.end_time : ''}</p>
          <p style="margin: 0;"><strong>📍 Lokasi:</strong> ${escapeHtml(item.location_name || 'Area Sekolah')}
             ${item.location_id ? `<a href="/map.html?location_id=${item.location_id}" class="btn" style="margin-left: 1rem; padding: 0.3rem 0.8rem; font-size: 0.8rem;">Lihat Lokasi di Denah</a>` : ''}
          </p>
        </div>

        <div class="rich-text-content" style="line-height: 1.5; margin-bottom: 2rem; padding: 1rem 1.25rem; border-left: 3px solid var(--primary); border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); border-radius: var(--radius); background: var(--card, transparent);">
          ${cleanDesc}
        </div>

        <div style="border-top: 1px solid var(--border); padding-top: 1.25rem;">
          <p style="font-weight: 600; margin-bottom: 0.75rem; font-size: 0.95rem;">Bagikan Pengumuman:</p>
          <div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">
            <a href="https://wa.me/?text=${shareText}%20${encodeURIComponent(shareUrl)}"
               target="_blank" rel="noopener"
               class="btn" style="background:#25D366; font-size:0.85rem; padding:0.45rem 0.9rem;">
              WhatsApp
            </a>
            <a href="${gcalLink}" target="_blank" rel="noopener"
               class="btn btn-secondary" style="font-size:0.85rem; padding:0.45rem 0.9rem;">
              📅 Save to Calendar
            </a>
            <button type="button" id="copy-link-btn" class="btn btn-secondary" style="font-size:0.85rem; padding:0.45rem 0.9rem;">
              Salin Link
            </button>
            <a href="https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(shareUrl)}"
               target="_blank" rel="noopener"
               class="btn btn-secondary" style="font-size:0.85rem; padding:0.45rem 0.9rem;">
              X / Twitter
            </a>
          </div>
          <p id="copy-feedback" style="font-size:0.8rem; color:#16a34a; margin-top:0.5rem; display:none;">Link berhasil disalin!</p>
        </div>
      `;

      const copyBtn = document.getElementById('copy-link-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(shareUrl);
            const feedback = document.getElementById('copy-feedback');
            if (feedback) {
              feedback.style.display = 'block';
              setTimeout(() => feedback.style.display = 'none', 2000);
            }
          } catch (err) {
            const temp = document.createElement('input');
            temp.value = shareUrl;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            const feedback = document.getElementById('copy-feedback');
            if (feedback) {
              feedback.style.display = 'block';
              setTimeout(() => feedback.style.display = 'none', 2000);
            }
          }
        });
      }

      // --- SISTEM KOMENTAR V2 ---
      initComments(id);
    } else {
      container.innerHTML = '<p>Pengumuman tidak ditemukan atau sudah dihapus.</p>';
    }
  } catch (error) {
    container.innerHTML = '<p style="color: red;">Gagal memuat detail pengumuman.</p>';
  }
}

// ==========================================
// SISTEM KOMENTAR V2 (Balasan Admin + Like)
// ==========================================
function getClientToken() {
  let token = localStorage.getItem('smaridasa_client_token');
  if (!token) {
    token = 'tok_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('smaridasa_client_token', token);
  }
  return token;
}

async function checkIsAdmin() {
  try {
    const res = await fetch('/api/admin/auth/me', { credentials: 'include' });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.loggedIn);
  } catch {
    return false;
  }
}

async function initComments(announcementId) {
  const listEl = document.getElementById('comments-list');
  const formEl = document.getElementById('comment-form');
  if (!listEl || !formEl) return;

  const clientToken = getClientToken();
  const isAdmin = await checkIsAdmin();

  async function loadComments() {
    try {
      const res = await fetch(`/api/announcements/${announcementId}/comments?client_token=${encodeURIComponent(clientToken)}`);
      const result = await res.json();
      if (!result.success || !Array.isArray(result.data)) {
        listEl.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">Gagal memuat komentar.</p>';
        return;
      }

      const comments = result.data;
      if (comments.length === 0) {
        listEl.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">Belum ada komentar. Jadilah yang pertama bertanya!</p>';
        return;
      }

      const topLevel = comments.filter(c => !c.parent_id);
      const repliesMap = {};
      comments.filter(c => c.parent_id).forEach(r => {
        if (!repliesMap[r.parent_id]) repliesMap[r.parent_id] = [];
        repliesMap[r.parent_id].push(r);
      });

      listEl.innerHTML = '';
      topLevel.forEach(c => {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = renderCommentHTML(c, false);
        const replies = repliesMap[c.comment_id] || [];
        replies.forEach(r => {
          const rDiv = document.createElement('div');
          rDiv.innerHTML = renderCommentHTML(r, true);
          wrapper.appendChild(rDiv);
        });
        listEl.appendChild(wrapper);
      });

      bindCommentActions();
    } catch (err) {
      console.error(err);
      listEl.innerHTML = '<p style="color: red; font-size: 0.9rem;">Gagal memuat komentar.</p>';
    }
  }

  function renderCommentHTML(c, isReply) {
    const dateStr = new Date(c.created_at).toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const adminBadge = c.is_admin ? '<span class="admin-badge">Admin</span>' : '';
    const likeClass = c.liked_by_me ? 'liked' : '';
    const heart = c.liked_by_me ? '❤️' : '🤍';
    const adminButtons = isAdmin
      ? `
        <button type="button" class="reply-btn" data-reply="${c.comment_id}">↩ Balas</button>
        <button type="button" class="delete-btn" data-delete="${c.comment_id}">🗑 Hapus</button>
      `
      : '';

    return `
      <div class="comment-item ${isReply ? 'comment-reply' : ''}" data-comment-id="${c.comment_id}">
        <div class="comment-header">
          <div>
            <strong style="color: var(--primary); font-size: 0.9rem;">${escapeHtml(c.name)}</strong>
            ${adminBadge}
          </div>
          <small style="color: var(--text-light); font-size: 0.75rem;">${dateStr}</small>
        </div>
        <p style="font-size: 0.9rem; margin: 0.2rem 0 0 0; white-space: pre-line;">${escapeHtml(c.content)}</p>
        <div class="comment-actions">
          <button type="button" class="like-btn ${likeClass}" data-like="${c.comment_id}">
            ${heart} <span data-like-count="${c.comment_id}">${c.like_count || 0}</span>
          </button>
          ${adminButtons}
        </div>
        <div class="reply-form-slot" data-reply-slot="${c.comment_id}"></div>
      </div>
    `;
  }

  function bindCommentActions() {
    listEl.querySelectorAll('[data-like]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const commentId = btn.getAttribute('data-like');
        btn.disabled = true;
        try {
          const res = await fetch(`/api/announcements/${announcementId}/comments/${commentId}/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ client_token: clientToken })
          });
          const result = await res.json();
          if (result.success) {
            btn.classList.toggle('liked', result.liked);
            btn.innerHTML = `${result.liked ? '❤️' : '🤍'} <span data-like-count="${commentId}">${result.like_count}</span>`;
          }
        } catch (err) {
          console.error(err);
        } finally {
          btn.disabled = false;
        }
      });
    });

    listEl.querySelectorAll('[data-reply]').forEach(btn => {
      btn.addEventListener('click', () => {
        const commentId = btn.getAttribute('data-reply');
        const slot = listEl.querySelector(`[data-reply-slot="${commentId}"]`);
        if (!slot) return;
        if (slot.innerHTML.trim()) {
          slot.innerHTML = '';
          return;
        }
        slot.innerHTML = `
          <div class="reply-form">
            <textarea placeholder="Tulis balasan sebagai Admin..." rows="2"></textarea>
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="btn" style="font-size:0.8rem; padding:0.35rem 0.75rem;" data-send-reply="${commentId}">Kirim Balasan</button>
              <button type="button" class="btn btn-secondary" style="font-size:0.8rem; padding:0.35rem 0.75rem;" data-cancel-reply="${commentId}">Batal</button>
            </div>
          </div>
        `;
        slot.querySelector(`[data-cancel-reply="${commentId}"]`).onclick = () => { slot.innerHTML = ''; };
        slot.querySelector(`[data-send-reply="${commentId}"]`).onclick = async () => {
          const textarea = slot.querySelector('textarea');
          const content = textarea.value.trim();
          if (!content) return alert('Tulis balasan terlebih dahulu.');
          const btnSend = slot.querySelector(`[data-send-reply="${commentId}"]`);
          btnSend.disabled = true;
          btnSend.textContent = 'Mengirim...';
          try {
            const res = await fetch(`/api/announcements/${announcementId}/comments`, {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: 'Admin', content, parent_id: Number(commentId) })
            });
            const result = await res.json();
            if (result.success) {
              slot.innerHTML = '';
              loadComments();
            } else {
              alert(result.message || 'Gagal mengirim balasan.');
              btnSend.disabled = false;
              btnSend.textContent = 'Kirim Balasan';
            }
          } catch (err) {
            alert('Gagal terhubung ke server.');
            btnSend.disabled = false;
            btnSend.textContent = 'Kirim Balasan';
          }
        };
      });
    });

    listEl.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const commentId = btn.getAttribute('data-delete');
        if (!confirm('Hapus komentar ini (beserta balasannya)?')) return;
        try {
          const res = await fetch(`/api/announcements/${announcementId}/comments/${commentId}`, {
            method: 'DELETE',
            credentials: 'include'
          });
          const result = await res.json();
          if (result.success) {
            loadComments();
          } else {
            alert(result.message || 'Gagal menghapus komentar.');
          }
        } catch (err) {
          alert('Gagal terhubung ke server.');
        }
      });
    });
  }

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('comment-name');
    const contentInput = document.getElementById('comment-content');
    const submitBtn = formEl.querySelector('button[type="submit"]');
    const name = nameInput.value.trim();
    const content = contentInput.value.trim();
    if (!name || !content) return alert('Nama dan komentar wajib diisi.');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim...';
    try {
      const res = await fetch(`/api/announcements/${announcementId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content })
      });
      const result = await res.json();
      if (result.success) {
        contentInput.value = '';
        loadComments();
      } else {
        alert(result.message || 'Gagal mengirim komentar.');
      }
    } catch (err) {
      alert('Gagal terhubung ke server.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Kirim Komentar';
    }
  });

  loadComments();
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}