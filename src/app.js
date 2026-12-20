const express = require('express');
const path = require('path');
const helmet = require('helmet');
const session = require('express-session');
require('dotenv').config();

const db = require('./config/database');
const app = express();

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('trust proxy', 1);

let sessionStore;
if (process.env.DATABASE_URL && db.rawPool) {
  const pgSession = require('connect-pg-simple')(session);
  sessionStore = new pgSession({
    pool: db.rawPool,
    tableName: 'session',
    createTableIfMissing: true
  });
}

const isProduction = process.env.NODE_ENV === 'production';

app.use(session({
  store: sessionStore,
  secret: process.env.SESSION_SECRET || 'rahasia_sekolah_123',
  resave: false,
  saveUninitialized: false,
  proxy: true,
  cookie: {
    secure: isProduction,
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

const authRoutes = require('./routes/authRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const commentRoutes = require('./routes/commentRoutes');
const locationRoutes = require('./routes/locationRoutes');
const contactRoutes = require('./routes/contactRoutes');
const profileRoutes = require('./routes/profileRoutes');
const navigationRoutes = require('./routes/navigationRoutes');

app.use('/api/admin/auth', authRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/announcements', commentRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/navigation', navigationRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server berjalan dengan baik',
    timestamp: new Date().toISOString()
  });
});

app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.use((req, res, next) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'Endpoint API tidak ditemukan.' });
  }
  res.status(404).sendFile(path.join(__dirname, '../public/404.html'));
});

const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;