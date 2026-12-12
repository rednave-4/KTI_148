document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("announcements-list");
  const sortSelect = document.getElementById("sort-select");
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const paginationControls = document.getElementById("pagination-controls");

  const calendarContainer = document.getElementById("calendar-container");
  const calendarGrid = document.getElementById("calendar-grid-body");
  const monthLabel = document.getElementById("current-month-label");
  const btnViewList = document.getElementById("btn-view-list");
  const btnViewCalendar = document.getElementById("btn-view-calendar");
  const prevMonthBtn = document.getElementById("prev-month-cal");
  const nextMonthBtn = document.getElementById("next-month-cal");

  const modal = document.getElementById("ann-modal");
  const modalTitle = document.getElementById("ann-modal-title");
  const modalBadge = document.getElementById("ann-modal-badge");
  const modalMeta = document.getElementById("ann-modal-meta");
  const modalDesc = document.getElementById("ann-modal-desc");
  const modalDenah = document.getElementById("ann-modal-denah");
  const modalDetail = document.getElementById("ann-modal-detail");

  let allAnnouncements = [];
  let annCache = [];
  let debounceTimer = null;

  // State Pagination & View
  let currentPage = 1;
  let totalPages = 1;
  let currentView = "list"; // "list" atau "calendar"
  let currentCalDate = new Date();

  const categoryLabels = {
    umum: "Umum",
    osis: "OSIS",
    akademik: "Akademik",
    lomba: "Lomba",
    ekstrakurikuler: "Ekstrakurikuler",
    lainnya: "Lainnya"
  };

  function syncViewButtons() {
    if (!btnViewList || !btnViewCalendar) return;

    if (currentView === "list") {
      btnViewList.className = "btn";
      btnViewList.style.background = "var(--primary)";
      btnViewList.style.color = "white";

      btnViewCalendar.className = "btn btn-secondary";
      btnViewCalendar.style.background = "";
      btnViewCalendar.style.color = "";

      if (container) container.style.display = "block";
      if (paginationControls) paginationControls.style.display = totalPages > 1 ? "flex" : "none";
      if (calendarContainer) calendarContainer.style.display = "none";
    } else {
      btnViewCalendar.className = "btn";
      btnViewCalendar.style.background = "var(--primary)";
      btnViewCalendar.style.color = "white";

      btnViewList.className = "btn btn-secondary";
      btnViewList.style.background = "";
      btnViewList.style.color = "";

      if (container) container.style.display = "none";
      if (paginationControls) paginationControls.style.display = "none";
      if (calendarContainer) calendarContainer.style.display = "block";
    }
  }

  btnViewList?.addEventListener("click", () => {
    currentView = "list";
    syncViewButtons();
    fetchAnnouncements(currentPage, 6);
  });

  btnViewCalendar?.addEventListener("click", () => {
    currentView = "calendar";
    syncViewButtons();
    fetchAnnouncements(1, 999);
  });

  prevMonthBtn?.addEventListener("click", () => {
    currentCalDate = new Date(currentCalDate.getFullYear(), currentCalDate.getMonth() - 1, 1);
    renderCalendar();
  });

  nextMonthBtn?.addEventListener("click", () => {
    currentCalDate = new Date(currentCalDate.getFullYear(), currentCalDate.getMonth() + 1, 1);
    renderCalendar();
  });

  async function fetchAnnouncements(page = 1, customLimit = null) {
    if (container && currentView === "list") {
      container.innerHTML = Array(3).fill(`
        <div class="card" style="margin-bottom: 1.25rem;">
          <div class="skeleton skeleton-title" style="width: 60%;"></div>
          <div class="skeleton skeleton-text" style="width: 30%; margin-bottom: 1rem;"></div>
          <div class="skeleton skeleton-text" style="width: 100%;"></div>
          <div class="skeleton skeleton-text" style="width: 90%;"></div>
        </div>
      `).join("");
    }

    const activeLimit = customLimit ?? (currentView === "calendar" ? 999 : 6);
    try {
      const params = new URLSearchParams();
      const search = searchInput?.value?.trim() || "";
      const category = categoryFilter?.value || "all";

      if (search) params.append("search", search);
      if (category && category !== "all") params.append("category", category);

      params.append("page", page);
      params.append("limit", activeLimit);

      const url = "/api/announcements?" + params.toString();
      const response = await fetch(url);
      const result = await response.json();

      if (result.success) {
        allAnnouncements = result.data || [];
        currentPage = result.currentPage || 1;
        totalPages = result.totalPages || 1;

        if (currentView === "list") {
          applySortAndRender();
          renderPagination();
        } else {
          renderCalendar();
        }
      } else if (container) {
        container.innerHTML = `<p style="color: red;">Gagal memuat pengumuman.</p>`;
      }
    } catch (error) {
      console.error("Error fetching announcements:", error);
      if (container) {
        container.innerHTML = `<p style="color: red;">Terjadi kesalahan koneksi server.</p>`;
      }
    }
  }

  function renderPagination() {
    if (!paginationControls) return;
    paginationControls.innerHTML = "";

    if (currentView !== "list" || totalPages <= 1) {
      paginationControls.style.display = "none";
      return;
    }

    paginationControls.style.display = "flex";

    const prevBtn = document.createElement("button");
    prevBtn.className = "btn btn-secondary";
    prevBtn.textContent = "‹ Prev";
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => fetchAnnouncements(currentPage - 1, 6);
    paginationControls.appendChild(prevBtn);

    const span = document.createElement("span");
    span.style.padding = "0.5rem 1rem";
    span.style.alignSelf = "center";
    span.textContent = `Halaman ${currentPage} dari ${totalPages}`;
    paginationControls.appendChild(span);

    const nextBtn = document.createElement("button");
    nextBtn.className = "btn btn-secondary";
    nextBtn.textContent = "Next ›";
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => fetchAnnouncements(currentPage + 1, 6);
    paginationControls.appendChild(nextBtn);
  }

  function renderCalendar() {
    if (!calendarGrid || !monthLabel) return;

    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();

    monthLabel.textContent = currentCalDate.toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric"
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = "";

    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-day-cell empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      const events = allAnnouncements.filter((a) => {
        const rawDate = String(a.event_date || "");
        const normalized = rawDate.includes("T") ? rawDate.split("T")[0] : rawDate.slice(0, 10);
        return normalized === dateStr;
      });

      const eventsHtml = events
        .map((ev) => {
          const pinnedClass = ev.is_pinned == 1 ? " pinned" : "";
          const prefix = ev.is_pinned == 1 ? "📌 " : "";
          return `
            <a href="/announcement-detail.html?id=${encodeURIComponent(ev.announcement_id)}"
               class="cal-event-chip${pinnedClass}"
               title="${escapeHtml(ev.title || "")}">
              ${prefix}${escapeHtml(ev.title || "")}
            </a>
          `;
        })
        .join("");

      html += `
        <div class="cal-day-cell">
          <div class="cal-day-num">${day}</div>
          ${eventsHtml}
        </div>
      `;
    }

    calendarGrid.innerHTML = html;
  }

  function applySortAndRender() {
    let sortedData = [...allAnnouncements];
    const sortValue = sortSelect?.value || "newest";

    if (sortValue === "newest") {
      sortedData.sort((a, b) => new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0));
    } else if (sortValue === "oldest") {
      sortedData.sort((a, b) => new Date(a.published_at || a.created_at || 0) - new Date(b.published_at || b.created_at || 0));
    } else if (sortValue === "event_soon") {
      sortedData.sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
    }

    sortedData.sort((a, b) => (b.is_pinned == 1 ? 1 : 0) - (a.is_pinned == 1 ? 1 : 0));

    renderAnnouncements(sortedData);
  }

  function renderAnnouncements(data) {
    annCache = data;
    if (!container) return;

    if (!data.length) {
      container.innerHTML = `<p style="color: var(--text-light);">Belum ada pengumuman tersedia.</p>`;
      return;
    }

    container.innerHTML = data.map((item) => {
      const isDone = item.computed_status === "done";
      const isPinned = item.is_pinned == 1;
      const cat = (item.category || "umum").toLowerCase();
      const catLabel = categoryLabels[cat] || cat;

      let badgeStyle = isDone ? "background-color: #64748b; color: white;" : "background-color: #2563eb; color: white;";
      let statusText = isDone ? "SELESAI" : "AKTIF";

      if (isPinned && !isDone) {
        badgeStyle = "background-color: #ef4444; color: white;";
        statusText = "📌 PENTING";
      }

      const cardBorder = isPinned ? "border-left: 5px solid #ef4444;" : "";

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = typeof DOMPurify !== "undefined"
        ? DOMPurify.sanitize(item.description || "")
        : escapeHtml(item.description || "");
      const cleanText = tempDiv.textContent || tempDiv.innerText || "";
      const short = cleanText.length > 110 ? cleanText.slice(0, 110) + "..." : cleanText;

      const detailUrl = `/announcement-detail.html?id=${item.announcement_id}`;

      return `
        <article class="card ann-card" data-id="${item.announcement_id}" style="cursor: pointer; opacity: ${isDone ? "0.88" : "1"}; margin-bottom: 1.25rem; ${cardBorder}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.75rem;">
            <h3 style="margin:0; color:var(--primary); font-size:1.15rem;">${escapeHtml(item.title)}</h3>
            <span style="font-size:0.72rem; padding:0.2rem 0.55rem; border-radius:999px; font-weight:700; white-space:nowrap; ${badgeStyle}">
              ${statusText}
            </span>
          </div>
          <div style="margin-bottom:0.75rem;">
            <span class="category-badge cat-${cat}" style="display:inline-block;padding:0.2rem 0.55rem;border-radius:20px;font-size:0.72rem;font-weight:600;text-transform:uppercase;">${catLabel}</span>
          </div>
          <p style="font-size:0.85rem; color:var(--text-light); margin-bottom:0.75rem;">
            📅 ${escapeHtml(String(item.event_date || "-"))} · 📍 ${escapeHtml(item.location_name || "Area Sekolah")}
          </p>
          <p style="font-size:0.95rem; margin-bottom:1rem;">${escapeHtml(short)}</p>
          <a href="${detailUrl}" class="btn btn-detail" style="display:inline-block; font-size:0.85rem; padding:0.45rem 0.9rem; text-decoration:none; border-radius:6px;">Baca Selengkapnya</a>
        </article>
      `;
    }).join("");

    bindCardClicks();
  }

  function bindCardClicks() {
    container.querySelectorAll(".ann-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest(".btn-detail") || e.target.closest("a")) return;
        const id = card.dataset.id;
        const item = annCache.find((entry) => String(entry.announcement_id) === String(id));
        if (item) openAnnModal(item);
      });
    });
  }

  function openAnnModal(item) {
    if (!modal) return;
    const isDone = item.computed_status === "done";
    const isPinned = item.is_pinned == 1;
    if (modalBadge) {
      modalBadge.textContent = isDone ? "SELESAI" : (isPinned ? "📌 PENTING" : "AKTIF");
      modalBadge.classList.toggle("done", isDone);
    }
    if (modalTitle) modalTitle.textContent = item.title || "-";

    const jam = [item.start_time, item.end_time].filter(Boolean).join(" – ") || "-";
    if (modalMeta) {
      modalMeta.innerHTML = `
        📅 <strong>Tanggal:</strong> ${escapeHtml(String(item.event_date || "-"))}<br>
        ⏰ <strong>Jam:</strong> ${escapeHtml(jam)}<br>
        📍 <strong>Lokasi:</strong> ${escapeHtml(item.location_name || "Area Sekolah")}
      `;
    }

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = typeof DOMPurify !== "undefined"
      ? DOMPurify.sanitize(item.description || "")
      : escapeHtml(item.description || "");
    const desc = (tempDiv.textContent || tempDiv.innerText || "").trim() || "Tidak ada deskripsi.";
    if (modalDesc) modalDesc.textContent = desc.length > 400 ? desc.slice(0, 400) + "…" : desc;

    if (modalDenah) {
      modalDenah.innerHTML = item.location_id
        ? `<a href="/map.html?location_id=${encodeURIComponent(item.location_id)}">📍 Lihat lokasi di Denah</a>`
        : "";
    }

    if (modalDetail) {
      modalDetail.href = `/announcement-detail.html?id=${encodeURIComponent(item.announcement_id)}`;
    }

    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closeAnnModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeAnnModal);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeAnnModal();
  });

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      if (currentView === "list") applySortAndRender();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const limit = currentView === "calendar" ? 999 : 6;
        fetchAnnouncements(1, limit);
      }, 350);
    });
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", () => {
      const limit = currentView === "calendar" ? 999 : 6;
      fetchAnnouncements(1, limit);
    });
  }

  syncViewButtons();
  fetchAnnouncements(1, 6);
});

function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}