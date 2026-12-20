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
      const formatGCal = (dateObj) => {
        return dateObj.toISOString().replace(/-|:|\.\d\d\d/g, '');
      };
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

      const commentsList = document.getElementById('comments-list');
      const commentForm = document.getElementById('comment-form');

      async function loadComments() {
        try {
          const res = await fetch(`/api/announcements/${id}/comments`);
          const commentResult = await res.json();
          if (commentResult.success && commentResult.data.length > 0) {
            commentsList.innerHTML = commentResult.data.map(c => `
              <div style="background: var(--bg); padding: 0.75rem; border-radius: 6px; border: 1px solid var(--border);">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                  <strong style="color: var(--primary); font-size: 0.9rem;">${escapeHtml(c.name)}</strong>
                  <small style="color: var(--text-light); font-size: 0.75rem;">${new Date(c.created_at).toLocaleString('id-ID')}</small>
                </div>
                <p style="font-size: 0.9rem; margin: 0; white-space: pre-line;">${escapeHtml(c.content)}</p>
              </div>
            `).join('');
          } else {
            commentsList.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">Belum ada komentar. Jadilah yang pertama bertanya!</p>';
          }
        } catch (err) {
          console.error(err);
          if (commentsList) {
            commentsList.innerHTML = '<p style="color: #dc2626; font-size: 0.9rem;">Gagal memuat komentar.</p>';
          }
        }
      }

      loadComments();

      if (commentForm) {
        commentForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = commentForm.querySelector('button');
          btn.disabled = true;
          btn.textContent = 'Mengirim...';

          const name = document.getElementById('comment-name').value;
          const content = document.getElementById('comment-content').value;

          try {
            const res = await fetch(`/api/announcements/${id}/comments`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, content })
            });
            const postResult = await res.json();
            if (postResult.success) {
              commentForm.reset();
              loadComments();
            } else {
              alert(postResult.message);
            }
          } catch (err) {
            alert('Gagal mengirim komentar.');
          }

          btn.disabled = false;
          btn.textContent = 'Kirim Komentar';
        });
      }
    } else {
      container.innerHTML = '<p>Pengumuman tidak ditemukan atau sudah dihapus.</p>';
    }
  } catch (error) {
    container.innerHTML = '<p style="color: red;">Gagal memuat detail pengumuman.</p>';
  }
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