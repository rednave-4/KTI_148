const pool = require('../config/database');
const { saveUploadedFile } = require('../utils/uploadHelper');

const isPg = Boolean(pool && pool.isPostgres);
const likeOp = isPg ? 'ILIKE' : 'LIKE';

exports.getLocations = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT location_id, parent_location_id, name, location_type, description, photo_url, sort_order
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
      SELECT l.location_id, l.name, l.location_type, l.description, l.photo_url,
             p.name AS parent_name,
             me.svg_element_id, m.map_id, m.map_name, m.svg_path
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      LEFT JOIN map_elements me ON l.location_id = me.location_id
      LEFT JOIN maps m ON me.map_id = m.map_id
      WHERE l.is_active = 1 AND (l.name ${likeOp} ? OR l.description ${likeOp} ?)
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
    const [mapRows] = await pool.execute(`
      SELECT m.map_id, m.map_name, m.map_type, m.svg_path, me.svg_element_id
      FROM map_elements me
      JOIN maps m ON me.map_id = m.map_id
      WHERE me.location_id = ?
    `, [id]);

    return res.json({
      success: true,
      location,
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
        l.photo_url,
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

exports.getAdminLocations = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT l.*, p.name AS parent_name
      FROM locations l
      LEFT JOIN locations p ON l.parent_location_id = p.location_id
      ORDER BY l.sort_order ASC, l.name ASC
    `);
    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

exports.createLocation = async (req, res, next) => {
  try {
    const { name, location_type, parent_location_id, description, sort_order } = req.body;
    if (!name || !location_type) {
      return res.status(400).json({ success: false, message: 'Nama dan Tipe wajib diisi.' });
    }

    const photo_url = req.file ? await saveUploadedFile(req.file, 'locations') : null;

    const [result] = await pool.execute(`
      INSERT INTO locations (name, location_type, parent_location_id, description, sort_order, photo_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, location_type, parent_location_id || null, description || null, sort_order || 0, photo_url]);

    return res.status(201).json({ success: true, message: 'Lokasi ditambahkan.', location_id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, location_type, parent_location_id, description, sort_order } = req.body;

    const [existing] = await pool.execute(
      'SELECT photo_url, sort_order FROM locations WHERE location_id = ?',
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Lokasi tidak ditemukan.' });
    }

    let photo_url = existing[0].photo_url || null;
    if (req.file) {
      photo_url = await saveUploadedFile(req.file, 'locations');
    }

    const finalSortOrder =
      sort_order !== undefined && sort_order !== '' ? Number(sort_order) : (existing[0].sort_order ?? 0);

    await pool.execute(`
      UPDATE locations
      SET name = ?, location_type = ?, parent_location_id = ?, description = ?, sort_order = ?, photo_url = ?
      WHERE location_id = ?
    `, [name, location_type, parent_location_id || null, description || null, finalSortOrder, photo_url, id]);

    return res.json({ success: true, message: 'Lokasi diperbarui.' });
  } catch (error) {
    next(error);
  }
};

exports.deleteLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    await pool.execute('DELETE FROM locations WHERE location_id = ?', [id]);
    return res.json({ success: true, message: 'Lokasi dihapus.' });
  } catch (error) {
    next(error);
  }
};

exports.bulkLocationAction = async (req, res, next) => {
  try {
    const { ids, action } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu lokasi.' });
    }

    const numericIds = ids.map(Number).filter(n => Number.isInteger(n) && n > 0);
    if (numericIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID lokasi tidak valid.' });
    }

    const placeholders = numericIds.map(() => '?').join(',');

    if (action === 'delete') {
      await pool.query(`DELETE FROM locations WHERE location_id IN (${placeholders})`, numericIds);
    } else if (action === 'activate') {
      await pool.query(`UPDATE locations SET is_active = 1 WHERE location_id IN (${placeholders})`, numericIds);
    } else if (action === 'deactivate') {
      await pool.query(`UPDATE locations SET is_active = 0 WHERE location_id IN (${placeholders})`, numericIds);
    } else {
      return res.status(400).json({ success: false, message: 'Aksi tidak valid.' });
    }

    return res.json({ success: true, message: 'Aksi massal berhasil diterapkan.' });
  } catch (error) {
    next(error);
  }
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
  } catch (error) {
    next(error);
  }
};

exports.getAdminMapElements = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT me.*, l.name AS location_name, m.map_name
      FROM map_elements me
      LEFT JOIN locations l ON me.location_id = l.location_id
      LEFT JOIN maps m ON me.map_id = m.map_id
      ORDER BY me.map_id ASC, me.svg_element_id ASC
    `);
    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
};

async function persistMapElement(map_id, location_id, svg_element_id) {
  const effectiveMapId = map_id || 1;
  const cleanSvgId = String(svg_element_id).trim();

  await pool.execute(
    'DELETE FROM map_elements WHERE map_id = ? AND svg_element_id = ?',
    [effectiveMapId, cleanSvgId]
  );

  const [result] = await pool.execute(
    'INSERT INTO map_elements (map_id, location_id, svg_element_id) VALUES (?, ?, ?)',
    [effectiveMapId, location_id, cleanSvgId]
  );

  return result.insertId;
}

exports.saveMapElement = async (req, res, next) => {
  try {
    const { map_id, location_id, svg_element_id } = req.body;
    if (!location_id || !svg_element_id) {
      return res.status(400).json({ success: false, message: 'Data tidak lengkap.' });
    }

    const insertId = await persistMapElement(map_id, location_id, svg_element_id);
    return res.json({ success: true, message: 'Pemetaan berhasil disimpan.', id: insertId });
  } catch (error) {
    next(error);
  }
};

exports.upsertMapElement = async (req, res, next) => {
  try {
    const { map_id, location_id, svg_element_id } = req.body;
    if (!map_id || !location_id || !svg_element_id) {
      return res.status(400).json({
        success: false,
        message: 'map_id, location_id, dan svg_element_id wajib diisi.'
      });
    }

    const insertId = await persistMapElement(map_id, location_id, svg_element_id);
    return res.status(201).json({
      success: true,
      message: 'Mapping elemen SVG berhasil disimpan.',
      id: insertId
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteMapElement = async (req, res, next) => {
  try {
    const numericId = Number(req.params.id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pemetaan tidak valid.' });
    }

    await pool.execute('DELETE FROM map_elements WHERE map_element_id = ?', [numericId]);
    return res.json({ success: true, message: 'Mapping elemen SVG dihapus.' });
  } catch (error) {
    next(error);
  }
};