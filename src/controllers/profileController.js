const pool = require('../config/database');

exports.getProfile = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT section_key, title, content FROM school_profile ORDER BY profile_id ASC
    `);
    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

// --- TAMBAHKAN FUNGSI INI ---
exports.updateProfile = async (req, res, next) => {
  try {
    const { section_key, content } = req.body;
    if (!section_key || !content) return res.status(400).json({ success: false, message: 'Data tidak lengkap.' });

    await pool.execute(`
      UPDATE school_profile SET content = ? WHERE section_key = ?
    `, [content, section_key]);
    
    return res.json({ success: true, message: 'Profil berhasil diperbarui.' });
  } catch (error) {
    next(error);
  }
};