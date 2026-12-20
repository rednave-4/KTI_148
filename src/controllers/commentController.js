const pool = require('../config/database');

// GET /api/announcements/:id/comments?client_token=xxx
exports.getComments = async (req, res, next) => {
  try {
    const { id } = req.params;
    const clientToken = (req.query.client_token || '').trim();

    const [rows] = await pool.execute(
      `SELECT
         c.comment_id,
         c.announcement_id,
         c.name,
         c.content,
         c.created_at,
         c.parent_id,
         c.is_admin,
         COUNT(cl.like_id) AS like_count,
         MAX(CASE WHEN cl.client_token = ? THEN 1 ELSE 0 END) AS liked_by_me
       FROM comments c
       LEFT JOIN comment_likes cl ON c.comment_id = cl.comment_id
       WHERE c.announcement_id = ?
       GROUP BY c.comment_id, c.announcement_id, c.name, c.content, c.created_at, c.parent_id, c.is_admin
       ORDER BY c.created_at ASC`,
      [clientToken, id]
    );

    const data = rows.map((r) => ({
      ...r,
      like_count: Number(r.like_count) || 0,
      liked_by_me: Number(r.liked_by_me) === 1,
      is_admin: Number(r.is_admin) === 1
    }));

    return res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// POST /api/announcements/:id/comments
exports.createComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, content, parent_id } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Isi komentar wajib diisi.' });
    }

    const isAdmin = Boolean(req.session && req.session.admin);
    let finalName = (name || '').trim();
    let isAdminFlag = 0;

    if (isAdmin) {
      isAdminFlag = 1;
      if (!finalName) {
        finalName = req.session.admin.fullName || req.session.admin.username || 'Admin';
      }
    }

    if (!finalName) {
      return res.status(400).json({ success: false, message: 'Nama wajib diisi.' });
    }

    // Balasan hanya boleh dilakukan oleh admin
    if (parent_id && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Hanya admin yang dapat membalas komentar.' });
    }

    const parentIdVal = parent_id ? Number(parent_id) : null;

    const [result] = await pool.execute(
      `INSERT INTO comments (announcement_id, name, content, parent_id, is_admin)
       VALUES (?, ?, ?, ?, ?)`,
      [id, finalName, content.trim(), parentIdVal, isAdminFlag]
    );

    return res.status(201).json({
      success: true,
      message: 'Komentar berhasil ditambahkan.',
      comment_id: result.insertId
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/announcements/:id/comments/:commentId/like
exports.toggleLikeComment = async (req, res, next) => {
  try {
    const { id, commentId } = req.params;
    const { client_token } = req.body;

    if (!client_token || !client_token.trim()) {
      return res.status(400).json({ success: false, message: 'client_token wajib dikirim.' });
    }

    const [check] = await pool.execute(
      'SELECT comment_id FROM comments WHERE comment_id = ? AND announcement_id = ?',
      [commentId, id]
    );
    if (check.length === 0) {
      return res.status(404).json({ success: false, message: 'Komentar tidak ditemukan.' });
    }

    const token = client_token.trim();
    const [existing] = await pool.execute(
      'SELECT like_id FROM comment_likes WHERE comment_id = ? AND client_token = ?',
      [commentId, token]
    );

    let liked;
    if (existing.length > 0) {
      await pool.execute(
        'DELETE FROM comment_likes WHERE comment_id = ? AND client_token = ?',
        [commentId, token]
      );
      liked = false;
    } else {
      await pool.execute(
        'INSERT INTO comment_likes (comment_id, client_token) VALUES (?, ?)',
        [commentId, token]
      );
      liked = true;
    }

    const [countRows] = await pool.execute(
      'SELECT COUNT(*) AS total FROM comment_likes WHERE comment_id = ?',
      [commentId]
    );

    return res.json({
      success: true,
      liked,
      like_count: Number(countRows[0].total) || 0
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/announcements/:id/comments/:commentId (Khusus Admin)
exports.deleteComment = async (req, res, next) => {
  try {
    const { id, commentId } = req.params;
    const [result] = await pool.execute(
      'DELETE FROM comments WHERE comment_id = ? AND announcement_id = ?',
      [commentId, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Komentar tidak ditemukan.' });
    }

    return res.json({ success: true, message: 'Komentar berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
};