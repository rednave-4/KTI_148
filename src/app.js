const express = require('express');
const path = require('path');
const helmet = require('helmet');
const session = require('express-session');
require('dotenv').config();

const app = express();

// Security Headers
app.use(helmet({
  contentSecurityPolicy: false // Dinonaktifkan sementara agar pemuatan inline SVG & aset berjalan lancar
}));

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Management
app.set('trust proxy', 1);
app.use(session({
  secret: process.env.SESSION_SECRET || process.env.SESSION_SESSION_SECRET || 'rahasia_sekolah_123',
  resave: false,
  saveUninitialized: false,
  proxy: true, // PENTING: Agar Railway membaca protokol HTTPS dari proxy
  cookie: {
    secure: process.env.NODE_ENV === 'production', // true jika di Railway (HTTPS)
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 1 hari
  }
}));

// ==================== ROUTES API ====================
const authRoutes = require('./routes/authRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const locationRoutes = require('./routes/locationRoutes');
const contactRoutes = require('./routes/contactRoutes');
const profileRoutes = require('./routes/profileRoutes');

app.use('/api/admin/auth', authRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/profile', profileRoutes);
// ====================================================

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server berjalan dengan baik',
    timestamp: new Date().toISOString()
  });
});

// Static Files (Frontend HTML, CSS, JS, SVG maps, Uploads)
app.use(express.static(path.join(__dirname, '../public')));

// Fallback Route untuk Frontend SPA / Root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Fallback 404 Page (Harus di paling bawah sebelum Error Handler)
app.use((req, res, next) => {
  // Jika request adalah API, kirim JSON
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'Endpoint API tidak ditemukan.' });
  }
  // Jika request adalah halaman web, kirim file 404.html
  res.status(404).sendFile(path.join(__dirname, '../public/404.html'));
});

// Global Error Handler Middleware
// const errorHandler = require('./middleware/errorHandler');
// app.use(errorHandler);
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

const commentRoutes = require('./routes/commentRoutes');
app.use('/api/announcements', commentRoutes);

module.exports = app;