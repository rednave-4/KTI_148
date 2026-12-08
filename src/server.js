const app = require('./app');
const pool = require('./config/database');
const initializeDatabase = require('./config/initDb');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Berhasil terhubung ke MySQL');
    connection.release();

    // Jalankan pembuatan tabel otomatis dari schema.sql
    await initializeDatabase();

    // Server Express biasa (tanpa Socket.io)
    app.listen(PORT, () => {
      console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Gagal terhubung ke database:');
    console.error(error.message);
    process.exit(1);
  }
}

startServer();