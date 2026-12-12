const pool = require('../config/database');

exports.getComments = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      'SELECT comment_id, name, content, created_at FROM comments WHERE announcement_id = ? ORDER BY created_at ASC', 
      [id]
    );
    return res.json({ success: true, data: rows });
  } catch (error) { next(error); }
};

exports.createComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, content } = req.body;
    if (!name || !content) {
      return res.status(400).json({ success: false, message: 'Nama dan komentar wajib diisi.' });
    }
    await pool.execute(
      'INSERT INTO comments (announcement_id, name, content) VALUES (?, ?, ?)',
      [id, name, content]
    );
    return res.status(201).json({ success: true, message: 'Komentar berhasil ditambahkan.' });
  } catch (error) { next(error); }
};