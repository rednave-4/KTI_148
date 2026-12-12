const pool = require('../config/database');

exports.getLocations = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT location_id, parent_location_id, name, location_type, description, sort_order
      FROM locations
      WHERE is_active = 1
      ORDER BY sort_order ASC, name ASC
    `);

    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.searchLocations = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.status(400).json({ success: false, message: 'Kata kunci pencarian tidak boleh kosong.' });
    }

    const searchTerm = `%${q.trim()}%`;
    const [rows] = await pool.execute(`
      SELECT l.location_id, l.name, l.location_type, l.description,
             p.name AS parent_name,
             me.svg_element_id, m.map_id, m.map_name, m.svg_path
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      LEFT JOIN map_elements me ON l.location_id = me.location_id
      LEFT JOIN maps m ON me.map_id = m.map_id
      WHERE l.is_active = 1 AND (l.name LIKE ? OR l.description LIKE ?)
      LIMIT 10
    `, [searchTerm, searchTerm]);

    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.getLocationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(`
      SELECT l.*, p.name AS parent_name
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      WHERE l.location_id = ? AND l.is_active = 1
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lokasi tidak ditemukan.' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
};

exports.getNavigationData = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Ambil detail lokasi + nama parent
    const [locRows] = await pool.execute(`
      SELECT l.*, p.name AS parent_name
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      WHERE l.location_id = ?
    `, [id]);
    if (locRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lokasi tidak ditemukan.' });
    }

    const location = locRows[0];

    // Ambil informasi peta SVG yang menampung elemen lokasi ini
    const [mapRows] = await pool.execute(`
      SELECT m.map_id, m.map_name, m.map_type, m.svg_path, me.svg_element_id
      FROM map_elements me
      JOIN maps m ON me.map_id = m.map_id
      WHERE me.location_id = ?
    `, [id]);

    return res.json({
      success: true,
      location: location,
      map_info: mapRows.length > 0 ? mapRows[0] : null
    });
  } catch (error) {
    next(error);
  }
};

exports.getLocationBySvgId = async (req, res, next) => {
  try {
    const { svgId } = req.params;

    const [rows] = await pool.execute(`
      SELECT 
        l.location_id,
        l.name,
        l.location_type,
        l.description,
        p.name AS parent_name,
        me.svg_element_id,
        m.map_id,
        m.map_name,
        m.svg_path
      FROM map_elements me
      JOIN locations l ON me.location_id = l.location_id
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      LEFT JOIN maps m ON me.map_id = m.map_id
      WHERE me.svg_element_id = ?
      LIMIT 1
    `, [svgId]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan untuk elemen SVG ini.'
      });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    next(error);
  }
};

// --- ENDPOINT ADMIN LOKASI ---

exports.getAdminLocations = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT l.*, p.name AS parent_name 
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      ORDER BY l.sort_order ASC, l.name ASC
    `);
    return res.json({ success: true, data: rows });
  } catch (error) { next(error); }
};

exports.createLocation = async (req, res, next) => {
  try {
    const { name, location_type, parent_location_id, description, sort_order } = req.body;
    if (!name || !location_type) return res.status(400).json({ success: false, message: 'Nama dan Tipe wajib diisi.' });

    const [result] = await pool.execute(`
      INSERT INTO locations (name, location_type, parent_location_id, description, sort_order)
      VALUES (?, ?, ?, ?, ?)
    `, [name, location_type, parent_location_id || null, description || null, sort_order || 0]);
    
    return res.status(201).json({ success: true, message: 'Lokasi ditambahkan.', location_id: result.insertId });
  } catch (error) { next(error); }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, location_type, parent_location_id, description, sort_order } = req.body;
    
    await pool.execute(`
      UPDATE locations SET name = ?, location_type = ?, parent_location_id = ?, description = ?, sort_order = ?
      WHERE location_id = ?
    `, [name, location_type, parent_location_id || null, description || null, sort_order || 0, id]);
    
    return res.json({ success: true, message: 'Lokasi diperbarui.' });
  } catch (error) { next(error); }
};

exports.deleteLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM locations WHERE location_id = ?', [id]);
    return res.json({ success: true, message: 'Lokasi dihapus.' });
  } catch (error) { next(error); }
};

exports.getPublicMapMapping = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT me.svg_element_id, l.name, l.location_id
      FROM map_elements me
      JOIN locations l ON me.location_id = l.location_id
      WHERE l.is_active = 1
    `);
    return res.json({ success: true, data: rows });
  } catch (error) { next(error); }
};