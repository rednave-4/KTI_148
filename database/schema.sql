-- =====================================================
-- School Information & Interactive SVG Wayfinding System
-- Database Schema - SMA Negeri 10 Samarinda
-- =====================================================

-- (Catatan: Baris CREATE DATABASE & USE dihapus agar langsung mengeksekusi
--  tabel ke database aktif yang disediakan oleh Railway)

-- =====================================================
-- 1. Tabel admins
-- =====================================================
CREATE TABLE IF NOT EXISTS admins (
  admin_id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gunakan INSERT IGNORE INTO agar jika username 'admin' sudah ada, datanya ditimpa/diperbarui
INSERT IGNORE INTO admins (username, password_hash, full_name)
VALUES ('admin', '$argon2id$v=19$m=65536,t=3,p=4$tyguG14rc+qzLFHWoV57FQ$c3KWwTYMdABGSEgfRiA7/ZfrcHZKoqrsByDi5ySi3pY', 'Administrator SMAN 10');

-- =====================================================
-- 2. Tabel locations (Hierarki)
-- =====================================================
CREATE TABLE IF NOT EXISTS locations (
  location_id INT AUTO_INCREMENT PRIMARY KEY,
  parent_location_id INT NULL,
  name VARCHAR(150) NOT NULL,
  location_type ENUM('SCHOOL', 'BUILDING', 'FLOOR', 'ROOM', 'FACILITY') NOT NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_locations_parent
    FOREIGN KEY (parent_location_id) REFERENCES locations(location_id)
    ON DELETE SET NULL ON UPDATE CASCADE,

  INDEX idx_locations_parent (parent_location_id),
  INDEX idx_locations_type (location_type),
  INDEX idx_locations_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 3. Tabel announcements
-- =====================================================
CREATE TABLE IF NOT EXISTS announcements (
  announcement_id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id INT NOT NULL,
  location_id INT NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NULL UNIQUE,
  description TEXT NULL,
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NULL,
  image_path VARCHAR(255) NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'umum',
  status ENUM('draft', 'published', 'archived', 'done') NOT NULL DEFAULT 'draft',
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_announcements_admin
    FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  CONSTRAINT fk_announcements_location
    FOREIGN KEY (location_id) REFERENCES locations(location_id)
    ON DELETE SET NULL ON UPDATE CASCADE,

  INDEX idx_announcements_status (status),
  INDEX idx_announcements_event_date (event_date),
  INDEX idx_announcements_location (location_id),
  INDEX idx_announcements_category (category),
  INDEX idx_announcements_pinned (is_pinned)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 3b. Tabel comments (Komentar v2: Balasan Admin + Like)
-- =====================================================
CREATE TABLE IF NOT EXISTS comments (
  comment_id INT AUTO_INCREMENT PRIMARY KEY,
  announcement_id INT NOT NULL,
  parent_id INT NULL,
  name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_comments_announcement
    FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  CONSTRAINT fk_comments_parent
    FOREIGN KEY (parent_id) REFERENCES comments(comment_id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  INDEX idx_comments_announcement (announcement_id),
  INDEX idx_comments_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 3c. Tabel comment_likes
-- =====================================================
CREATE TABLE IF NOT EXISTS comment_likes (
  like_id INT AUTO_INCREMENT PRIMARY KEY,
  comment_id INT NOT NULL,
  client_token VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uk_comment_token (comment_id, client_token),

  CONSTRAINT fk_likes_comment
    FOREIGN KEY (comment_id) REFERENCES comments(comment_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 4. Tabel maps
-- =====================================================
CREATE TABLE IF NOT EXISTS maps (
  map_id INT AUTO_INCREMENT PRIMARY KEY,
  location_id INT NOT NULL,
  map_name VARCHAR(100) NOT NULL,
  map_type ENUM('CAMPUS', 'FLOOR') NOT NULL,
  svg_path VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_maps_location
    FOREIGN KEY (location_id) REFERENCES locations(location_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  INDEX idx_maps_location (location_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 5. Tabel map_elements
-- =====================================================
CREATE TABLE IF NOT EXISTS map_elements (
  map_element_id INT AUTO_INCREMENT PRIMARY KEY,
  map_id INT NOT NULL,
  location_id INT NOT NULL,
  svg_element_id VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_map_elements_map
    FOREIGN KEY (map_id) REFERENCES maps(map_id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  CONSTRAINT fk_map_elements_location
    FOREIGN KEY (location_id) REFERENCES locations(location_id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  UNIQUE KEY uk_map_svg_element (map_id, svg_element_id),
  INDEX idx_map_elements_location (location_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 6. Tabel contacts (Layanan & Kontak Unit Sekolah)
-- =====================================================
CREATE TABLE IF NOT EXISTS contacts (
  contact_id INT AUTO_INCREMENT PRIMARY KEY,
  unit_name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  phone VARCHAR(50) NULL,
  email VARCHAR(100) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_contacts_sort (sort_order, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 7. Tabel school_profile (Sejarah, Visi, Misi)
-- =====================================================
CREATE TABLE IF NOT EXISTS school_profile (
  profile_id INT AUTO_INCREMENT PRIMARY KEY,
  section_key VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(150) NULL,
  content TEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Seed Data untuk Tabel locations (Hierarki SMA Negeri 10 Samarinda)
-- =====================================================
INSERT IGNORE INTO locations (location_id, parent_location_id, name, location_type, description, sort_order) VALUES
-- 1. ROOT SCHOOL
(1, NULL, 'SMA Negeri 10 Samarinda', 'SCHOOL', 'Komplek Utama Sekolah', 1),

-- ==========================================
-- 2. AREA AKADEMIK & KELAS (BUILDING)
-- ==========================================
(2, 1, 'Area Akademik', 'BUILDING', 'Pusat kegiatan belajar mengajar utama', 10),
(10, 2, 'Gedung Borneo 1', 'BUILDING', 'Gedung Borneo 1', 11),
(11, 2, 'Gedung Borneo 2', 'BUILDING', 'Gedung Borneo 2', 12),
(12, 2, 'Gedung Borneo 3', 'BUILDING', 'Gedung Borneo 3', 13),
(13, 2, 'Gedung Kelas Belian 1', 'ROOM', 'Gedung Kelas Belian 1', 14),
(14, 2, 'Gedung Kelas Belian 2', 'ROOM', 'Gedung Kelas Belian 2', 15),
(15, 2, 'Gedung Kelas Belian 3', 'ROOM', 'Gedung Kelas Belian 3', 16),
(16, 2, 'Gedung Kelas Belian 4', 'ROOM', 'Gedung Kelas Belian 4', 17),
(17, 2, 'Gedung Bangkirai', 'BUILDING', 'Gedung Bangkirai', 18),
(18, 2, 'Gedung Jepen', 'BUILDING', 'Gedung Jepen', 19),
(19, 2, 'Gedung Keruing', 'BUILDING', 'Gedung Keruing', 20),
(20, 2, 'Gedung Ulin', 'BUILDING', 'Gedung Ulin', 21),
(21, 2, 'Gedung Mahakam', 'BUILDING', 'Gedung Mahakam', 22),
(22, 2, 'Gedung Pandurata', 'BUILDING', 'Gedung Pandurata', 23),
(23, 2, 'Gedung Putri Aji', 'BUILDING', 'Gedung Putri Aji', 24),
(24, 2, 'Gedung Putri Karang Melenu', 'BUILDING', 'Gedung Putri Karang Melenu', 25),
(25, 2, 'Gedung Kresik Luway 1', 'BUILDING', 'Gedung Kresik Luway 1', 26),
(26, 2, 'Gedung Kresik Luway 2', 'BUILDING', 'Gedung Kresik Luway 2', 27),

-- ==========================================
-- 3. AREA PENUNJANG (FACILITY / BUILDING)
-- ==========================================
(3, 1, 'Area Penunjang', 'BUILDING', 'Fasilitas pendukung sekolah', 30),
(30, 3, 'Gedung Kantin Bekepor', 'FACILITY', 'Pusat kuliner dan kantin sekolah', 31),
(31, 3, 'Masjid Qiwwamul Ummah', 'FACILITY', 'Tempat ibadah utama warga sekolah', 32),
(32, 3, 'Wisma Derawan', 'BUILDING', 'Asrama / Wisma Derawan', 33),
(33, 3, 'Wisma Kumala 1', 'BUILDING', 'Asrama / Wisma Kumala 1', 34),
(34, 3, 'Wisma Kumala 2', 'BUILDING', 'Asrama / Wisma Kumala 2', 35),
(35, 3, 'Wisma Kumala 3', 'BUILDING', 'Asrama / Wisma Kumala 3', 36),

-- ==========================================
-- 4. AREA OLAHRAGA & LAPANGAN (FACILITY)
-- ==========================================
(4, 1, 'Area Olahraga & Lapangan', 'BUILDING', 'Zona olahraga dan lapangan terbuka', 40),
(40, 4, 'Lapangan Upacara 1', 'FACILITY', 'Lapangan utama upacara bendera', 41),
(41, 4, 'Lapangan Upacara 2', 'FACILITY', 'Lapangan pendukung upacara', 42),
(42, 4, 'Lapangan Bola Cakrawala 10', 'FACILITY', 'Lapangan sepak bola sekolah', 43),
(43, 4, 'Lapangan Basketball', 'FACILITY', 'Lapangan basket sekolah', 44),
(44, 4, 'Lapangan Volley', 'FACILITY', 'Lapangan bola voli sekolah', 45),

-- ==========================================
-- 5. AREA PARKIR & KEAMANAN (FACILITY)
-- ==========================================
(5, 1, 'Area Parkir & Keamanan', 'BUILDING', 'Zona kendaraan dan pos pengamanan', 50),
(50, 5, 'Parkiran Utara', 'FACILITY', 'Area parkir kendaraan bagian utara', 51),
(51, 5, 'Parkiran Selatan', 'FACILITY', 'Area parkir kendaraan bagian selatan', 52),
(52, 5, 'Pos Punggawa 1', 'FACILITY', 'Pos satpam / keamanan utama', 53),
(53, 5, 'Pos Punggawa 2', 'FACILITY', 'Pos satpam / keamanan kedua', 54);

-- =====================================================
-- Seed Data untuk Tabel maps
-- =====================================================
INSERT IGNORE INTO maps (map_id, location_id, map_name, map_type, svg_path, is_active) VALUES
(1, 1, 'Denah Kampus Utama', 'CAMPUS', '/assets/maps/campus.svg', 1);

-- =====================================================
-- Seed Data untuk Tabel map_elements (Mapping SVG ID -> Location ID)
-- =====================================================
INSERT IGNORE INTO map_elements (map_id, location_id, svg_element_id) VALUES
-- Area Akademik
(1, 10, 'Gedung-Borneo-1'),
(1, 11, 'Gedung-Borneo-2'),
(1, 12, 'Gedung-Borneo-3'),
(1, 13, 'Gedung-Kelas-Belian-1'),
(1, 14, 'Gedung-Kelas-Belian-2'),
(1, 15, 'Gedung-Kelas-Belian-3'),
(1, 16, 'Gedung-Kelas-Belian-4'),
(1, 17, 'Gedung-Bangkirai'),
(1, 18, 'Gedung-Jepen'),
(1, 19, 'Gedung-Keruing'),
(1, 20, 'Gedung-Ulin'),
(1, 21, 'Gedung-Mahakam'),
(1, 22, 'Gedung-Pandurata'),
(1, 23, 'Gedung-Putri-Aji'),
(1, 24, 'Gedung-Putri-Karang-Melenu'),
(1, 25, 'Gedung-Kresik-Luway-1'),
(1, 26, 'Gedung-Kresik-Luway-2'),

-- Area Penunjang
(1, 30, 'Gedung-Kantin-Bekepor'),
(1, 31, 'Masjid-Qiwwamul-Ummah'),
(1, 32, 'Wisma-Derawan'),
(1, 33, 'Wisma-Kumala-1'),
(1, 34, 'Wisma-Kumala-2'),
(1, 35, 'Wisma-Kumala-3'),

-- Area Olahraga & Lapangan
(1, 40, 'Lapangan-Upacara-1'),
(1, 41, 'Lapangan-Upacara-2'),
(1, 42, 'Lapangan-Bola-Cakrawala-10'),
(1, 43, 'Lapangan-Basketball'),
(1, 44, 'Lapangan-Volley'),

-- Area Parkir & Keamanan
(1, 50, 'Parkiran-Utara'),
(1, 51, 'Parkiran-Selatan'),
(1, 52, 'Pos-Punggawa-1'),
(1, 53, 'Pos-Punggawa-2');

-- =====================================================
-- Seed Data untuk Tabel contacts
-- =====================================================
INSERT IGNORE INTO contacts (contact_id, unit_name, description, phone, email, sort_order, is_active) VALUES
(1, 'Tata Usaha (TU)', 'Layanan administrasi kesiswaan dan surat-menyurat.', '(0541) 123456', NULL, 1, 1),
(2, 'Bimbingan Konseling (BK)', 'Konsultasi akademik dan pengembangan karier siswa.', '(0541) 123457', NULL, 2, 1),
(3, 'Perpustakaan SMARIDASA', 'Pusat literasi dan referensi belajar siswa.', '(0541) 123458', NULL, 3, 1);

-- =====================================================
-- Seed Data untuk Tabel school_profile
-- =====================================================
INSERT IGNORE INTO school_profile (profile_id, section_key, title, content) VALUES
(1, 'sejarah', 'Sejarah Singkat', 'SMA Negeri 10 Samarinda (SMARIDASA) adalah salah satu institusi pendidikan menengah atas unggulan di Kalimantan Timur yang berkomitmen mencetak generasi berprestasi, berkarakter, dan berwawasan global.'),
(2, 'visi', 'Visi', 'Terwujudnya sekolah unggul yang menghasilkan lulusan cerdas, berakhlak mulia, kompetitif, dan cinta lingkungan.'),
(3, 'misi', 'Misi', '1. Menyelenggarakan pembelajaran yang efektif dan berorientasi pada pengembangan potensi peserta didik.\n2. Menanamkan nilai keimanan, ketakwaan, dan budi pekerti luhur.\n3. Mendorong keunggulan akademik maupun non-akademik melalui ekstrakurikuler dan kompetisi.');