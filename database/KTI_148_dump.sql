-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Server version:               8.4.3 - MySQL Community Server - GPL
-- Server OS:                    Win64
-- HeidiSQL Version:             12.8.0.6908
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Dumping database structure for school_information
DROP DATABASE IF EXISTS `school_information`;
CREATE DATABASE IF NOT EXISTS `school_information` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `school_information`;

-- Dumping structure for table school_information.admins
DROP TABLE IF EXISTS `admins`;
CREATE TABLE IF NOT EXISTS `admins` (
  `admin_id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=138 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.admins: ~1 rows (approximately)
INSERT INTO `admins` (`admin_id`, `username`, `password_hash`, `full_name`, `is_active`, `created_at`, `updated_at`) VALUES
	(2, 'admin', '$argon2id$v=19$m=65536,t=3,p=4$tyguG14rc+qzLFHWoV57FQ$c3KWwTYMdABGSEgfRiA7/ZfrcHZKoqrsByDi5ySi3pY', 'Administrator SMAN 10', 1, '2026-12-08 22:11:54', '2026-12-08 22:11:54');

-- Dumping structure for table school_information.announcements
DROP TABLE IF EXISTS `announcements`;
CREATE TABLE IF NOT EXISTS `announcements` (
  `announcement_id` int NOT NULL AUTO_INCREMENT,
  `admin_id` int NOT NULL,
  `location_id` int DEFAULT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(220) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `event_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time DEFAULT NULL,
  `image_path` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'umum',
  `status` enum('draft','published','archived','done') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `published_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_pinned` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`announcement_id`),
  UNIQUE KEY `slug` (`slug`),
  KEY `fk_announcements_admin` (`admin_id`),
  KEY `idx_announcements_status` (`status`),
  KEY `idx_announcements_event_date` (`event_date`),
  KEY `idx_announcements_location` (`location_id`),
  KEY `idx_announcements_category` (`category`),
  CONSTRAINT `fk_announcements_admin` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_announcements_location` FOREIGN KEY (`location_id`) REFERENCES `locations` (`location_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.announcements: ~10 rows (approximately)
INSERT INTO `announcements` (`announcement_id`, `admin_id`, `location_id`, `title`, `slug`, `description`, `event_date`, `start_time`, `end_time`, `image_path`, `category`, `status`, `published_at`, `created_at`, `updated_at`, `is_pinned`) VALUES
	(7, 2, 25, 'asd', NULL, '<p>asdasadadasd</p>', '2026-12-12', '11:11:00', '14:14:00', '/uploads/posters/poster-1797084218474-473336538.png', 'akademik', 'published', '2026-12-12 21:46:46', '2026-12-12 21:46:46', '2026-12-12 22:03:38', 1),
	(8, 2, 25, 'Copy of asd', NULL, '<p>asdasadadasd</p>', '2026-12-12', '11:11:00', '14:14:00', NULL, 'akademik', 'published', '2026-12-15 20:25:57', '2026-12-15 09:39:33', '2026-12-15 20:25:57', 1),
	(9, 2, 22, 'diddy party', NULL, '<p>bawa baby oil</p>', '2026-12-15', '12:00:00', '23:59:00', '/uploads/posters/poster-1797307990818-674470652.png', 'umum', 'published', '2026-12-15 12:13:11', '2026-12-15 12:13:10', '2026-12-15 12:13:10', 0),
	(10, 2, 2, 'Sekolah menemukan bayi di kelas X', NULL, '<p><br></p>', '2026-12-15', '01:00:00', '02:00:00', '/uploads/posters/poster-1797312010261-111436599.jpeg', 'lainnya', 'published', '2026-12-15 13:20:10', '2026-12-15 13:20:10', '2026-12-15 13:20:10', 0),
	(11, 2, NULL, 'kumpulan video viral', NULL, '<p>viral adegan dewasa vintak dan rexuy</p>', '2026-12-15', '14:06:00', '15:49:00', '/uploads/posters/poster-1797314802204-798904715.jpeg', 'akademik', 'published', '2026-12-15 14:06:42', '2026-12-15 14:06:42', '2026-12-15 14:06:42', 1),
	(12, 2, 23, 'Tegar Hamil', NULL, '<p>Tegar dihamili Rexy dengan gaya lumbalumba</p><p><br></p>', '1945-08-17', '23:36:00', '00:59:00', '/uploads/posters/poster-1797316335240-379212581.png', 'lomba', 'published', '2026-12-15 14:32:15', '2026-12-15 14:32:15', '2026-12-15 14:32:15', 0),
	(13, 2, NULL, 'Copy of kumpulan video viral', NULL, '<p><strong style="background-color: transparent; color: rgb(0, 0, 0);">&lt;script&gt;alert(\'xss\')&lt;/script&gt;</strong></p>', '2026-12-15', '14:06:00', '15:49:00', NULL, 'akademik', 'published', '2026-12-15 20:25:57', '2026-12-15 20:25:35', '2026-12-15 20:25:57', 1),
	(14, 2, 1, 'Kokurikuler', NULL, '<p>Semua siswa kelas X dan XI diharapkan menuju ke ruang pandurata pada jam 14.30 untuk mengikuti kegiatan kokurikuler, diharapkan agar TIDAK membawa Handphone atau barang komunikasi apapun</p>', '2027-12-27', '14:30:00', '15:30:00', '/uploads/posters/poster-1797383569735-60261320.png', 'umum', 'draft', '2026-12-16 09:12:50', '2026-12-16 09:12:49', '2026-12-16 09:17:46', 1),
	(15, 2, 14, 'Copy of Kokurikuler', NULL, '<p>Semua siswa kelas X dan XI diharapkan menuju ke ruang pandurata pada jam 14.30 untuk mengikuti kegiatan kokurikuler, diharapkan agar TIDAK membawa Handphone atau barang komunikasi apapun</p>', '2027-12-27', '14:30:00', '15:30:00', NULL, 'umum', 'archived', NULL, '2026-12-16 09:18:09', '2026-12-16 09:18:09', 1),
	(16, 2, 30, 'Classmeet 2045', NULL, '<p>Selamat siang teman-teman sekalian jangan lupa datang di Classmeet ya</p><p><br></p><p>Lomba:</p><ul><li>ML</li><li>PUBG</li><li>Stumble Guys</li></ul>', '2045-04-18', '02:35:00', '22:35:00', '/uploads/posters/poster-1797384953261-359657926.png', 'osis', 'archived', '2026-12-16 09:35:53', '2026-12-16 09:35:53', '2026-12-16 09:41:43', 0);

-- Dumping structure for table school_information.comments
DROP TABLE IF EXISTS `comments`;
CREATE TABLE IF NOT EXISTS `comments` (
  `comment_id` int NOT NULL AUTO_INCREMENT,
  `announcement_id` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `content` text NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`comment_id`),
  KEY `fk_comments_announcement` (`announcement_id`),
  CONSTRAINT `fk_comments_announcement` FOREIGN KEY (`announcement_id`) REFERENCES `announcements` (`announcement_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table school_information.comments: ~0 rows (approximately)

-- Dumping structure for table school_information.contacts
DROP TABLE IF EXISTS `contacts`;
CREATE TABLE IF NOT EXISTS `contacts` (
  `contact_id` int NOT NULL AUTO_INCREMENT,
  `unit_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`contact_id`),
  KEY `idx_contacts_sort` (`sort_order`,`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.contacts: ~3 rows (approximately)
INSERT INTO `contacts` (`contact_id`, `unit_name`, `description`, `phone`, `email`, `sort_order`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 'Tata Usaha (TU)', 'Layanan administrasi kesiswaan dan surat-menyurat.', '(0541) 123456', NULL, 1, 1, '2026-12-13 10:45:30', '2026-12-13 10:45:30'),
	(2, 'Bimbingan Konseling (BK)', 'Konsultasi akademik dan pengembangan karier siswa.', '(0541) 123457', NULL, 2, 1, '2026-12-13 10:45:30', '2026-12-13 10:45:30'),
	(3, 'Perpustakaan SMARIDASA', 'Pusat literasi dan referensi belajar siswa.', '(0541) 123458', NULL, 3, 1, '2026-12-13 10:45:30', '2026-12-13 10:45:30');

-- Dumping structure for table school_information.locations
DROP TABLE IF EXISTS `locations`;
CREATE TABLE IF NOT EXISTS `locations` (
  `location_id` int NOT NULL AUTO_INCREMENT,
  `parent_location_id` int DEFAULT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `location_type` enum('SCHOOL','BUILDING','FLOOR','ROOM','FACILITY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `photo_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`location_id`),
  KEY `idx_locations_parent` (`parent_location_id`),
  KEY `idx_locations_type` (`location_type`),
  KEY `idx_locations_name` (`name`),
  CONSTRAINT `fk_locations_parent` FOREIGN KEY (`parent_location_id`) REFERENCES `locations` (`location_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.locations: ~38 rows (approximately)
INSERT INTO `locations` (`location_id`, `parent_location_id`, `name`, `location_type`, `description`, `is_active`, `sort_order`, `created_at`, `updated_at`, `photo_url`) VALUES
	(1, NULL, 'SMA Negeri 10 Samarinda', 'SCHOOL', 'Komplek Utama Sekolah', 1, 1, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(2, 1, 'Area Akademik', 'BUILDING', 'Pusat kegiatan belajar mengajar utama', 1, 10, '2026-12-13 15:45:33', '2026-12-13 15:45:33', NULL),
	(3, 1, 'Area Penunjang', 'BUILDING', 'Fasilitas pendukung sekolah', 1, 30, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(4, 1, 'Area Olahraga & Lapangan', 'BUILDING', 'Zona olahraga dan lapangan terbuka', 1, 40, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(5, 1, 'Area Parkir & Keamanan', 'BUILDING', 'Zona kendaraan dan pos pengamanan', 1, 50, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(10, NULL, 'Gedung Borneo 1', 'BUILDING', 'Gedung Borneo 1', 1, 11, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(11, NULL, 'Gedung Borneo 2', 'BUILDING', 'Gedung Borneo 2', 1, 12, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(12, NULL, 'Gedung Borneo 3', 'BUILDING', 'Gedung Borneo 3', 1, 13, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(13, NULL, 'Gedung Kelas Belian 1', 'ROOM', 'Gedung Kelas Belian 1', 1, 14, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(14, NULL, 'Gedung Kelas Belian 2', 'ROOM', 'Gedung Kelas Belian 2', 1, 15, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(15, NULL, 'Gedung Kelas Belian 3', 'ROOM', 'Gedung Kelas Belian 3', 1, 16, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(16, NULL, 'Gedung Kelas Belian 4', 'ROOM', 'Gedung Kelas Belian 4', 1, 17, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(17, NULL, 'Gedung Bangkirai', 'BUILDING', 'Gedung Bangkirai', 1, 18, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(18, NULL, 'Gedung Jepen', 'BUILDING', 'Gedung Jepen', 1, 19, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(19, NULL, 'Gedung Keruing', 'BUILDING', 'Gedung Keruing', 1, 20, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(20, NULL, 'Gedung Ulin', 'BUILDING', 'Gedung Ulin', 1, 21, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(21, NULL, 'Gedung Mahakam', 'BUILDING', 'Gedung Mahakam', 1, 22, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(22, NULL, 'Gedung Pandurata', 'BUILDING', 'Gedung Pandurata', 1, 23, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(23, NULL, 'Gedung Putri Aji', 'BUILDING', 'Gedung Putri Aji', 1, 24, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(24, NULL, 'Gedung Putri Karang Melenu', 'BUILDING', 'Gedung Putri Karang Melenu', 1, 25, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(25, NULL, 'Gedung Kresik Luway 1', 'BUILDING', 'Gedung Kresik Luway 1', 1, 26, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(26, NULL, 'Gedung Kresik Luway 2', 'BUILDING', 'Gedung Kresik Luway 2', 1, 27, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(30, 3, 'Gedung Kantin Bekepor', 'FACILITY', 'Pusat kuliner dan kantin sekolah', 1, 31, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(31, 3, 'Masjid Qiwwamul Ummah', 'FACILITY', 'Tempat ibadah utama warga sekolah', 1, 0, '2026-12-08 22:11:49', '2026-12-13 10:55:19', '/uploads/locations/photo-1797130519692-684465448.jpg'),
	(32, 3, 'Wisma Derawan', 'BUILDING', 'Asrama / Wisma Derawan', 1, 33, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(33, 3, 'Wisma Kumala 1', 'BUILDING', 'Asrama / Wisma Kumala 1', 1, 34, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(34, 3, 'Wisma Kumala 2', 'BUILDING', 'Asrama / Wisma Kumala 2', 1, 35, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(35, 3, 'Wisma Kumala 3', 'BUILDING', 'Asrama / Wisma Kumala 3', 1, 36, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(40, 4, 'Lapangan Upacara 1', 'FACILITY', 'Lapangan utama upacara bendera', 1, 41, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(41, 4, 'Lapangan Upacara 2', 'FACILITY', 'Lapangan pendukung upacara', 1, 42, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(42, 4, 'Lapangan Bola Cakrawala 10', 'FACILITY', 'Lapangan sepak bola sekolah', 1, 43, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(43, 4, 'Lapangan Basketball', 'FACILITY', 'Lapangan basket sekolah', 1, 44, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(44, 4, 'Lapangan Volley', 'FACILITY', 'Lapangan bola voli sekolah', 1, 45, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(50, 5, 'Parkiran Utara', 'FACILITY', 'Area parkir kendaraan bagian utara', 1, 51, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(51, 5, 'Parkiran Selatan', 'FACILITY', 'Area parkir kendaraan bagian selatan', 1, 52, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(52, 5, 'Pos Punggawa 1', 'FACILITY', 'Pos satpam / keamanan utama', 1, 53, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(53, 5, 'Pos Punggawa 2', 'FACILITY', 'Pos satpam / keamanan kedua', 1, 54, '2026-12-08 22:11:49', '2026-12-08 22:11:49', NULL),
	(54, NULL, 'Area Akademik', 'BUILDING', NULL, 1, 0, '2026-12-13 15:43:32', '2026-12-13 15:43:32', NULL);

-- Dumping structure for table school_information.location_nodes
DROP TABLE IF EXISTS `location_nodes`;
CREATE TABLE IF NOT EXISTS `location_nodes` (
  `location_id` int NOT NULL,
  `node_id` int NOT NULL,
  PRIMARY KEY (`location_id`,`node_id`),
  KEY `node_id` (`node_id`),
  CONSTRAINT `location_nodes_ibfk_1` FOREIGN KEY (`location_id`) REFERENCES `locations` (`location_id`) ON DELETE CASCADE,
  CONSTRAINT `location_nodes_ibfk_2` FOREIGN KEY (`node_id`) REFERENCES `map_nodes` (`node_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table school_information.location_nodes: ~38 rows (approximately)
INSERT INTO `location_nodes` (`location_id`, `node_id`) VALUES
	(52, 10),
	(31, 25),
	(32, 25),
	(35, 30),
	(34, 31),
	(33, 32),
	(41, 34),
	(30, 43),
	(11, 45),
	(10, 47),
	(31, 49),
	(21, 52),
	(24, 61),
	(50, 62),
	(51, 63),
	(24, 70),
	(24, 72),
	(25, 74),
	(26, 75),
	(18, 79),
	(17, 82),
	(19, 83),
	(22, 86),
	(23, 87),
	(16, 96),
	(20, 97),
	(20, 98),
	(42, 101),
	(15, 105),
	(14, 108),
	(13, 109),
	(53, 113),
	(12, 116),
	(43, 123),
	(44, 123),
	(43, 125),
	(44, 125),
	(14, 132);

-- Dumping structure for table school_information.maps
DROP TABLE IF EXISTS `maps`;
CREATE TABLE IF NOT EXISTS `maps` (
  `map_id` int NOT NULL AUTO_INCREMENT,
  `location_id` int NOT NULL,
  `map_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `map_type` enum('CAMPUS','FLOOR') COLLATE utf8mb4_unicode_ci NOT NULL,
  `svg_path` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`map_id`),
  KEY `idx_maps_location` (`location_id`),
  CONSTRAINT `fk_maps_location` FOREIGN KEY (`location_id`) REFERENCES `locations` (`location_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.maps: ~1 rows (approximately)
INSERT INTO `maps` (`map_id`, `location_id`, `map_name`, `map_type`, `svg_path`, `is_active`, `created_at`, `updated_at`) VALUES
	(1, 1, 'Denah Kampus Utama', 'CAMPUS', '/assets/maps/campus.svg', 1, '2026-12-08 22:11:49', '2026-12-08 22:11:49');

-- Dumping structure for table school_information.map_edges
DROP TABLE IF EXISTS `map_edges`;
CREATE TABLE IF NOT EXISTS `map_edges` (
  `edge_id` int NOT NULL AUTO_INCREMENT,
  `node1_id` int NOT NULL,
  `node2_id` int NOT NULL,
  PRIMARY KEY (`edge_id`),
  KEY `node1_id` (`node1_id`),
  KEY `node2_id` (`node2_id`),
  CONSTRAINT `map_edges_ibfk_1` FOREIGN KEY (`node1_id`) REFERENCES `map_nodes` (`node_id`) ON DELETE CASCADE,
  CONSTRAINT `map_edges_ibfk_2` FOREIGN KEY (`node2_id`) REFERENCES `map_nodes` (`node_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=148 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table school_information.map_edges: ~123 rows (approximately)
INSERT INTO `map_edges` (`edge_id`, `node1_id`, `node2_id`) VALUES
	(5, 21, 19),
	(6, 19, 23),
	(7, 23, 24),
	(8, 24, 25),
	(10, 14, 19),
	(13, 9, 12),
	(14, 12, 10),
	(15, 10, 15),
	(16, 10, 12),
	(17, 12, 13),
	(22, 28, 29),
	(23, 28, 30),
	(24, 30, 31),
	(25, 31, 32),
	(28, 13, 34),
	(29, 14, 34),
	(31, 29, 35),
	(32, 35, 36),
	(33, 36, 37),
	(34, 38, 37),
	(35, 38, 39),
	(36, 36, 39),
	(37, 40, 39),
	(38, 41, 40),
	(39, 43, 41),
	(40, 35, 45),
	(41, 46, 26),
	(42, 46, 47),
	(43, 28, 46),
	(44, 19, 50),
	(45, 50, 26),
	(47, 49, 50),
	(48, 15, 51),
	(49, 34, 51),
	(50, 50, 51),
	(51, 52, 51),
	(52, 15, 53),
	(54, 53, 54),
	(55, 38, 54),
	(56, 53, 57),
	(57, 54, 56),
	(58, 56, 58),
	(59, 57, 58),
	(61, 58, 61),
	(62, 15, 64),
	(63, 64, 62),
	(64, 64, 63),
	(65, 64, 63),
	(66, 63, 64),
	(67, 67, 63),
	(68, 67, 63),
	(70, 68, 67),
	(71, 69, 68),
	(72, 70, 69),
	(74, 70, 69),
	(75, 70, 69),
	(76, 69, 70),
	(77, 67, 72),
	(79, 73, 74),
	(80, 74, 75),
	(81, 75, 76),
	(82, 78, 76),
	(83, 79, 78),
	(84, 80, 79),
	(85, 80, 79),
	(86, 81, 80),
	(87, 79, 80),
	(88, 81, 41),
	(89, 81, 40),
	(90, 80, 82),
	(91, 83, 82),
	(92, 76, 84),
	(93, 84, 86),
	(94, 84, 85),
	(95, 85, 82),
	(96, 85, 80),
	(97, 73, 87),
	(98, 87, 91),
	(99, 91, 92),
	(100, 92, 90),
	(101, 87, 88),
	(102, 88, 89),
	(103, 89, 90),
	(104, 90, 93),
	(105, 32, 37),
	(106, 41, 95),
	(107, 95, 96),
	(108, 81, 95),
	(109, 96, 97),
	(110, 83, 98),
	(111, 97, 98),
	(112, 97, 100),
	(113, 100, 101),
	(116, 98, 103),
	(117, 103, 93),
	(118, 93, 104),
	(119, 104, 105),
	(120, 105, 106),
	(121, 106, 108),
	(122, 108, 107),
	(123, 107, 109),
	(124, 109, 110),
	(125, 110, 73),
	(126, 106, 111),
	(127, 111, 112),
	(128, 112, 113),
	(129, 112, 114),
	(130, 114, 116),
	(131, 114, 117),
	(132, 117, 118),
	(133, 118, 119),
	(134, 119, 93),
	(135, 119, 103),
	(136, 69, 70),
	(137, 69, 70),
	(140, 73, 69),
	(141, 69, 124),
	(142, 124, 125),
	(143, 76, 121),
	(144, 121, 122),
	(145, 78, 121),
	(146, 122, 123),
	(147, 123, 125);

-- Dumping structure for table school_information.map_elements
DROP TABLE IF EXISTS `map_elements`;
CREATE TABLE IF NOT EXISTS `map_elements` (
  `map_element_id` int NOT NULL AUTO_INCREMENT,
  `map_id` int NOT NULL,
  `location_id` int NOT NULL,
  `svg_element_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`map_element_id`),
  UNIQUE KEY `uk_map_svg_element` (`map_id`,`svg_element_id`),
  KEY `idx_map_elements_location` (`location_id`),
  CONSTRAINT `fk_map_elements_location` FOREIGN KEY (`location_id`) REFERENCES `locations` (`location_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_map_elements_map` FOREIGN KEY (`map_id`) REFERENCES `maps` (`map_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4006 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.map_elements: ~32 rows (approximately)
INSERT INTO `map_elements` (`map_element_id`, `map_id`, `location_id`, `svg_element_id`, `created_at`) VALUES
	(1, 1, 10, 'Gedung-Borneo-1', '2026-12-08 22:11:49'),
	(2, 1, 11, 'Gedung-Borneo-2', '2026-12-08 22:11:49'),
	(3, 1, 12, 'Gedung-Borneo-3', '2026-12-08 22:11:49'),
	(4, 1, 13, 'Gedung-Kelas-Belian-1', '2026-12-08 22:11:49'),
	(5, 1, 14, 'Gedung-Kelas-Belian-2', '2026-12-08 22:11:49'),
	(6, 1, 15, 'Gedung-Kelas-Belian-3', '2026-12-08 22:11:49'),
	(7, 1, 16, 'Gedung-Kelas-Belian-4', '2026-12-08 22:11:49'),
	(8, 1, 17, 'Gedung-Bangkirai', '2026-12-08 22:11:49'),
	(9, 1, 18, 'Gedung-Jepen', '2026-12-08 22:11:49'),
	(10, 1, 19, 'Gedung-Keruing', '2026-12-08 22:11:49'),
	(11, 1, 20, 'Gedung-Ulin', '2026-12-08 22:11:49'),
	(12, 1, 21, 'Gedung-Mahakam', '2026-12-08 22:11:49'),
	(13, 1, 22, 'Gedung-Pandurata', '2026-12-08 22:11:49'),
	(14, 1, 23, 'Gedung-Putri-Aji', '2026-12-08 22:11:49'),
	(15, 1, 24, 'Gedung-Putri-Karang-Melenu', '2026-12-08 22:11:49'),
	(16, 1, 25, 'Gedung-Kresik-Luway-1', '2026-12-08 22:11:49'),
	(17, 1, 26, 'Gedung-Kresik-Luway-2', '2026-12-08 22:11:49'),
	(18, 1, 30, 'Gedung-Kantin-Bekepor', '2026-12-08 22:11:49'),
	(19, 1, 31, 'Masjid-Qiwwamul-Ummah', '2026-12-08 22:11:49'),
	(20, 1, 32, 'Wisma-Derawan', '2026-12-08 22:11:49'),
	(21, 1, 33, 'Wisma-Kumala-1', '2026-12-08 22:11:49'),
	(22, 1, 34, 'Wisma-Kumala-2', '2026-12-08 22:11:49'),
	(23, 1, 35, 'Wisma-Kumala-3', '2026-12-08 22:11:49'),
	(24, 1, 40, 'Lapangan-Upacara-1', '2026-12-08 22:11:49'),
	(25, 1, 41, 'Lapangan-Upacara-2', '2026-12-08 22:11:49'),
	(26, 1, 42, 'Lapangan-Bola-Cakrawala-10', '2026-12-08 22:11:49'),
	(27, 1, 43, 'Lapangan-Basketball', '2026-12-08 22:11:49'),
	(28, 1, 44, 'Lapangan-Volley', '2026-12-08 22:11:49'),
	(29, 1, 50, 'Parkiran-Utara', '2026-12-08 22:11:49'),
	(30, 1, 51, 'Parkiran-Selatan', '2026-12-08 22:11:49'),
	(31, 1, 52, 'Pos-Punggawa-1', '2026-12-08 22:11:49'),
	(32, 1, 53, 'Pos-Punggawa-2', '2026-12-08 22:11:49');

-- Dumping structure for table school_information.map_nodes
DROP TABLE IF EXISTS `map_nodes`;
CREATE TABLE IF NOT EXISTS `map_nodes` (
  `node_id` int NOT NULL AUTO_INCREMENT,
  `map_id` int NOT NULL,
  `x_coord` float NOT NULL,
  `y_coord` float NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`node_id`),
  KEY `map_id` (`map_id`),
  CONSTRAINT `map_nodes_ibfk_1` FOREIGN KEY (`map_id`) REFERENCES `maps` (`map_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=135 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table school_information.map_nodes: ~103 rows (approximately)
INSERT INTO `map_nodes` (`node_id`, `map_id`, `x_coord`, `y_coord`, `name`) VALUES
	(9, 1, 1014.91, 179.276, 'gerbang masuk 1'),
	(10, 1, 1014.39, 271.908, 'pos satpam 1'),
	(12, 1, 1015.96, 238.048, 'belokan lap.upacara'),
	(13, 1, 1077.02, 240.68, 'lap.upacara 1'),
	(14, 1, 1247.54, 236.469, 'lap.upacara 2'),
	(15, 1, 1013.33, 315.241, 'perempatan masuk'),
	(19, 1, 1313.33, 238.575, 'belokan masjid'),
	(21, 1, 1315.44, 181.732, 'gerbang keluar'),
	(23, 1, 1381.75, 238.575, 'jln.rmh.penjaga 1'),
	(24, 1, 1383.86, 202.785, 'jln.rmh.penjaga 2'),
	(25, 1, 1524.91, 199.101, 'jln.rmh.penjaga 3'),
	(26, 1, 1319.12, 425.417, 'jln borneo 1'),
	(28, 1, 1317.02, 648.575, 'belokan borneo1'),
	(29, 1, 1318.6, 689.627, 'belokan borneo 1.1'),
	(30, 1, 1228.6, 645.943, 'wisma kumala 3'),
	(31, 1, 1168.6, 644.364, 'wisma kumala 2'),
	(32, 1, 1112.81, 646.469, 'wisma kumala 1'),
	(34, 1, 1161.2, 241.357, 'lapangan upacara 2'),
	(35, 1, 1127.02, 693.368, 'borneo 2'),
	(36, 1, 1014.18, 691.684, 'belokan borneo 2'),
	(37, 1, 1015.86, 647.053, 'pertigaan segitiga'),
	(38, 1, 1011.65, 557.789, 'v road'),
	(39, 1, 882.807, 690.842, 'v.1 road'),
	(40, 1, 755.649, 708.526, 'jln kantin 1'),
	(41, 1, 665.965, 710.855, 'jln kantin 2'),
	(43, 1, 663.86, 760.855, 'kantin bekepor'),
	(45, 1, 1124.41, 740.175, 'masuk borneo 2'),
	(46, 1, 1320.5, 532.657, 'jln borneo 1.2'),
	(47, 1, 1396.29, 530.251, 'masuk borneo 1'),
	(49, 1, 1380.65, 315.313, 'masuk masjid'),
	(50, 1, 1312.28, 311.031, 'pertigaan masjid'),
	(51, 1, 1161.75, 314.189, 'dpn audit'),
	(52, 1, 1162.81, 365.768, 'masuk audit utama'),
	(53, 1, 1015.44, 388.224, 'belokan upacara 1'),
	(54, 1, 1014.91, 521.732, 'belokan upacara 2'),
	(56, 1, 940.175, 536.294, 'masuk upacara 1.1'),
	(57, 1, 932.807, 396.294, 'masuk upacara 1.2'),
	(58, 1, 926.491, 471.557, 'lap upacara 1'),
	(61, 1, 877.544, 468.925, 'masuk fo'),
	(62, 1, 840.702, 267.697, 'parkiran utara'),
	(63, 1, 842.807, 344.539, 'parkiran selatan'),
	(64, 1, 842.281, 312.259, 'masuk parkiran'),
	(67, 1, 845.439, 377.873, 'belokan fo'),
	(68, 1, 805.439, 378.925, 'belokan fo 2'),
	(69, 1, 806.491, 451.031, 'pertigaan fo'),
	(70, 1, 827.018, 451.557, 'masuk fo 3'),
	(72, 1, 846.491, 401.557, 'masuk fo utama'),
	(73, 1, 701.228, 451.031, 'perempatan sakti'),
	(74, 1, 702.281, 494.715, 'ruang guru 1'),
	(75, 1, 701.228, 539.276, 'ruang guru 2'),
	(76, 1, 698.07, 562.083, 'belokan r guru'),
	(78, 1, 698.597, 589.978, 'kope'),
	(79, 1, 698.07, 631.557, 'pendopo'),
	(80, 1, 698.07, 651.908, 'pertigaan kope'),
	(81, 1, 696.491, 703.487, 'kope-kantin'),
	(82, 1, 644.055, 651.633, 'g bangkirai'),
	(83, 1, 564.522, 652.217, 'g. keruing'),
	(84, 1, 668.07, 561.908, 'belokan pandurata'),
	(85, 1, 669.649, 647.171, 'pandurata 1'),
	(86, 1, 625.965, 564.715, 'masuk pandurata'),
	(87, 1, 632.281, 451.382, 'masuk perpus'),
	(88, 1, 635.965, 495.592, 'perpus 1'),
	(89, 1, 569.123, 498.75, 'perpus 2'),
	(90, 1, 567.018, 449.276, 'perpus 3'),
	(91, 1, 637.544, 409.276, 'perpus 4'),
	(92, 1, 565.965, 406.118, 'perpus 5'),
	(93, 1, 516.491, 454.89, 'belokan sakti'),
	(95, 1, 629.5, 692.04, 'g.kls.belian 4.1'),
	(96, 1, 579.597, 690.481, 'masuk g.kls.belian 4'),
	(97, 1, 503.184, 691.261, 'g.ulin 1.1'),
	(98, 1, 502.404, 644.477, 'masuk g.ulin 1'),
	(100, 1, 504.743, 729.467, 'belokan lap bola'),
	(101, 1, 393.242, 786.387, 'masuk lap bola'),
	(103, 1, 514.88, 548.311, 'unknown'),
	(104, 1, 534.373, 426.153, 'g.kls belian 3.1'),
	(105, 1, 536.712, 371.572, 'g.kls belian 3'),
	(106, 1, 535.932, 318.551, 'corner belian'),
	(107, 1, 690.318, 318.551, 'corner belian 2'),
	(108, 1, 601.43, 317.771, 'g.kls belian 2'),
	(109, 1, 693.437, 370.793, 'g.kls belian 1'),
	(110, 1, 689.539, 425.374, 'corner belian 3'),
	(111, 1, 485.439, 321.206, 'jln perpus'),
	(112, 1, 443.333, 326.469, 'jls pos 2'),
	(113, 1, 454.912, 226.469, 'masuk pos 2'),
	(114, 1, 403.258, 397.713, 'pertigaan sakti'),
	(116, 1, 330.326, 397.713, 'masuk borneo 3.1'),
	(117, 1, 439.348, 436.811, 'shorcut belian 1'),
	(118, 1, 439.348, 473.653, 'shorcut belian 2'),
	(119, 1, 494.988, 473.653, 'shorcut belian 3'),
	(121, 1, 722.281, 573.838, 'lap basket 1.1'),
	(122, 1, 754.386, 574.89, 'lap basket 1.2'),
	(123, 1, 754.386, 605.417, 'lap basket 1.3'),
	(124, 1, 806.491, 490.154, 'lap basket 1.4'),
	(125, 1, 807.544, 598.048, 'lap basket 1.5'),
	(126, 1, 1160.7, 332.895, NULL),
	(127, 1, 345.965, 424.825, NULL),
	(128, 1, 341.754, 416.403, NULL),
	(129, 1, 1539.65, 210.088, NULL),
	(130, 1, 1503.86, 622.719, NULL),
	(131, 1, 1257.54, 157.456, NULL),
	(132, 1, 240.702, 633.246, 'tempat harta karun'),
	(133, 1, 238.596, 650.789, NULL),
	(134, 1, 543.465, 330.668, NULL);

-- Dumping structure for table school_information.school_profile
DROP TABLE IF EXISTS `school_profile`;
CREATE TABLE IF NOT EXISTS `school_profile` (
  `profile_id` int NOT NULL AUTO_INCREMENT,
  `section_key` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`profile_id`),
  UNIQUE KEY `section_key` (`section_key`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table school_information.school_profile: ~3 rows (approximately)
INSERT INTO `school_profile` (`profile_id`, `section_key`, `title`, `content`, `updated_at`) VALUES
	(1, 'sejarah', 'Sejarah Singkat', 'SMA Negeri 10 Samarinda (SMARIDASA) adalah salah satu institusi pendidikan menengah atas unggulan di Kalimantan Timur yang berkomitmen mencetak generasi berprestasi, berkarakter, dan berwawasan global.', '2026-12-08 22:11:49'),
	(2, 'visi', 'Visi', 'Terwujudnya sekolah unggul yang menghasilkan lulusan cerdas, berakhlak mulia, kompetitif, dan cinta lingkungan.', '2026-12-08 22:11:49'),
	(3, 'misi', 'Misi', '1. Menyelenggarakan pembelajaran yang efektif dan berorientasi pada pengembangan potensi peserta didik.\n2. Menanamkan nilai keimanan, ketakwaan, dan budi pekerti luhur.\n3. Mendorong keunggulan akademik maupun non-akademik melalui ekstrakurikuler dan kompetisi.', '2026-12-08 22:11:49');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
