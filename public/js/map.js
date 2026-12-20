document.addEventListener('DOMContentLoaded', () => {
  initMapSystem();
});

let currentActiveElement = null;
let publicMapData = {};

let mapScale = 1;
let mapX = 0;
let mapY = 0;
let startX = 0;
let startY = 0;

function getSvgContainer() {
  return document.getElementById('svg-container');
}

function getViewport() {
  return document.getElementById('map-viewport') || document.querySelector('.svg-viewport') || getSvgContainer()?.parentElement;
}

function applyMapTransform() {
  const el = getSvgContainer();
  if (!el) return;
  el.style.transform = `translate(${mapX}px, ${mapY}px) scale(${mapScale})`;
}

function zoomBy(delta, centerX, centerY) {
  const prev = mapScale;
  mapScale = Math.min(4, Math.max(0.5, mapScale + delta));

  if (centerX != null && centerY != null) {
    const ratio = mapScale / prev;
    mapX = centerX - (centerX - mapX) * ratio;
    mapY = centerY - (centerY - mapY) * ratio;
  }

  applyMapTransform();
}

function resetMapTransform() {
  mapScale = 1;
  mapX = 0;
  mapY = 0;
  applyMapTransform();
}

function setupMapZoom() {
  const viewport = getViewport();
  const container = getSvgContainer();

  const zoomInBtn = document.getElementById('zoom-in') || document.getElementById('zoom-in-btn');
  const zoomOutBtn = document.getElementById('zoom-out') || document.getElementById('zoom-out-btn');
  const zoomResetBtn = document.getElementById('zoom-reset') || document.getElementById('zoom-reset-btn');
  const fullscreenBtn = document.getElementById('btn-fullscreen');
  const exitFullscreenBtn = document.getElementById('btn-exit-fullscreen');

  if (zoomInBtn) zoomInBtn.addEventListener('click', () => zoomBy(0.25));
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => zoomBy(-0.25));
  if (zoomResetBtn) zoomResetBtn.addEventListener('click', resetMapTransform);

  if (viewport) {
    const syncFullscreenButton = () => {
      if (!fullscreenBtn) return;
      const isFs = viewport.classList.contains('is-fullscreen');
      fullscreenBtn.textContent = isFs ? '✖' : '⛶';
      fullscreenBtn.title = isFs ? 'Keluar Layar Penuh' : 'Layar Penuh';
    };

    const toggleFullscreen = (forceExit = false) => {
      if (forceExit) {
        viewport.classList.remove('is-fullscreen');
        syncFullscreenButton();
        return;
      }
      viewport.classList.toggle('is-fullscreen');
      if (viewport.classList.contains('is-fullscreen')) {
        resetMapTransform();
      }
      syncFullscreenButton();
    };

    if (fullscreenBtn) fullscreenBtn.addEventListener('click', () => toggleFullscreen());
    if (exitFullscreenBtn) exitFullscreenBtn.addEventListener('click', () => toggleFullscreen(true));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && viewport.classList.contains('is-fullscreen')) {
        toggleFullscreen(true);
      }
    });
  }

  if (!viewport || !container) return;
  viewport.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;

    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    zoomBy(e.deltaY < 0 ? 0.15 : -0.15, cx, cy);
  }, { passive: false });

  let isDragging = false;
  let hasDragged = false;
  let initialPinchDistance = 0;

  // Momentum / efek meluncur saat pan dilepas
  let velX = 0;
  let velY = 0;
  let lastMoveTime = 0;
  let inertiaFrame = null;

  const stopInertia = () => {
    if (inertiaFrame) {
      cancelAnimationFrame(inertiaFrame);
      inertiaFrame = null;
    }
  };

  const startInertia = () => {
    stopInertia();
    const friction = 0.92;
    const step = () => {
      if (Math.abs(velX) < 0.2 && Math.abs(velY) < 0.2) {
        velX = 0;
        velY = 0;
        inertiaFrame = null;
        return;
      }
      mapX += velX;
      mapY += velY;
      velX *= friction;
      velY *= friction;
      applyMapTransform();
      inertiaFrame = requestAnimationFrame(step);
    };
    inertiaFrame = requestAnimationFrame(step);
  };

  viewport.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    stopInertia();
    isDragging = true;
    hasDragged = false;
    velX = 0;
    velY = 0;
    lastMoveTime = performance.now();
    startX = e.clientX - mapX;
    startY = e.clientY - mapY;
    viewport.classList.add('is-panning', 'dragging');
    container.classList.add('dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const nextX = e.clientX - startX;
    const nextY = e.clientY - startY;
    const dx = nextX - mapX;
    const dy = nextY - mapY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      hasDragged = true;
    }

    const now = performance.now();
    const dt = Math.max(8, now - lastMoveTime);
    velX = (dx / dt) * 16;
    velY = (dy / dt) * 16;
    lastMoveTime = now;

    mapX = nextX;
    mapY = nextY;
    applyMapTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    viewport.classList.remove('is-panning', 'dragging');
    container.classList.remove('dragging');
    startInertia();

    setTimeout(() => { hasDragged = false; }, 50);
  });

  container.addEventListener('click', (e) => {
    if (hasDragged) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  container.addEventListener('touchstart', (e) => {
    stopInertia();
    if (e.touches.length === 1) {
      isDragging = true;
      hasDragged = false;
      velX = 0;
      velY = 0;
      lastMoveTime = performance.now();
      startX = e.touches[0].clientX - mapX;
      startY = e.touches[0].clientY - mapY;
      container.classList.add('dragging');
    } else if (e.touches.length === 2) {
      isDragging = false;
      container.classList.remove('dragging');
      initialPinchDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isDragging) {
      const nextX = e.touches[0].clientX - startX;
      const nextY = e.touches[0].clientY - startY;
      const dx = nextX - mapX;
      const dy = nextY - mapY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) hasDragged = true;

      const now = performance.now();
      const dt = Math.max(8, now - lastMoveTime);
      velX = (dx / dt) * 16;
      velY = (dy / dt) * 16;
      lastMoveTime = now;

      mapX = nextX;
      mapY = nextY;
      applyMapTransform();
    } else if (e.touches.length === 2 && initialPinchDistance > 0) {
      if (e.cancelable) e.preventDefault();
      const currentDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = currentDistance / initialPinchDistance;
      const rect = viewport.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      // Lebih responsif: 0.15 per gerakan pinch
      zoomBy(factor > 1 ? 0.15 : -0.15, cx, cy);
      initialPinchDistance = currentDistance;
    }
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) initialPinchDistance = 0;
    if (e.touches.length === 0) {
      if (isDragging) startInertia();
      isDragging = false;
      container.classList.remove('dragging');
      setTimeout(() => { hasDragged = false; }, 50);
    }
  });
}

async function initMapSystem() {
  const mapSelect = document.getElementById('map-select');
  const searchInput = document.getElementById('map-search-input');

  if (!mapSelect) return;

  try {
    const res = await fetch('/api/locations/public-map-mapping');
    const result = await res.json();
    if (result.success) {
      publicMapData = {};
      result.data.forEach((item) => {
        publicMapData[item.svg_element_id] = {
          name: item.name,
          location_id: item.location_id
        };
      });
    }
  } catch (err) {
    console.error('Gagal load mapping publik:', err);
  }

  const initialSvgPath = mapSelect.options[mapSelect.selectedIndex].getAttribute('data-svg');
  await loadSvgMap(initialSvgPath);

  setupRouteNavigation();

  mapSelect.addEventListener('change', async (e) => {
    const svgPath = e.target.options[e.target.selectedIndex].getAttribute('data-svg');
    await loadSvgMap(svgPath);
  });

  if (searchInput) setupSearch(searchInput);
  setupMapZoom();

  const urlParams = new URLSearchParams(window.location.search);
  const targetLocationId = urlParams.get('location_id');
  if (targetLocationId) {
    navigateToLocationId(targetLocationId);
  }
}

async function loadSvgMap(svgPath) {
  const container = getSvgContainer();
  if (!container) return;

  container.innerHTML = '<p style="color: var(--text-light);">Memuat denah...</p>';

  try {
    const response = await fetch(svgPath);
    if (!response.ok) throw new Error('File SVG tidak ditemukan.');

    const svgContent = await response.text();
    container.innerHTML = svgContent;
    currentActiveElement = null;
    document.querySelectorAll('.map-location-highlight').forEach((n) => n.remove());
    resetMapTransform();
    await bindSvgElements();
  } catch (error) {
    console.error('Gagal memuat peta SVG:', error);
    container.innerHTML = `
      <div style="text-align: center; color: #dc2626;">
        <p>⚠️ Denah SVG belum tersedia untuk tampilan ini.</p>
        <small style="color: var(--text-light);">Pastikan file SVG ada di folder public${svgPath}</small>
      </div>
    `;
  }
}

function isGenericSvgId(id) {
  return false;
}

function findMeaningfulTarget(el) {
  const selector =
    '[id^="Gedung-"], [id^="building-"], [id^="room-"], [id^="Ruang-"], [id^="Ruangan-"], ' +
    '[id^="facility-"], [id^="Lapangan-"], [id^="Masjid-"], [id^="Parkiran-"], [id^="Pos-"], ' +
    '[id^="Wisma-"], [id^="WIsma-"], [id^="Toilet-"], [id^="Tangga-"], [id^="OSN-"], [id^="Unit-"]';

  return el.closest(selector) || el;
}

async function bindSvgElements() {
  try {
    const svgRoot = document.querySelector('#svg-container svg');
    if (!svgRoot) return;

    const tooltip = document.getElementById('map-tooltip');
    const allElements = svgRoot.querySelectorAll('[id]');

    allElements.forEach((el) => {
      const elementId = el.getAttribute('id');
      if (!elementId || elementId === 'layer1' || elementId === 'svg1') return;

      el.classList.add('map-location');
      el.style.cursor = 'pointer';

      el.addEventListener('mouseenter', () => {
        const meaningful = findMeaningfulTarget(el);
        const targetId = meaningful.getAttribute('id') || elementId;
        const data = publicMapData[targetId] || publicMapData[elementId];
        if (data && tooltip) {
          tooltip.textContent = data.name;
          tooltip.style.display = 'block';
        }
      });

      el.addEventListener('mousemove', (e) => {
        if (tooltip && tooltip.style.display === 'block') {
          tooltip.style.left = `${e.clientX + 15}px`;
          tooltip.style.top = `${e.clientY + 15}px`;
        }
      });

      el.addEventListener('mouseleave', () => {
        if (tooltip) tooltip.style.display = 'none';
      });

      el.addEventListener('click', (e) => {
        e.stopPropagation();

        const meaningful = findMeaningfulTarget(el);
        const id = meaningful.getAttribute('id');

        highlightSvgElement(meaningful);
        fetchLocationDetailBySvgId(id);
      });
    });
  } catch (err) {
    console.error('Gagal binding elemen SVG:', err);
  }
}

function highlightSvgElement(el) {
  document.querySelectorAll('.map-location-highlight').forEach((n) => n.remove());

  if (currentActiveElement) {
    currentActiveElement.classList.remove('active');
  }

  currentActiveElement = el || null;
  if (!el) return;

  el.classList.add('active');

  try {
    const svg = el.ownerSVGElement;
    if (!svg) return;

    const bbox = el.getBBox();
    const ns = 'http://www.w3.org/2000/svg';
    const rect = document.createElementNS(ns, 'rect');

    rect.setAttribute('class', 'map-location-highlight');
    rect.setAttribute('x', String(bbox.x - 6));
    rect.setAttribute('y', String(bbox.y - 6));
    rect.setAttribute('width', String(bbox.width + 12));
    rect.setAttribute('height', String(bbox.height + 12));
    rect.setAttribute('fill', 'none');
    rect.setAttribute('stroke', '#f59e0b');
    rect.setAttribute('stroke-width', '5');
    rect.setAttribute('rx', '6');
    rect.setAttribute('ry', '6');
    rect.setAttribute('pointer-events', 'none');
    rect.style.filter = 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.9))';

    svg.appendChild(rect);
  } catch (err) {
    console.warn('Gagal membuat highlight:', err);
  }
}

async function fetchLocationDetailBySvgId(svgElementId) {
  const typeBadge = document.getElementById('info-type');
  const titleEl = document.getElementById('info-title');
  const descEl = document.getElementById('info-description');
  const extraEl = document.getElementById('info-extra');

  if (!svgElementId) return;

  try {
    const response = await fetch(`/api/locations/by-svg/${encodeURIComponent(svgElementId)}`);
    const result = await response.json();

    if (result.success && result.data) {
      const loc = result.data;
      typeBadge.innerText = loc.location_type || 'LOKASI';
      titleEl.innerText = loc.name;
      descEl.innerText = loc.description || 'Tidak ada deskripsi tambahan.';
      renderLocationPhoto(loc.photo_url);

      let htmlExtra = '';
      if (loc.parent_name && loc.parent_name !== 'SMA Negeri 10 Samarinda') {
        htmlExtra += `<p style="font-size: 0.85rem; color: var(--text-light); margin-bottom: 0.75rem;"><strong>Bagian dari:</strong> ${escapeHtml(loc.parent_name)}</p>`;
      }

      htmlExtra += `
        <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem;">
          <a href="/announcements.html?search=${encodeURIComponent(loc.name)}" class="btn" style="font-size: 0.8rem; padding: 0.5rem; text-align: center;">
            📢 Lihat Pengumuman di Sini
          </a>
          <button type="button" onclick="copyLocationLink(${loc.location_id})" class="btn btn-secondary" style="font-size: 0.8rem; padding: 0.5rem;">
            🔗 Bagikan Tautan Lokasi
          </button>
        </div>
      `;
      extraEl.innerHTML = htmlExtra;
    } else {
      typeBadge.innerText = 'LOKASI';
      titleEl.innerText = svgElementId.replace(/-/g, ' ').toUpperCase();
      descEl.innerText = 'Detail informasi lokasi ini belum terdaftar di database.';
      renderLocationPhoto('');
      extraEl.innerHTML = '';
    }
  } catch (err) {
    console.error('Gagal mengambil data detail lokasi:', err);
    typeBadge.innerText = 'LOKASI';
    titleEl.innerText = svgElementId.replace(/-/g, ' ').toUpperCase();
    descEl.innerText = 'Gagal memuat data lokasi dari server.';
    renderLocationPhoto('');
    extraEl.innerHTML = '';
  }
}

window.copyLocationLink = function (locationId) {
  const url = `${window.location.origin}/map.html?location_id=${locationId}`;
  navigator.clipboard.writeText(url).then(() => {
    alert('Tautan lokasi berhasil disalin!');
  }).catch(() => {
    alert('Gagal menyalin tautan.');
  });
};

function setupSearch(searchInput) {
  const dropdown = document.getElementById('search-results');
  if (!dropdown) return;

  let debounceTimeout = null;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimeout);
    const query = e.target.value.trim();

    if (query.length < 2) {
      dropdown.style.display = 'none';
      return;
    }

    debounceTimeout = setTimeout(async () => {
      try {
        const response = await fetch(`/api/locations/search?q=${encodeURIComponent(query)}`);
        const result = await response.json();

        if (result.success && result.data.length > 0) {
          dropdown.innerHTML = '';
          result.data.forEach((item) => {
            const div = document.createElement('div');
            div.className = 'search-result-item';
            div.innerHTML = `
              <strong>${escapeHtml(item.name)}</strong>
              <small>${item.location_type}${item.parent_name ? ' • ' + escapeHtml(item.parent_name) : ''}</small>
            `;
            div.addEventListener('click', () => {
              dropdown.style.display = 'none';
              searchInput.value = item.name;
              navigateToLocationItem(item);
            });
            dropdown.appendChild(div);
          });
          dropdown.style.display = 'block';
        } else {
          dropdown.innerHTML =
            '<div class="search-result-item" style="color: var(--text-light);">Lokasi tidak ditemukan</div>';
          dropdown.style.display = 'block';
        }
      } catch (err) {
        console.error('Error saat melakukan pencarian:', err);
      }
    }, 300);
  });

  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}

async function navigateToLocationItem(item) {
  if (item.svg_path) {
    const mapSelect = document.getElementById('map-select');
    if (mapSelect) {
      for (let i = 0; i < mapSelect.options.length; i++) {
        if (mapSelect.options[i].getAttribute('data-svg') === item.svg_path) {
          mapSelect.selectedIndex = i;
          await loadSvgMap(item.svg_path);
          break;
        }
      }
    }
  }

  if (item.svg_element_id) {
    await new Promise((r) => requestAnimationFrame(r));
    let el = document.getElementById(item.svg_element_id);
    if (!el) {
      await new Promise((r) => setTimeout(r, 80));
      el = document.getElementById(item.svg_element_id);
    }
    if (el) highlightSvgElement(el);
  }

  const typeEl = document.getElementById('info-type');
  const titleEl = document.getElementById('info-title');
  const descEl = document.getElementById('info-description');
  const extraEl = document.getElementById('info-extra');

  if (typeEl) typeEl.innerText = item.location_type || 'RUANGAN';
  if (titleEl) titleEl.innerText = item.name || 'Lokasi';
  if (descEl) descEl.innerText = item.description || 'Tidak ada deskripsi tambahan.';
  renderLocationPhoto(item.photo_url);
  if (extraEl) {
    if (item.parent_name && item.parent_name !== 'SMA Negeri 10 Samarinda') {
      extraEl.innerHTML = `<p style="font-size: 0.85rem; color: var(--text-light);"><strong>Bagian dari:</strong> ${escapeHtml(item.parent_name)}</p>`;
    } else {
      extraEl.innerHTML = '';
    }
  }
}

async function navigateToLocationId(locationId) {
  if (!locationId) return;

  try {
    const response = await fetch(`/api/locations/${locationId}/navigation`);
    const result = await response.json();

    if (result.success && result.map_info) {
      const mapInfo = result.map_info;
      const loc = result.location;

      await navigateToLocationItem({
        name: loc.name,
        location_type: loc.location_type,
        description: loc.description,
        photo_url: loc.photo_url,
        parent_name: loc.parent_name || null,
        svg_path: mapInfo.svg_path,
        svg_element_id: mapInfo.svg_element_id
      });
      return;
    }

    const res2 = await fetch(`/api/locations/${locationId}`);
    const result2 = await res2.json();
    if (result2.success && result2.data) {
      const loc = result2.data;
      document.getElementById('info-type').innerText = loc.location_type || 'LOKASI';
      document.getElementById('info-title').innerText = loc.name || 'Lokasi';
      document.getElementById('info-description').innerText =
        loc.description || 'Detail lokasi tersedia, tetapi elemen denah belum dipetakan.';
      renderLocationPhoto(loc.photo_url);
      document.getElementById('info-extra').innerHTML =
        loc.parent_name && loc.parent_name !== 'SMA Negeri 10 Samarinda'
          ? `<p style="font-size: 0.85rem; color: var(--text-light);"><strong>Bagian dari:</strong> ${escapeHtml(loc.parent_name)}</p>`
          : '';
    }
  } catch (err) {
    console.error('Gagal melakukan navigasi otomatis dari URL:', err);
  }
}

function renderLocationPhoto(url) {
  const wrap = document.getElementById('info-photo-wrap');
  const img = document.getElementById('info-photo');
  if (!wrap || !img) return;

  if (url) {
    img.src = url;
    img.alt = 'Foto lokasi';
    wrap.style.display = 'block';
  } else {
    img.removeAttribute('src');
    wrap.style.display = 'none';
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

async function setupRouteNavigation() {
  const startSelect = document.getElementById('route-start');
  const endSelect = document.getElementById('route-end');
  const btnFind = document.getElementById('btn-find-route');
  const btnClear = document.getElementById('btn-clear-route');
  const routeInfo = document.getElementById('route-info');
  const distanceEl = document.getElementById('route-distance');
  const timeEl = document.getElementById('route-time');

  if (!startSelect || !endSelect) return;

  try {
    const res = await fetch('/api/locations');
    const result = await res.json();
    if (result.success) {
      result.data.forEach((loc) => {
        if (loc.location_type !== 'SCHOOL') {
          const opt1 = new Option(loc.name, loc.location_id);
          const opt2 = new Option(loc.name, loc.location_id);
          startSelect.add(opt1);
          endSelect.add(opt2);
        }
      });
    }
  } catch (err) {
    console.error('Gagal load lokasi rute:', err);
  }

  window.clearRoute = function () {
    const svg = document.querySelector('#svg-container svg');
    if (svg) {
      svg.querySelectorAll('.route-line, .route-marker-start, .route-marker-end').forEach((el) => el.remove());
    }
    if (routeInfo) routeInfo.style.display = 'none';
    if (btnClear) btnClear.style.display = 'none';
    if (btnFind) btnFind.style.display = 'inline-block';
    startSelect.value = '';
    endSelect.value = '';
  };

  if (btnClear) btnClear.onclick = window.clearRoute;

  if (btnFind) {
    btnFind.onclick = async () => {
      const startId = startSelect.value;
      const endId = endSelect.value;

      if (!startId || !endId) return alert('Pilih lokasi awal dan tujuan terlebih dahulu!');
      if (startId === endId) return alert('Lokasi awal dan tujuan tidak boleh sama.');

      btnFind.textContent = 'Menghitung...';
      btnFind.disabled = true;

      try {
        const res = await fetch(`/api/navigation/route?start_loc_id=${encodeURIComponent(startId)}&end_loc_id=${encodeURIComponent(endId)}`);
        const result = await res.json();
        if (!result.success) {
          alert(result.message || 'Rute tidak ditemukan.');
          return;
        }
        drawRouteOnMap(result.data.path);
        if (distanceEl) distanceEl.textContent = `${result.data.totalDistanceMeters} meter`;
        if (timeEl) timeEl.textContent = `${result.data.estimateMinutes} menit`;
        if (routeInfo) routeInfo.style.display = 'block';

        btnFind.style.display = 'none';
        if (btnClear) btnClear.style.display = 'inline-block';
      } catch (err) {
        console.error(err);
        alert('Terjadi kesalahan sistem.');
      } finally {
        btnFind.textContent = 'Cari Rute';
        btnFind.disabled = false;
      }
    };
  }
}

function drawRouteOnMap(path) {
  const svg = document.querySelector('#svg-container svg');
  if (!svg || !path || path.length < 2) return;

  svg.querySelectorAll('.route-line, .route-marker-start, .route-marker-end').forEach((el) => el.remove());

  const svgNs = 'http://www.w3.org/2000/svg';
  const polyline = document.createElementNS(svgNs, 'polyline');
  polyline.setAttribute('class', 'route-line');
  const pointsStr = path.map((p) => `${p.x},${p.y}`).join(' ');
  polyline.setAttribute('points', pointsStr);
  svg.appendChild(polyline);
  const startNode = path[0];
  const startCircle = document.createElementNS(svgNs, 'circle');
  startCircle.setAttribute('cx', startNode.x);
  startCircle.setAttribute('cy', startNode.y);
  startCircle.setAttribute('r', '10');
  startCircle.setAttribute('class', 'route-marker-start');
  svg.appendChild(startCircle);
  const endNode = path[path.length - 1];
  const endCircle = document.createElementNS(svgNs, 'circle');
  endCircle.setAttribute('cx', endNode.x);
  endCircle.setAttribute('cy', endNode.y);
  endCircle.setAttribute('r', '10');
  endCircle.setAttribute('class', 'route-marker-end');
  svg.appendChild(endCircle);

  resetMapTransform();
}