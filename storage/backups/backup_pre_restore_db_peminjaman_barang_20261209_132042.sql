-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: db_peminjaman_barang
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `api_tokens`
--

DROP TABLE IF EXISTS `api_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `api_tokens` (
  `id_token` int(11) NOT NULL AUTO_INCREMENT,
  `id_user` int(11) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`id_token`),
  UNIQUE KEY `token_hash` (`token_hash`),
  KEY `fk_api_tokens_user` (`id_user`),
  KEY `idx_api_tokens_expiry` (`expires_at`),
  CONSTRAINT `fk_api_tokens_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=104 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_tokens`
--

LOCK TABLES `api_tokens` WRITE;
/*!40000 ALTER TABLE `api_tokens` DISABLE KEYS */;
INSERT INTO `api_tokens` VALUES (12,1,'b45ad93a4175d9cb5d0ba5952c6ba8f451a4809180afed0f6fa26a8d39626726','2026-12-07 04:47:48','2026-12-08 11:47:48'),(14,1,'f8224f98b1f0019f65abed3ac9c716edcebe5abbfb78404df4e8932499589a9d','2026-12-09 01:02:18','2026-12-10 08:02:18'),(15,3,'a8cfe599ca2917855ee541b6efa123c45caac57cba7da88343678b3f5f703b1d','2026-12-09 01:02:18','2026-12-10 08:02:18'),(35,1,'05be6990d933e871eee4f7f986c307c59ce7a48df9a719c67bf40e4e8c44d527','2026-12-09 02:07:39','2026-12-10 09:07:39'),(36,2,'1ebff62a15bdefe40c8a0df41de2b72544e5110f03b040ebd00aa028daf770d7','2026-12-09 02:07:39','2026-12-10 09:07:39'),(37,3,'44097ec59232912627254f02c44a0ba3d798496f1d781bfc07d2927f3c4769e5','2026-12-09 02:07:39','2026-12-10 09:07:39'),(41,1,'a582c0cd6c1d46557573415dda040352036f189c28b9136e43433ebc294d96fb','2026-12-09 02:08:24','2026-12-10 09:08:24'),(42,2,'4dc1e2be380cfc00d992daeade60b34293a0e1dc6d6c89c676a79d3d38b9d178','2026-12-09 02:08:24','2026-12-10 09:08:24'),(43,3,'842d8d8f68ba9f91d8269982d08ffa3f32cdcf554dc8a5f1c0df1f118b64109b','2026-12-09 02:08:24','2026-12-10 09:08:24'),(44,4,'c58b113b6d4c3139d3597edb75c3a91a59c2d449f749d71d49551a8a02eb2fe6','2026-12-09 02:08:24','2026-12-10 09:08:24'),(103,1,'3300e8702c7c515f14f6693b6a1dbd72ff89dfac878f2e1c93ce208714c508b8','2026-12-09 06:20:14','2026-12-10 13:20:14');
/*!40000 ALTER TABLE `api_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `barang`
--

DROP TABLE IF EXISTS `barang`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `barang` (
  `id_barang` int(11) NOT NULL AUTO_INCREMENT,
  `id_kategori` int(11) NOT NULL,
  `kode_barang` varchar(20) NOT NULL,
  `barcode` varchar(30) DEFAULT NULL,
  `nama_barang` varchar(100) NOT NULL,
  `stok` int(11) NOT NULL DEFAULT 0,
  `kondisi` enum('baik','rusak ringan','rusak berat') NOT NULL DEFAULT 'baik',
  `keterangan` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_barang`),
  UNIQUE KEY `uq_barang_kode` (`kode_barang`),
  UNIQUE KEY `uq_barang_barcode` (`barcode`),
  KEY `fk_barang_kategori` (`id_kategori`),
  KEY `idx_barang_nama` (`nama_barang`),
  CONSTRAINT `fk_barang_kategori` FOREIGN KEY (`id_kategori`) REFERENCES `kategori` (`id_kategori`) ON UPDATE CASCADE,
  CONSTRAINT `chk_barang_stok` CHECK (`stok` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `barang`
--

LOCK TABLES `barang` WRITE;
/*!40000 ALTER TABLE `barang` DISABLE KEYS */;
INSERT INTO `barang` VALUES (1,1,'BRG-001','BRG-001','Laptop Praktik',10,'baik',NULL),(2,1,'BRG-002','BRG-002','Mouse USB',15,'baik',NULL),(3,2,'BRG-003','BRG-003','Router MikroTik',5,'baik',NULL),(5,2,'BRG-005','BRG-005','Crimping Tool',8,'baik',NULL),(6,3,'BRG-006','BRG-006','Multimeter Digital',7,'baik',NULL),(7,3,'BRG-007','BRG-007','Solder Set',5,'rusak ringan',NULL),(8,4,'BRG-008','BRG-008','Proyektor',15,'baik',NULL),(9,1,'BRG-009','BRG-009','Keyboar',12,'baik',NULL);
/*!40000 ALTER TABLE `barang` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_barang_bi_barcode
BEFORE INSERT ON barang
FOR EACH ROW
BEGIN
    IF NEW.barcode IS NULL OR NEW.barcode = '' THEN
        SET NEW.barcode = NEW.kode_barang;
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_alat_bu_cek_stok
BEFORE UPDATE ON barang
FOR EACH ROW
BEGIN
    IF NEW.stok < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stok alat tidak boleh negatif';
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `kategori`
--

DROP TABLE IF EXISTS `kategori`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `kategori` (
  `id_kategori` int(11) NOT NULL AUTO_INCREMENT,
  `nama_kategori` varchar(50) NOT NULL,
  `deskripsi` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_kategori`),
  UNIQUE KEY `uq_kategori_nama` (`nama_kategori`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kategori`
--

LOCK TABLES `kategori` WRITE;
/*!40000 ALTER TABLE `kategori` DISABLE KEYS */;
INSERT INTO `kategori` VALUES (1,'Komputer','Peralatan komputer'),(2,'Jaringan','Peralatan jaringan komputer'),(3,'Elektronika','Peralatan elektronika'),(4,'Presentasi','Peralatan presentasi');
/*!40000 ALTER TABLE `kategori` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `log_aktivitas`
--

DROP TABLE IF EXISTS `log_aktivitas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `log_aktivitas` (
  `id_log` int(11) NOT NULL AUTO_INCREMENT,
  `id_user` int(11) DEFAULT NULL,
  `aktivitas` varchar(100) NOT NULL,
  `keterangan` text DEFAULT NULL,
  `waktu` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_log`),
  KEY `fk_log_user` (`id_user`),
  KEY `idx_log_waktu` (`waktu`),
  CONSTRAINT `fk_log_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=298 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `log_aktivitas`
--

LOCK TABLES `log_aktivitas` WRITE;
/*!40000 ALTER TABLE `log_aktivitas` DISABLE KEYS */;
INSERT INTO `log_aktivitas` VALUES (10,1,'LOGIN','User admin login ke sistem','2026-12-07 04:46:13'),(11,2,'LOGIN','User petugas1 login ke sistem','2026-12-07 04:46:13'),(12,3,'LOGIN','User siswa1 login ke sistem','2026-12-07 04:46:13'),(13,1,'LOGOUT','User admin logout dari sistem','2026-12-07 04:46:13'),(14,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-07 04:46:13'),(15,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-07 04:46:13'),(16,2,'LOGIN','User petugas1 login ke sistem','2026-12-07 04:46:28'),(17,4,'LOGIN','User siswa2 login ke sistem','2026-12-07 04:46:28'),(23,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-07 04:46:28'),(24,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-07 04:46:28'),(25,1,'LOGIN','User admin login ke sistem','2026-12-07 04:47:48'),(26,1,'LOGIN','User admin login ke sistem','2026-12-08 23:57:00'),(27,1,'LOGOUT','User admin logout dari sistem','2026-12-09 00:16:30'),(28,1,'LOGIN','User admin login ke sistem','2026-12-09 01:02:18'),(29,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:02:18'),(30,1,'LOGIN','User admin login ke sistem','2026-12-09 01:04:18'),(31,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:04:18'),(32,1,'RESTORE DATABASE','Restore database dari backup server: backup_db_peminjaman_barang_20261209_080418.sql','2026-12-09 01:04:19'),(33,1,'HAPUS BACKUP','Menghapus file backup: backup_db_peminjaman_barang_20261209_080418.sql','2026-12-09 01:04:19'),(34,1,'HAPUS BACKUP','Menghapus file backup: backup_pre_restore_db_peminjaman_barang_20261209_080418.sql','2026-12-09 01:04:19'),(35,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:04:19'),(36,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 01:04:19'),(37,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 01:18:05'),(38,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 01:18:27'),(39,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:19:13'),(40,1,'LOGIN','User admin login ke sistem','2026-12-09 01:31:48'),(41,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:31:48'),(42,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 01:31:48'),(43,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 01:31:48'),(44,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:31:48'),(45,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 01:31:48'),(46,1,'LOGIN','User admin login ke sistem','2026-12-09 01:36:05'),(47,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:36:05'),(48,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 01:36:18'),(49,1,'LOGIN','User admin login ke sistem','2026-12-09 01:43:20'),(50,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:43:20'),(51,1,'LOGIN','User admin login ke sistem','2026-12-09 01:47:11'),(52,1,'LOGIN','User admin login ke sistem','2026-12-09 01:47:44'),(53,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 01:47:44'),(54,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:47:44'),(55,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:47:44'),(56,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 01:47:44'),(57,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 01:47:44'),(58,1,'LOGIN','User admin login ke sistem','2026-12-09 01:54:23'),(59,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:54:23'),(60,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 01:54:23'),(61,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 01:54:23'),(62,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 01:54:24'),(63,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 01:54:24'),(64,1,'LOGIN','User admin login ke sistem','2026-12-09 01:54:31'),(65,1,'LOGOUT','User admin logout dari sistem','2026-12-09 01:54:31'),(66,1,'LOGOUT','User admin logout dari sistem','2026-12-09 02:02:27'),(67,1,'LOGIN','User admin login ke sistem','2026-12-09 02:07:39'),(68,1,'LOGIN','User admin login ke sistem','2026-12-09 02:07:39'),(69,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:07:39'),(70,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 02:07:39'),(71,1,'TAMBAH PENGGUNA','Menambahkan pengguna qa_user_1796782059 (peminjam)','2026-12-09 02:07:39'),(72,1,'TAMBAH BARANG','Menambahkan barang QA-82059 - Barang QA Sementara','2026-12-09 02:07:39'),(73,1,'EDIT BARANG','Memperbarui data barang ID 11','2026-12-09 02:07:39'),(74,1,'LOGIN','User admin login ke sistem','2026-12-09 02:07:51'),(75,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 02:07:51'),(76,1,'LOGOUT','User admin logout dari sistem','2026-12-09 02:07:51'),(77,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 02:07:51'),(78,1,'STATUS DISETUJUI','Status peminjaman ID 5 berubah dari menunggu menjadi disetujui','2026-12-09 02:07:53'),(79,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 02:08:21'),(80,1,'LOGIN','User admin login ke sistem','2026-12-09 02:08:24'),(81,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:08:24'),(82,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 02:08:24'),(83,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 02:08:24'),(84,1,'TAMBAH PENGGUNA','Menambahkan pengguna qa_user_1796782104 (peminjam)','2026-12-09 02:08:24'),(85,1,'TAMBAH BARANG','Menambahkan barang QA-82104 - Barang QA Sementara','2026-12-09 02:08:24'),(86,1,'EDIT BARANG','Memperbarui data barang ID 12','2026-12-09 02:08:24'),(87,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 9, jumlah 1','2026-12-09 02:08:24'),(88,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 10, jumlah 2','2026-12-09 02:08:24'),(89,2,'STATUS DISETUJUI','Status peminjaman ID 10 berubah dari menunggu menjadi disetujui','2026-12-09 02:08:24'),(90,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 10 berubah dari disetujui menjadi dikembalikan','2026-12-09 02:08:24'),(91,1,'LOGIN','User admin login ke sistem','2026-12-09 02:08:37'),(92,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:08:38'),(93,2,'STATUS DITOLAK','Status peminjaman ID 9 berubah dari menunggu menjadi ditolak','2026-12-09 02:08:38'),(94,1,'LOGOUT','User admin logout dari sistem','2026-12-09 02:08:38'),(95,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 02:08:38'),(96,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 02:08:55'),(97,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:09:44'),(98,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 6 berubah dari disetujui menjadi dikembalikan','2026-12-09 02:09:55'),(99,1,'STATUS DIKEMBALIKAN','Status peminjaman ID 5 berubah dari disetujui menjadi dikembalikan','2026-12-09 02:09:58'),(100,1,'LOGOUT','User admin logout dari sistem','2026-12-09 02:10:55'),(101,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:11:19'),(102,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 02:11:19'),(103,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 11, jumlah 1','2026-12-09 02:11:19'),(104,2,'STATUS DITOLAK','Status peminjaman ID 11 berubah dari menunggu menjadi ditolak','2026-12-09 02:11:19'),(105,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 02:11:19'),(106,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-09 02:11:19'),(107,8,'REGISTER','Pendaftaran akun peminjam baru: giovany','2026-12-09 02:11:38'),(108,8,'LOGIN','User giovany login ke sistem','2026-12-09 02:11:47'),(109,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 02:13:53'),(110,8,'LOGIN','User giovany login ke sistem','2026-12-09 02:14:18'),(111,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 02:15:29'),(112,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 12, jumlah 6','2026-12-09 02:17:34'),(113,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 02:17:41'),(114,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:18:04'),(115,2,'STATUS DISETUJUI','Status peminjaman ID 12 berubah dari menunggu menjadi disetujui','2026-12-09 02:18:26'),(116,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 02:18:52'),(117,1,'LOGIN','User admin login ke sistem','2026-12-09 02:19:20'),(118,1,'LOGOUT','User admin logout dari sistem','2026-12-09 02:19:54'),(119,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 02:20:12'),(120,3,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 13, jumlah 6','2026-12-09 02:20:25'),(121,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 02:20:28'),(122,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 02:20:42'),(123,2,'STATUS DISETUJUI','Status peminjaman ID 13 berubah dari menunggu menjadi disetujui','2026-12-09 02:20:50'),(124,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 02:21:18'),(125,1,'LOGIN','User admin login ke sistem','2026-12-09 02:21:26'),(126,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_092456.sql','2026-12-09 02:24:56'),(127,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_092459.sql','2026-12-09 02:24:59'),(128,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 12 berubah dari disetujui menjadi dikembalikan','2026-12-09 02:32:41'),(129,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 13 berubah dari disetujui menjadi dikembalikan','2026-12-09 02:32:43'),(130,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_093321.sql','2026-12-09 02:33:21'),(131,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:18:35'),(132,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:18:35'),(133,1,'LOGOUT','User admin logout dari sistem','2026-12-09 03:18:35'),(134,8,'LOGIN','User giovany login ke sistem','2026-12-09 03:18:51'),(135,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 03:22:27'),(136,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 14, jumlah 1','2026-12-09 03:22:27'),(137,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 15, jumlah 1','2026-12-09 03:22:27'),(138,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 16, jumlah 1','2026-12-09 03:22:27'),(139,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-09 03:22:27'),(140,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 03:23:29'),(141,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 03:23:46'),(142,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:26:11'),(143,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:26:11'),(144,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:38:59'),(145,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:38:59'),(146,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:39:32'),(147,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:39:37'),(148,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:41:49'),(149,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:41:49'),(150,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 03:42:55'),(151,8,'LOGIN','User giovany login ke sistem','2026-12-09 03:43:18'),(152,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 17, jumlah 3','2026-12-09 03:43:48'),(153,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 18, jumlah 3','2026-12-09 03:43:48'),(154,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 19, jumlah 2','2026-12-09 03:43:48'),(155,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 03:45:14'),(156,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:45:29'),(157,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:45:29'),(158,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 03:45:32'),(159,2,'STATUS DISETUJUI','Status peminjaman ID 19 berubah dari menunggu menjadi disetujui','2026-12-09 03:45:37'),(160,2,'STATUS DISETUJUI','Status peminjaman ID 18 berubah dari menunggu menjadi disetujui','2026-12-09 03:45:39'),(161,2,'STATUS DISETUJUI','Status peminjaman ID 17 berubah dari menunggu menjadi disetujui','2026-12-09 03:45:41'),(162,2,'STATUS DISETUJUI','Status peminjaman ID 4 berubah dari menunggu menjadi disetujui','2026-12-09 03:45:42'),(163,2,'STATUS DISETUJUI','Status peminjaman ID 3 berubah dari menunggu menjadi disetujui','2026-12-09 03:45:44'),(164,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 03:47:51'),(165,8,'LOGIN','User giovany login ke sistem','2026-12-09 03:48:01'),(166,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 03:48:17'),(167,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 03:48:31'),(168,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 03:48:50'),(169,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 03:49:06'),(170,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 20, jumlah 1','2026-12-09 03:49:26'),(171,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 21, jumlah 1','2026-12-09 03:49:34'),(172,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 22, jumlah 1','2026-12-09 03:49:34'),(173,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-09 03:49:47'),(174,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 03:49:57'),(175,2,'STATUS DISETUJUI','Status peminjaman ID 22 berubah dari menunggu menjadi disetujui','2026-12-09 03:50:02'),(176,2,'STATUS DISETUJUI','Status peminjaman ID 21 berubah dari menunggu menjadi disetujui','2026-12-09 03:50:04'),(177,2,'STATUS DISETUJUI','Status peminjaman ID 20 berubah dari menunggu menjadi disetujui','2026-12-09 03:50:05'),(178,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 21 berubah dari disetujui menjadi dikembalikan','2026-12-09 03:50:16'),(179,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 03:50:33'),(180,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 03:50:45'),(181,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-09 03:52:10'),(182,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 03:52:22'),(183,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 03:59:29'),(184,8,'LOGIN','User giovany login ke sistem','2026-12-09 03:59:39'),(185,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 03:59:59'),(186,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 04:00:11'),(187,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 20 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:16'),(188,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 19 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:18'),(189,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 18 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:20'),(190,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 17 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:22'),(191,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 22 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:24'),(192,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 4 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:26'),(193,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 3 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:00:29'),(194,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 04:00:42'),(195,8,'LOGIN','User giovany login ke sistem','2026-12-09 04:01:00'),(196,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 04:02:20'),(197,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 04:02:30'),(198,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 04:06:13'),(199,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 04:06:14'),(200,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 04:06:40'),(201,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 04:06:44'),(202,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 04:07:32'),(203,8,'LOGIN','User giovany login ke sistem','2026-12-09 04:07:44'),(204,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 04:14:39'),(205,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 04:14:41'),(206,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 04:18:54'),(207,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 04:19:04'),(208,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 04:19:48'),(209,8,'LOGIN','User giovany login ke sistem','2026-12-09 04:19:59'),(210,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 04:24:11'),(211,1,'LOGIN','User admin login ke sistem','2026-12-09 04:24:18'),(212,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_112422.sql','2026-12-09 04:24:22'),(213,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_112424.sql','2026-12-09 04:24:24'),(214,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_112426.sql','2026-12-09 04:24:26'),(215,1,'HAPUS BACKUP','Menghapus file backup: backup_db_peminjaman_barang_20261209_112426.sql','2026-12-09 04:24:30'),(216,1,'HAPUS BACKUP','Menghapus file backup: backup_db_peminjaman_barang_20261209_112424.sql','2026-12-09 04:24:32'),(217,1,'LOGOUT','User admin logout dari sistem','2026-12-09 04:24:54'),(218,8,'LOGIN','User giovany login ke sistem','2026-12-09 04:25:10'),(219,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 23, jumlah 5','2026-12-09 04:25:36'),(220,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 24, jumlah 1','2026-12-09 04:25:36'),(221,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 25, jumlah 1','2026-12-09 04:25:36'),(222,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 04:26:30'),(223,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 04:26:41'),(224,2,'STATUS DISETUJUI','Status peminjaman ID 25 berubah dari menunggu menjadi disetujui','2026-12-09 04:26:46'),(225,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 25 berubah dari disetujui menjadi dikembalikan','2026-12-09 04:26:52'),(226,1,'LOGIN','User admin login ke sistem','2026-12-09 04:27:22'),(227,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 04:27:22'),(228,1,'LOGOUT','User admin logout dari sistem','2026-12-09 04:27:30'),(229,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 04:27:30'),(230,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 04:34:03'),(231,1,'LOGIN','User admin login ke sistem','2026-12-09 04:34:13'),(232,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_113524.sql','2026-12-09 04:35:24'),(233,1,'STATUS DISETUJUI','Status peminjaman ID 24 berubah dari menunggu menjadi disetujui','2026-12-09 04:35:38'),(234,1,'LOGOUT','User admin logout dari sistem','2026-12-09 05:34:24'),(235,8,'LOGIN','User giovany login ke sistem','2026-12-09 05:34:37'),(236,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 26, jumlah 1','2026-12-09 05:34:54'),(237,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 05:34:59'),(238,8,'LOGIN','User giovany login ke sistem','2026-12-09 05:35:28'),(239,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 05:35:52'),(240,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 05:36:07'),(241,2,'STATUS DISETUJUI','Status peminjaman ID 26 berubah dari menunggu menjadi disetujui','2026-12-09 05:36:12'),(242,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 26 berubah dari disetujui menjadi dikembalikan','2026-12-09 05:36:15'),(243,1,'STATUS DIKEMBALIKAN','Status peminjaman ID 24 berubah dari disetujui menjadi dikembalikan','2026-12-09 05:36:16'),(244,2,'STATUS DISETUJUI','Status peminjaman ID 23 berubah dari menunggu menjadi disetujui','2026-12-09 05:36:18'),(245,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 23 berubah dari disetujui menjadi dikembalikan','2026-12-09 05:36:21'),(246,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 05:47:15'),(247,1,'LOGIN','User admin login ke sistem','2026-12-09 05:47:28'),(248,1,'LOGOUT','User admin logout dari sistem','2026-12-09 05:47:48'),(249,8,'LOGIN','User giovany login ke sistem','2026-12-09 05:47:57'),(250,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 27, jumlah 1','2026-12-09 05:48:13'),(251,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 28, jumlah 1','2026-12-09 05:48:13'),(252,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 05:48:16'),(253,1,'LOGIN','User admin login ke sistem','2026-12-09 05:48:30'),(254,1,'STATUS DISETUJUI','Status peminjaman ID 28 berubah dari menunggu menjadi disetujui','2026-12-09 05:48:34'),(255,1,'STATUS DISETUJUI','Status peminjaman ID 27 berubah dari menunggu menjadi disetujui','2026-12-09 05:48:36'),(256,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_125127.sql','2026-12-09 05:51:27'),(257,1,'EDIT BARANG','Memperbarui data barang ID 9','2026-12-09 05:56:55'),(258,1,'TAMBAH BARANG','Menambahkan barang BRG-263 - handpone','2026-12-09 05:57:38'),(259,1,'EDIT BARANG','Memperbarui data barang ID 9','2026-12-09 05:58:23'),(260,1,'EDIT BARANG','Memperbarui data barang ID 8','2026-12-09 05:58:34'),(261,1,'LOGIN','User admin login ke sistem','2026-12-09 05:58:46'),(262,4,'LOGIN','User siswa2 login ke sistem','2026-12-09 05:58:46'),(263,1,'TAMBAH BARANG','Menambahkan barang DEL-5926 - QA Delete Guard','2026-12-09 05:58:46'),(264,4,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 29, jumlah 1','2026-12-09 05:58:46'),(265,1,'STATUS DISETUJUI','Status peminjaman ID 29 berubah dari menunggu menjadi disetujui','2026-12-09 05:58:46'),(266,1,'STATUS DIKEMBALIKAN','Status peminjaman ID 29 berubah dari disetujui menjadi dikembalikan','2026-12-09 05:58:46'),(267,1,'HAPUS BARANG','Menghapus barang DEL-5926 - QA Delete Guard','2026-12-09 05:58:46'),(268,1,'LOGOUT','User admin logout dari sistem','2026-12-09 05:58:46'),(269,4,'LOGOUT','User siswa2 logout dari sistem','2026-12-09 05:58:46'),(270,1,'HAPUS BARANG','Menghapus barang BRG-004 - Switch 8 Port','2026-12-09 05:59:28'),(271,1,'LOGOUT','User admin logout dari sistem','2026-12-09 06:07:35'),(272,3,'LOGIN','User siswa1 login ke sistem','2026-12-09 06:07:50'),(273,3,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 30, jumlah 1','2026-12-09 06:08:06'),(274,3,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 31, jumlah 1','2026-12-09 06:08:06'),(275,3,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 32, jumlah 1','2026-12-09 06:08:06'),(276,3,'LOGOUT','User siswa1 logout dari sistem','2026-12-09 06:08:41'),(277,8,'LOGIN','User giovany login ke sistem','2026-12-09 06:10:55'),(278,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 06:12:04'),(279,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 06:12:14'),(280,2,'STATUS DISETUJUI','Status peminjaman ID 32 berubah dari menunggu menjadi disetujui','2026-12-09 06:12:23'),(281,2,'STATUS DISETUJUI','Status peminjaman ID 31 berubah dari menunggu menjadi disetujui','2026-12-09 06:12:25'),(282,2,'STATUS DISETUJUI','Status peminjaman ID 30 berubah dari menunggu menjadi disetujui','2026-12-09 06:12:26'),(283,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 32 berubah dari disetujui menjadi dikembalikan','2026-12-09 06:12:28'),(284,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 31 berubah dari disetujui menjadi dikembalikan','2026-12-09 06:12:30'),(285,2,'STATUS DIKEMBALIKAN','Status peminjaman ID 30 berubah dari disetujui menjadi dikembalikan','2026-12-09 06:12:32'),(286,1,'STATUS DIKEMBALIKAN','Status peminjaman ID 28 berubah dari disetujui menjadi dikembalikan','2026-12-09 06:12:33'),(287,1,'STATUS DIKEMBALIKAN','Status peminjaman ID 27 berubah dari disetujui menjadi dikembalikan','2026-12-09 06:12:35'),(288,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 06:13:23'),(289,8,'LOGIN','User giovany login ke sistem','2026-12-09 06:18:37'),(290,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 33, jumlah 3','2026-12-09 06:18:56'),(291,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 34, jumlah 3','2026-12-09 06:18:56'),(292,8,'PENGAJUAN PEMINJAMAN','Pengajuan peminjaman ID 35, jumlah 3','2026-12-09 06:18:56'),(293,8,'LOGOUT','User giovany logout dari sistem','2026-12-09 06:19:20'),(294,2,'LOGIN','User petugas1 login ke sistem','2026-12-09 06:19:33'),(295,2,'LOGOUT','User petugas1 logout dari sistem','2026-12-09 06:20:07'),(296,1,'LOGIN','User admin login ke sistem','2026-12-09 06:20:14'),(297,1,'BACKUP DATABASE','Membuat backup database: backup_db_peminjaman_barang_20261209_132017.sql','2026-12-09 06:20:17');
/*!40000 ALTER TABLE `log_aktivitas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `peminjaman`
--

DROP TABLE IF EXISTS `peminjaman`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `peminjaman` (
  `id_peminjaman` int(11) NOT NULL AUTO_INCREMENT,
  `id_user` int(11) NOT NULL,
  `id_barang` int(11) NOT NULL,
  `id_petugas` int(11) DEFAULT NULL,
  `jumlah` int(11) NOT NULL DEFAULT 1,
  `tgl_pengajuan` datetime NOT NULL DEFAULT current_timestamp(),
  `tgl_pinjam` date NOT NULL,
  `tgl_kembali_rencana` date NOT NULL,
  `status` enum('menunggu','disetujui','ditolak','dikembalikan') NOT NULL DEFAULT 'menunggu',
  `catatan` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_peminjaman`),
  KEY `fk_peminjaman_user` (`id_user`),
  KEY `fk_peminjaman_barang` (`id_barang`),
  KEY `fk_peminjaman_petugas` (`id_petugas`),
  KEY `idx_peminjaman_status` (`status`),
  CONSTRAINT `fk_peminjaman_barang` FOREIGN KEY (`id_barang`) REFERENCES `barang` (`id_barang`) ON UPDATE CASCADE,
  CONSTRAINT `fk_peminjaman_petugas` FOREIGN KEY (`id_petugas`) REFERENCES `users` (`id_user`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_peminjaman_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON UPDATE CASCADE,
  CONSTRAINT `chk_pinjam_jumlah` CHECK (`jumlah` > 0),
  CONSTRAINT `chk_pinjam_tanggal` CHECK (`tgl_kembali_rencana` >= `tgl_pinjam`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `peminjaman`
--

LOCK TABLES `peminjaman` WRITE;
/*!40000 ALTER TABLE `peminjaman` DISABLE KEYS */;
INSERT INTO `peminjaman` VALUES (1,4,3,2,2,'2026-12-07 09:25:17','2026-12-07','2026-12-09','dikembalikan',NULL),(2,3,8,2,5,'2026-12-07 09:25:17','2026-12-07','2026-12-09','ditolak','Stok tidak mencukupi'),(3,3,1,2,1,'2026-12-07 09:25:17','2026-12-07','2026-12-10','dikembalikan',NULL),(4,3,2,2,1,'2026-12-07 09:25:17','2026-12-07','2026-12-10','dikembalikan',NULL),(6,4,6,2,1,'2026-12-07 09:25:17','2026-11-27','2026-12-02','dikembalikan',NULL),(12,8,9,2,6,'2026-12-09 09:17:34','2026-12-09','2026-12-11','dikembalikan','sasasa'),(13,3,9,2,6,'2026-12-09 09:20:25','2026-12-09','2026-12-11','dikembalikan','ssda'),(17,8,9,2,3,'2026-12-09 10:43:48','2026-12-09','2026-12-11','dikembalikan',NULL),(18,8,8,2,3,'2026-12-09 10:43:48','2026-12-09','2026-12-11','dikembalikan',NULL),(19,8,7,2,2,'2026-12-09 10:43:48','2026-12-09','2026-12-11','dikembalikan',NULL),(20,4,6,2,1,'2026-12-09 10:49:26','2026-12-09','2026-12-11','dikembalikan','ddds'),(21,4,9,2,1,'2026-12-09 10:49:34','2026-12-09','2026-12-11','dikembalikan',NULL),(22,4,7,2,1,'2026-12-09 10:49:34','2026-12-09','2026-12-11','dikembalikan',NULL),(23,8,5,2,5,'2026-12-09 11:25:36','2026-12-09','2026-12-11','dikembalikan',NULL),(24,8,9,1,1,'2026-12-09 11:25:36','2026-12-09','2026-12-11','dikembalikan',NULL),(25,8,8,2,1,'2026-12-09 11:25:36','2026-12-09','2026-12-11','dikembalikan',NULL),(26,8,7,2,1,'2026-12-09 12:34:54','2026-12-09','2026-12-11','dikembalikan',NULL),(27,8,9,1,1,'2026-12-09 12:48:13','2026-12-09','2026-12-11','dikembalikan',NULL),(28,8,8,1,1,'2026-12-09 12:48:13','2026-12-09','2026-12-11','dikembalikan',NULL),(30,3,9,2,1,'2026-12-09 13:08:06','2026-12-09','2026-12-11','dikembalikan',NULL),(31,3,8,2,1,'2026-12-09 13:08:06','2026-12-09','2026-12-11','dikembalikan',NULL),(32,3,7,2,1,'2026-12-09 13:08:06','2026-12-09','2026-12-11','dikembalikan',NULL),(33,8,9,NULL,3,'2026-12-09 13:18:56','2026-12-09','2026-12-11','menunggu',NULL),(34,8,8,NULL,3,'2026-12-09 13:18:56','2026-12-09','2026-12-11','menunggu',NULL),(35,8,7,NULL,3,'2026-12-09 13:18:56','2026-12-09','2026-12-11','menunggu',NULL);
/*!40000 ALTER TABLE `peminjaman` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_peminjaman_ai_log
AFTER INSERT ON peminjaman
FOR EACH ROW
BEGIN
    INSERT INTO log_aktivitas (id_user, aktivitas, keterangan)
    VALUES (
        NEW.id_user,
        'PENGAJUAN PEMINJAMAN',
        CONCAT('Pengajuan peminjaman ID ', NEW.id_peminjaman,
               ', jumlah ', NEW.jumlah)
    );
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_peminjaman_au_log
AFTER UPDATE ON peminjaman
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO log_aktivitas (id_user, aktivitas, keterangan)
        VALUES (
            COALESCE(NEW.id_petugas, NEW.id_user),
            CONCAT('STATUS ', UPPER(NEW.status)),
            CONCAT('Status peminjaman ID ', NEW.id_peminjaman,
                   ' berubah dari ', OLD.status, ' menjadi ', NEW.status)
        );
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `pengembalian`
--

DROP TABLE IF EXISTS `pengembalian`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `pengembalian` (
  `id_pengembalian` int(11) NOT NULL AUTO_INCREMENT,
  `id_peminjaman` int(11) NOT NULL,
  `id_petugas` int(11) NOT NULL,
  `tgl_kembali` date NOT NULL,
  `kondisi_kembali` enum('baik','rusak ringan','rusak berat') NOT NULL DEFAULT 'baik',
  `hari_terlambat` int(11) NOT NULL DEFAULT 0,
  `denda` decimal(10,2) NOT NULL DEFAULT 0.00,
  `catatan` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_pengembalian`),
  UNIQUE KEY `uq_pengembalian_peminjaman` (`id_peminjaman`),
  KEY `fk_pengembalian_petugas` (`id_petugas`),
  CONSTRAINT `fk_pengembalian_peminjaman` FOREIGN KEY (`id_peminjaman`) REFERENCES `peminjaman` (`id_peminjaman`) ON UPDATE CASCADE,
  CONSTRAINT `fk_pengembalian_petugas` FOREIGN KEY (`id_petugas`) REFERENCES `users` (`id_user`) ON UPDATE CASCADE,
  CONSTRAINT `chk_pengembalian_hari` CHECK (`hari_terlambat` >= 0),
  CONSTRAINT `chk_pengembalian_denda` CHECK (`denda` >= 0)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pengembalian`
--

LOCK TABLES `pengembalian` WRITE;
/*!40000 ALTER TABLE `pengembalian` DISABLE KEYS */;
INSERT INTO `pengembalian` VALUES (1,1,2,'2026-12-13','baik',4,16000.00,NULL),(4,6,2,'2026-12-09','baik',7,14000.00,NULL),(6,12,1,'2026-12-09','baik',0,0.00,NULL),(7,13,1,'2026-12-09','baik',0,0.00,NULL),(8,21,2,'2026-12-09','baik',0,0.00,NULL),(9,20,2,'2026-12-09','baik',0,0.00,NULL),(10,19,2,'2026-12-09','baik',0,0.00,NULL),(11,18,2,'2026-12-09','baik',0,0.00,NULL),(12,17,2,'2026-12-09','baik',0,0.00,NULL),(13,22,2,'2026-12-09','baik',0,0.00,NULL),(14,4,2,'2026-12-09','baik',0,0.00,NULL),(15,3,2,'2026-12-09','baik',0,0.00,NULL),(16,25,2,'2026-12-09','baik',0,0.00,NULL),(17,26,2,'2026-12-09','baik',0,0.00,NULL),(18,24,2,'2026-12-09','baik',0,0.00,NULL),(19,23,2,'2026-12-09','baik',0,0.00,NULL),(21,32,2,'2026-12-09','baik',0,0.00,NULL),(22,31,2,'2026-12-09','baik',0,0.00,NULL),(23,30,2,'2026-12-09','baik',0,0.00,NULL),(24,28,2,'2026-12-09','baik',0,0.00,NULL),(25,27,2,'2026-12-09','baik',0,0.00,NULL);
/*!40000 ALTER TABLE `pengembalian` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER trg_pengembalian_ai
AFTER INSERT ON pengembalian
FOR EACH ROW
BEGIN
    DECLARE v_id_barang INT;
    DECLARE v_jumlah INT;

    SELECT id_barang, jumlah
    INTO v_id_barang, v_jumlah
    FROM peminjaman
    WHERE id_peminjaman = NEW.id_peminjaman;

    UPDATE barang
    SET stok = stok + v_jumlah
    WHERE id_barang = v_id_barang;

    UPDATE peminjaman
    SET status = 'dikembalikan'
    WHERE id_peminjaman = NEW.id_peminjaman;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id_user` int(11) NOT NULL AUTO_INCREMENT,
  `nama_lengkap` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','petugas','peminjam') NOT NULL DEFAULT 'peminjam',
  `no_telp` varchar(15) DEFAULT NULL,
  `status` enum('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_user`),
  UNIQUE KEY `uq_users_username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Administrator','admin','$2y$10$jA7fCOrpumBRDfByHkRb/.oYeVEJlmw3StosTNscA5a4S85O40cBm','admin','081200000001','aktif','2026-12-07 02:25:17'),(2,'Budi Petugas','petugas1','$2y$10$LymHdN77G9pMg6r1tTD/ge7X7DTGvpKMpBc1NkBdkJnbk1lncQNKK','petugas','081200000002','aktif','2026-12-07 02:25:17'),(3,'Siti Aminah','siswa1','$2y$10$gOPEc9rZYZBA7nw5KmVCWunJ7UeQc1owAXG7miubbe7ZpINsUDGk2','peminjam','081200000003','aktif','2026-12-07 02:25:17'),(4,'Andi Pratama','siswa2','$2y$10$la8WlZOvCZV3kpM90x0fUuRaxqccMY0kko19Fo4chhgRbswzADqey','peminjam','081200000004','aktif','2026-12-07 02:25:17'),(8,'Giovanny','giovany','$2y$10$cjvhxTNfDyav1um8HH/m8egv/Y.pd03RlCPNEq6dL7XxnsNbzbQY6','peminjam','08888888888','aktif','2026-12-09 02:11:38');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `v_inventaris_barang`
--

DROP TABLE IF EXISTS `v_inventaris_barang`;
/*!50001 DROP VIEW IF EXISTS `v_inventaris_barang`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_inventaris_barang` AS SELECT
 1 AS `id_barang`,
  1 AS `kode_barang`,
  1 AS `barcode`,
  1 AS `nama_barang`,
  1 AS `nama_kategori`,
  1 AS `kondisi`,
  1 AS `stok_tersedia`,
  1 AS `sedang_dipinjam`,
  1 AS `total_aset` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `v_laporan_peminjaman`
--

DROP TABLE IF EXISTS `v_laporan_peminjaman`;
/*!50001 DROP VIEW IF EXISTS `v_laporan_peminjaman`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `v_laporan_peminjaman` AS SELECT
 1 AS `id_peminjaman`,
  1 AS `peminjam`,
  1 AS `nama_barang`,
  1 AS `nama_kategori`,
  1 AS `jumlah`,
  1 AS `tgl_pinjam`,
  1 AS `tgl_kembali_rencana`,
  1 AS `tgl_kembali`,
  1 AS `denda`,
  1 AS `status` */;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `v_inventaris_barang`
--

/*!50001 DROP VIEW IF EXISTS `v_inventaris_barang`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_inventaris_barang` AS select 1 AS `id_barang`,1 AS `kode_barang`,1 AS `barcode`,1 AS `nama_barang`,1 AS `nama_kategori`,1 AS `kondisi`,1 AS `stok_tersedia`,1 AS `sedang_dipinjam`,1 AS `total_aset` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_laporan_peminjaman`
--

/*!50001 DROP VIEW IF EXISTS `v_laporan_peminjaman`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8 */;
/*!50001 SET character_set_results     = utf8 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_laporan_peminjaman` AS select 1 AS `id_peminjaman`,1 AS `peminjam`,1 AS `nama_barang`,1 AS `nama_kategori`,1 AS `jumlah`,1 AS `tgl_pinjam`,1 AS `tgl_kembali_rencana`,1 AS `tgl_kembali`,1 AS `denda`,1 AS `status` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09 13:20:42
