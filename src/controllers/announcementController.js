const pool = require('../config/database');

exports.globalSearch = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.json({ success: true, data: [] });
    }
    const term = `%${q.trim()}%`;
    const [anns] = await pool.execute(
      `SELECT announcement_id AS id, title AS name, 'pengumuman' AS type
       FROM announcements
       WHERE status IN ('published', 'done') AND (title LIKE ? OR description LIKE ?)
       LIMIT 3`,
      [term, term]
    );
    const [locs] = await pool.execute(
      `SELECT location_id AS id, name, 'lokasi' AS type
       FROM locations
       WHERE is_active = 1 AND name LIKE ?
       LIMIT 3`,
      [term]
    );
    const [contacts] = await pool.execute(
      `SELECT contact_id AS id, unit_name AS name, 'kontak' AS type
       FROM contacts
       WHERE unit_name LIKE ? OR description LIKE ?
       LIMIT 3`,
      [term, term]
    );
    const results = [...anns, ...locs, ...contacts];
    return res.json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};
exports.getPublicAnnouncements = async (req, res, next) => {
  try {
    const { search, category, sort, page = 1, limit = 6 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    let baseQuery = `FROM announcements a LEFT JOIN locations l ON a.location_id = l.location_id WHERE a.status IN ('published', 'done')`;
    const params = [];
    if (search && search.trim()) {
      baseQuery += ` AND (a.title LIKE ? OR a.description LIKE ? OR l.name LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (category && category.trim() && category !== 'all') {
      baseQuery += ` AND a.category = ?`;
      params.push(category.trim().toLowerCase());
    }
    const [countRows] = await pool.execute(`SELECT COUNT(*) as total ${baseQuery}`, params);
    const totalData = countRows[0].total;
    const totalPages = Math.ceil(totalData / Number(limit));
    let orderBy = `
      ORDER BY 
        a.is_pinned DESC, 
        CASE WHEN CONCAT(a.event_date, ' ', COALESCE(a.end_time, a.start_time)) < NOW() THEN 1 ELSE 0 END ASC,
        a.published_at DESC
    `;
    if (sort === 'oldest') orderBy = `ORDER BY a.is_pinned DESC, a.published_at ASC`;
    else if (sort === 'event_soon') orderBy = `ORDER BY a.is_pinned DESC, a.event_date ASC`;
    else if (sort === 'location_az') orderBy = `ORDER BY a.is_pinned DESC, l.name ASC`;
    let selectQuery = `
      SELECT a.announcement_id, a.title, a.slug, a.description, a.event_date,
             a.start_time, a.end_time, a.image_path, a.published_at, a.category,
             l.location_id, l.name AS location_name,
             CASE 
               WHEN a.status = 'published' AND CONCAT(a.event_date, ' ', COALESCE(a.end_time, a.start_time)) < NOW() 
               THEN 'done'
               ELSE a.status
             END AS computed_status
      ${baseQuery}
      ${orderBy}
      LIMIT ? OFFSET ?
    `;
    const [rows] = await pool.execute(selectQuery, [...params, Number(limit), offset]);
    return res.json({ 
      success: true, 
      count: rows.length, 
      totalData,
      totalPages,
      currentPage: Number(page),
      data: rows 
    });
  } catch (error) {
    next(error);
  }
};
exports.getPublicAnnouncementById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(`
      SELECT a.announcement_id, a.title, a.slug, a.description, a.event_date,
             a.start_time, a.end_time, a.image_path, a.published_at, a.category, a.is_pinned,
             l.location_id, l.name AS location_name, l.parent_location_id
      FROM announcements a
      LEFT JOIN locations l ON a.location_id = l.location_id
      WHERE a.announcement_id = ? AND a.status IN ('published', 'done')
    `, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.getAdminAnnouncements = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT a.*, l.name AS location_name, adm.full_name AS author_name
      FROM announcements a
      LEFT JOIN locations l ON a.location_id = l.location_id
      LEFT JOIN admins adm ON a.admin_id = adm.admin_id
      ORDER BY a.is_pinned DESC, a.created_at DESC
    `);

    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getAdminStats = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'published' AND CONCAT(event_date, ' ', COALESCE(end_time, start_time)) >= NOW() THEN 1 ELSE 0 END) AS aktif,
        SUM(CASE WHEN status = 'published' AND CONCAT(event_date, ' ', COALESCE(end_time, start_time)) < NOW() THEN 1 ELSE 0 END) AS selesai,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft,
        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived
      FROM announcements
    `);

    const [catRows] = await pool.execute(`
      SELECT category, COUNT(*) AS count
      FROM announcements
      GROUP BY category
    `);
    return res.json({
      success: true,
      data: {
        total: rows[0].total || 0,
        aktif: rows[0].aktif || 0,
        selesai: rows[0].selesai || 0,
        draft: rows[0].draft || 0,
        archived: rows[0].archived || 0,
        chartCategories: catRows
      }
    });
  } catch (error) {
    next(error);
  }
};
exports.createAnnouncement = async (req, res, next) => {
  try {
    const { title, description, event_date, start_time, end_time, location_id, status, category, is_pinned } = req.body;
    const admin_id = req.session.admin.id;
    const image_path = req.file ? `/uploads/posters/${req.file.filename}` : null;

    if (!title || !description || !event_date || !start_time) {
      return res.status(400).json({ success: false, message: 'Judul, deskripsi, tanggal, dan waktu mulai wajib diisi.' });
    }
    const annStatus = status ? status.toLowerCase() : 'published';
    const annCategory = category ? category.toLowerCase() : 'umum';
    const published_at = (annStatus === 'published') ? new Date() : null;
    const pinnedValue = is_pinned === true || is_pinned === 1 || is_pinned === '1' || is_pinned === 'true' ? 1 : 0;

    const [result] = await pool.execute(`
      INSERT INTO announcements 
      (admin_id, location_id, title, description, event_date, start_time, end_time, image_path, category, status, published_at, is_pinned)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [admin_id, location_id || null, title, description, event_date, start_time, end_time || null, image_path, annCategory, annStatus, published_at, pinnedValue]);

    return res.status(201).json({
      success: true,
      message: 'Pengumuman berhasil dibuat.',
      announcement_id: result.insertId
    });
  } catch (error) {
    next(error);
  }
};

exports.updateAnnouncement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, event_date, start_time, end_time, location_id, status, category, is_pinned } = req.body;

    const [existing] = await pool.execute('SELECT image_path, status, is_pinned FROM announcements WHERE announcement_id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });
    }

    let image_path = existing[0].image_path;
    if (req.file) {
      image_path = `/uploads/posters/${req.file.filename}`;
    }

    const annStatus = status ? status.toLowerCase() : existing[0].status;
    const annCategory = category ? category.toLowerCase() : 'umum';
    const pinnedValue = is_pinned !== undefined
      ? (is_pinned === true || is_pinned === 1 || is_pinned === '1' || is_pinned === 'true' ? 1 : 0)
      : (existing[0].is_pinned ? 1 : 0);

    let published_at = null;
    if (annStatus === 'published' && existing[0].status !== 'published') {
      published_at = new Date();
    }

    await pool.execute(`
      UPDATE announcements 
      SET title = ?, description = ?, event_date = ?, start_time = ?, end_time = ?, 
          location_id = ?, image_path = ?, category = ?, status = ?, is_pinned = ?,
          published_at = COALESCE(?, published_at)
      WHERE announcement_id = ?
    `, [title, description, event_date, start_time, end_time || null, location_id || null, image_path, annCategory, annStatus, pinnedValue, published_at, id]);

    return res.json({ success: true, message: 'Pengumuman berhasil diperbarui.' });
  } catch (error) {
    next(error);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['draft', 'published', 'archived'].includes(status.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Status tidak valid.' });
    }

    const annStatus = status.toLowerCase();
    const publishedClause = annStatus === 'published' ? ', published_at = NOW()' : '';

    const [result] = await pool.execute(
      `UPDATE announcements SET status = ? ${publishedClause} WHERE announcement_id = ?`,
      [annStatus, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });
    }

    return res.json({ success: true, message: `Status berhasil diubah menjadi ${annStatus}.` });
  } catch (error) {
    next(error);
  }
};

exports.deleteAnnouncement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM announcements WHERE announcement_id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pengumuman tidak ditemukan.' });
    }

    return res.json({ success: true, message: 'Pengumuman berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
};

exports.bulkAction = async (req, res, next) => {
  try {
    const { ids, action } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu pengumuman.' });
    }
    const cleanIds = ids.map((id) => Number.parseInt(id, 10)).filter((id) => Number.isInteger(id) && id > 0);
    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID pengumuman tidak valid.' });
    }
    const placeholders = cleanIds.map(() => '?').join(',');
    if (action === 'delete') {
      await pool.query(`DELETE FROM announcements WHERE announcement_id IN (${placeholders})`, cleanIds);
    } else if (['published', 'draft', 'archived'].includes(action)) {
      const publishedClause = action === 'published' ? ', published_at = COALESCE(published_at, NOW())' : '';
      await pool.query(
        `UPDATE announcements SET status = ? ${publishedClause} WHERE announcement_id IN (${placeholders})`,
        [action, ...cleanIds]
      );
    } else {
      return res.status(400).json({ success: false, message: 'Aksi tidak valid.' });
    }

    return res.json({ success: true, message: 'Aksi massal berhasil diterapkan.' });
  } catch (error) {
    next(error);
  }
};

exports.exportCSV = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT a.announcement_id, a.title, a.category, a.event_date, a.start_time, a.end_time, a.status, l.name AS location_name, adm.full_name AS author_name
      FROM announcements a
      LEFT JOIN locations l ON a.location_id = l.location_id
      LEFT JOIN admins adm ON a.admin_id = adm.admin_id
      ORDER BY a.created_at DESC
    `);
    let csv = 'ID,Judul,Kategori,Tanggal,Waktu Mulai,Waktu Selesai,Lokasi,Status,Penulis\n';
    rows.forEach(row => {
      const title = `"${(row.title || '').replace(/"/g, '""')}"`;
      const category = `"${row.category || ''}"`;
      const date = row.event_date ? row.event_date.split('T')[0] : '';
      const start = row.start_time || '';
      const end = row.end_time || '';
      const location = `"${(row.location_name || 'Area Sekolah').replace(/"/g, '""')}"`;
      const status = `"${row.status || ''}"`;
      const author = `"${(row.author_name || '').replace(/"/g, '""')}"`;

      csv += `${row.announcement_id},${title},${category},${date},${start},${end},${location},${status},${author}\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment(`Data_Pengumuman_${Date.now()}.csv`);
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};