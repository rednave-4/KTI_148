const pool = require('../config/database');

function dijkstra(nodes, edges, startId, endId) {
  const graph = {};
  const distances = {};
  const previous = {};
  const unvisited = new Set();

  nodes.forEach((n) => {
    const id = Number(n.node_id);
    graph[id] = {
      x: Number(n.x_coord),
      y: Number(n.y_coord),
      neighbors: {}
    };
  });

  edges.forEach((e) => {
    const id1 = Number(e.node1_id);
    const id2 = Number(e.node2_id);
    const n1 = graph[id1];
    const n2 = graph[id2];
    if (n1 && n2) {
      const dist = Math.hypot(n2.x - n1.x, n2.y - n1.y);
      graph[id1].neighbors[id2] = dist;
      graph[id2].neighbors[id1] = dist;
    }
  });

  Object.keys(graph).forEach((key) => {
    const id = Number(key);
    distances[id] = Infinity;
    previous[id] = null;
    unvisited.add(id);
  });

  const start = Number(startId);
  const end = Number(endId);
  if (!graph[start] || !graph[end]) {
    return { path: [], totalDistance: null };
  }

  distances[start] = 0;

  while (unvisited.size > 0) {
    let current = null;
    let minDist = Infinity;

    unvisited.forEach((id) => {
      if (distances[id] < minDist) {
        minDist = distances[id];
        current = id;
      }
    });

    if (current === null || current === end) break;
    unvisited.delete(current);

    for (const neighbor of Object.keys(graph[current].neighbors)) {
      const neighborId = Number(neighbor);
      if (!unvisited.has(neighborId)) continue;
      const alt = distances[current] + graph[current].neighbors[neighborId];
      if (alt < distances[neighborId]) {
        distances[neighborId] = alt;
        previous[neighborId] = current;
      }
    }
  }

  const path = [];
  let curr = end;
  if (previous[curr] !== null || curr === start) {
    while (curr !== null) {
      path.unshift({
        node_id: curr,
        x: graph[curr].x,
        y: graph[curr].y,
        distanceFromStart: distances[curr]
      });
      curr = previous[curr];
    }
  }

  return {
    path,
    totalDistance: Number.isFinite(distances[end]) ? distances[end] : null
  };
}

exports.getRoute = async (req, res, next) => {
  try {
    const { start_loc_id, end_loc_id } = req.query;
    if (!start_loc_id || !end_loc_id) {
      return res.status(400).json({ success: false, message: 'Lokasi awal dan tujuan harus dipilih.' });
    }

    const [startNodes] = await pool.execute(
      'SELECT node_id FROM location_nodes WHERE location_id = ?',
      [start_loc_id]
    );
    const [endNodes] = await pool.execute(
      'SELECT node_id FROM location_nodes WHERE location_id = ?',
      [end_loc_id]
    );

    if (startNodes.length === 0 || endNodes.length === 0) {
      return res.status(404).json({ success: false, message: 'Rute untuk lokasi ini belum dipetakan oleh admin.' });
    }

    const [nodes] = await pool.execute('SELECT * FROM map_nodes');
    const [edges] = await pool.execute('SELECT * FROM map_edges');

    let bestResult = null;
    for (let s = 0; s < startNodes.length; s++) {
      const currentStartId = Number(startNodes[s].node_id);
      for (let i = 0; i < endNodes.length; i++) {
        const currentEndId = Number(endNodes[i].node_id);
        const result = dijkstra(nodes, edges, currentStartId, currentEndId);
        if (result.path && result.path.length > 0 && result.totalDistance !== null) {
          if (!bestResult || result.totalDistance < bestResult.totalDistance) {
            bestResult = result;
          }
        }
      }
    }

    if (!bestResult) {
      return res.status(404).json({ success: false, message: 'Jalur tidak ditemukan (peta mungkin terputus).' });
    }

    const pixelToMeterScale = 0.286;
    const realDistanceMeters = bestResult.totalDistance * pixelToMeterScale;
    const estimateSeconds = realDistanceMeters / 1.4;
    const estimateMinutes = estimateSeconds / 60;

    return res.json({
      success: true,
      data: {
        path: bestResult.path,
        totalDistanceMeters: realDistanceMeters.toFixed(2),
        estimateMinutes: estimateMinutes.toFixed(1)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getMapGraph = async (req, res, next) => {
  try {
    const mapId = Number(req.query.map_id) || 1;
    const [nodes] = await pool.execute('SELECT * FROM map_nodes WHERE map_id = ?', [mapId]);
    const [edges] = await pool.execute('SELECT * FROM map_edges');
    const [locNodes] = await pool.execute(
      `SELECT ln.location_id, ln.node_id, l.name
       FROM location_nodes ln
       JOIN locations l ON ln.location_id = l.location_id`
    );
    return res.json({ success: true, nodes, edges, locNodes });
  } catch (error) {
    next(error);
  }
};

exports.createNode = async (req, res, next) => {
  try {
    const { x, y, name, map_id } = req.body;
    const effectiveMapId = Number(map_id) || 1;
    const [result] = await pool.execute(
      'INSERT INTO map_nodes (map_id, x_coord, y_coord, name) VALUES (?, ?, ?, ?)',
      [effectiveMapId, x, y, name || null]
    );
    return res.json({ success: true, node_id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.deleteNode = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM map_nodes WHERE node_id = ?', [req.params.id]);
    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

exports.createEdge = async (req, res, next) => {
  try {
    const { node1_id, node2_id } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO map_edges (node1_id, node2_id) VALUES (?, ?)',
      [node1_id, node2_id]
    );
    return res.json({ success: true, edge_id: result.insertId });
  } catch (error) {
    next(error);
  }
};

exports.deleteEdge = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM map_edges WHERE edge_id = ?', [req.params.id]);
    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

exports.linkLocationNode = async (req, res, next) => {
  try {
    const { location_id, node_id } = req.body;
    if (!location_id || !node_id) {
      return res.status(400).json({ success: false, message: 'location_id dan node_id wajib diisi.' });
    }

    await pool.execute(
      'DELETE FROM location_nodes WHERE location_id = ? AND node_id = ?',
      [location_id, node_id]
    );
    await pool.execute(
      'INSERT INTO location_nodes (location_id, node_id) VALUES (?, ?)',
      [location_id, node_id]
    );

    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

exports.unlinkLocationNode = async (req, res, next) => {
  try {
    const { location_id, node_id } = req.params;
    await pool.execute(
      'DELETE FROM location_nodes WHERE location_id = ? AND node_id = ?',
      [location_id, node_id]
    );
    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
};