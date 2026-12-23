-- MySQL dump 10.13  Distrib 8.0.42, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: smart_agri
-- ------------------------------------------------------
-- Server version	9.4.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `disease_recommendations`
--

DROP TABLE IF EXISTS `disease_recommendations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `disease_recommendations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `diseaseName` varchar(100) DEFAULT NULL,
  `description` text,
  `recommendation` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `disease_recommendations`
--

LOCK TABLES `disease_recommendations` WRITE;
/*!40000 ALTER TABLE `disease_recommendations` DISABLE KEYS */;
INSERT INTO `disease_recommendations` VALUES (1,'Tomato___Bacterial_spot','Bacterial spot causes dark, water-soaked lesions on leaves and fruit.','Use copper-based bactericide spray and avoid overhead watering.'),(2,'Tomato___Early_blight','Early blight causes dark concentric spots on older leaves.','Remove infected leaves and apply fungicide like mancozeb or chlorothalonil.'),(3,'Tomato___Late_blight','Late blight is a severe disease that quickly destroys leaves and fruits in wet conditions.','Remove infected plants immediately and apply copper-based fungicide.'),(4,'Tomato___Leaf_Mold','Leaf mold causes yellow spots on upper leaf surfaces and mold underneath.','Improve ventilation and apply fungicide in greenhouse conditions.'),(5,'Tomato___Septoria_leaf_spot','Septoria leaf spot causes many small dark spots on leaves leading to defoliation.','Remove infected leaves and use protective fungicide sprays.'),(6,'Tomato___Spider_mites Two-spotted_spider_mite','Spider mites damage leaves by sucking plant sap causing yellowing and webbing.','Apply miticide or insecticidal soap and increase humidity.'),(7,'Tomato___Target_Spot','Target spot causes dark circular lesions on leaves and stems.','Use fungicide and remove infected plant debris.'),(8,'Tomato___Tomato_Yellow_Leaf_Curl_Virus','This virus causes yellowing and curling of leaves and stunted growth.','Remove infected plants and control whiteflies using insect nets or pesticides.'),(9,'Tomato___Tomato_mosaic_virus','Mosaic virus causes mottled light and dark green patterns on leaves.','Remove infected plants and disinfect tools regularly.'),(10,'Tomato___healthy','The tomato plant shows no signs of disease.','Continue proper irrigation, fertilization, and regular monitoring.'),(11,'Apple___Apple_scab','Apple scab is a fungal disease causing dark spots on leaves and fruit.','Prune infected leaves and apply sulfur-based fungicide.'),(12,'Apple___Black_rot','Black rot causes fruit rot and leaf spots in apple trees.','Remove infected branches and apply copper fungicide.'),(13,'Apple___Cedar_apple_rust','Cedar apple rust causes orange-yellow spots on leaves.','Remove nearby cedar trees and apply preventive fungicide sprays.'),(14,'Apple___healthy','Apple plant is healthy with no visible disease symptoms.','Maintain proper pruning, fertilization, and irrigation.'),(15,'Potato___Early_blight','Early blight causes dark leaf spots and yellowing in potato plants.','Remove infected leaves and apply fungicide regularly.'),(16,'Potato___Late_blight','Late blight is a destructive disease causing rapid plant decay.','Remove infected plants and apply copper-based fungicide.'),(17,'Potato___healthy','Potato plant is healthy with no disease symptoms.','Maintain proper soil moisture and fertilization.');
/*!40000 ALTER TABLE `disease_recommendations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `plant_disease_prediction`
--

DROP TABLE IF EXISTS `plant_disease_prediction`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `plant_disease_prediction` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `image_path` varchar(255) DEFAULT NULL,
  `disease_recommendations` bigint DEFAULT NULL,
  `confidence` double DEFAULT NULL,
  `status` varchar(50) DEFAULT NULL,
  `prediction_date` datetime DEFAULT CURRENT_TIMESTAMP,
  `user_id` bigint DEFAULT NULL,
  `weather_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `disease_recommendationId_idx` (`disease_recommendations`),
  KEY `plant_disease_prediction_ibfk_2` (`weather_id`),
  KEY `plant_disease_prediction_ibfk_1` (`user_id`),
  CONSTRAINT `disease_recommendationId` FOREIGN KEY (`disease_recommendations`) REFERENCES `disease_recommendations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `plant_disease_prediction_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `plant_disease_prediction_ibfk_2` FOREIGN KEY (`weather_id`) REFERENCES `weathers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `plant_disease_prediction`
--

LOCK TABLES `plant_disease_prediction` WRITE;
/*!40000 ALTER TABLE `plant_disease_prediction` DISABLE KEYS */;
INSERT INTO `plant_disease_prediction` VALUES (19,'uploads/18f39334-5e62-49b5-8e82-e1240a7cba1d.JPG',12,93.27,'DISEASE DETECTED','2026-05-19 12:55:39',2,26),(20,'uploads/d975b21e-13b6-4ca0-ae4b-dac56f803c86.JPG',1,42.08,'DISEASE DETECTED','2026-05-19 13:11:03',2,27),(21,'uploads/88971c6c-3c65-4adc-9498-9edb6661f84c.JPG',1,86.4,'DISEASE DETECTED','2026-05-19 13:11:16',2,28),(22,'uploads/0b14c459-bd99-4552-a4d5-3d183a15154c.JPG',7,98.94,'DISEASE DETECTED','2026-05-19 15:52:51',2,29),(23,'uploads/f3cc9f11-ca37-4542-b5a8-742e1f13ff23.JPG',17,47.71,'HEALTHY PLANT','2026-05-19 15:53:00',2,30),(24,'uploads/8d9a54ae-c7da-45c4-8df9-4d8938163f24.JPG',7,97.5,'DISEASE DETECTED','2026-05-21 09:09:53',4,31),(25,'uploads/c60acf4f-ce72-432d-8aa7-b726f19a7b98.JPG',14,72.39,'HEALTHY PLANT','2026-05-21 09:10:28',4,32),(26,'uploads/65b39691-50c6-4209-b1ad-beaf71be6262.jpg',15,60.28,'DISEASE DETECTED','2026-05-21 09:12:27',4,33),(27,'uploads/1f4e1dcf-e4a1-4c5e-a1a4-a995b35bbdff.jpg',3,99.79,'DISEASE DETECTED','2026-05-21 09:16:26',4,34),(28,'uploads/38fa9760-0d7d-484e-a34e-f6ac831dfcb2.jpg',12,38.35,'DISEASE DETECTED','2026-05-21 10:52:24',2,35),(29,'uploads/c508165c-5427-4a1d-b87d-50e0166439fa.jpg',9,92.62,'DISEASE DETECTED','2026-05-21 10:55:13',2,36),(30,'uploads/4f6c77d9-dbad-4bbf-b0f2-b06c4d6b7692.jpg',4,98.65,'DISEASE DETECTED','2026-05-26 20:23:49',2,37);
/*!40000 ALTER TABLE `plant_disease_prediction` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(45) DEFAULT NULL,
  `email` varchar(45) DEFAULT NULL,
  `password` text,
  `phone` varchar(45) DEFAULT NULL,
  `role` varchar(45) DEFAULT NULL,
  `active` tinyint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email_UNIQUE` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'waiyan','waiyan@gmail.com','1234','09781811866','ADMIN',1),(2,'ZweZwe','zwe@gmail.com','1234','099866546578','USER',1),(4,'thanthar','thanthar@gmail.com','1234','09789814752','USER',1),(5,'songdagon','imzysongyzy@gmail.com','1234','09987562442','USER',1);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `weathers`
--

DROP TABLE IF EXISTS `weathers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `weathers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `temperature` double DEFAULT NULL,
  `humidity` double DEFAULT NULL,
  `w_condition` varchar(100) DEFAULT NULL,
  `w_date` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `weathers`
--

LOCK TABLES `weathers` WRITE;
/*!40000 ALTER TABLE `weathers` DISABLE KEYS */;
INSERT INTO `weathers` VALUES (1,27.33,69,'Clear','2026-05-12 20:04:43'),(2,27.33,69,'Clear','2026-05-12 20:08:53'),(3,26.52,73,'Clouds','2026-05-12 20:13:18'),(4,26.52,73,'Clouds','2026-05-12 20:15:02'),(5,26.52,73,'Clouds','2026-05-12 20:18:39'),(6,26.52,73,'Clouds','2026-05-12 20:47:56'),(7,26.52,73,'Clouds','2026-05-12 20:48:09'),(8,26.52,73,'Clouds','2026-05-12 20:48:20'),(9,26.52,73,'Clouds','2026-05-12 20:53:20'),(10,26.17,74,'Clouds','2026-05-12 21:18:20'),(11,26.17,74,'Clouds','2026-05-12 21:20:35'),(12,26.17,74,'Clouds','2026-05-12 21:39:20'),(13,26.17,74,'Clouds','2026-05-12 21:50:07'),(14,31.82,49,'Clear','2026-05-13 10:53:07'),(15,33.05,45,'Clear','2026-05-13 11:03:17'),(16,33.05,45,'Clear','2026-05-13 11:04:05'),(17,33.05,45,'Clear','2026-05-13 11:04:21'),(18,33.05,45,'Clear','2026-05-13 11:04:42'),(19,29.74,62,'Clouds','2026-05-18 01:21:15'),(20,30.26,63,'Rain','2026-05-18 20:53:15'),(21,30.26,63,'Rain','2026-05-18 20:53:29'),(22,29.64,65,'Clouds','2026-05-18 22:04:27'),(23,36.01,42,'Clouds','2026-05-19 12:47:00'),(24,36.01,42,'Clouds','2026-05-19 12:47:19'),(25,36.01,42,'Clouds','2026-05-19 12:53:10'),(26,36.01,42,'Clouds','2026-05-19 12:55:39'),(27,36.96,39,'Clear','2026-05-19 13:11:02'),(28,36.96,39,'Clear','2026-05-19 13:11:16'),(29,38.1,32,'Clear','2026-05-19 15:52:51'),(30,38.1,32,'Clear','2026-05-19 15:53:00'),(31,34.63,47,'Clear','2026-05-21 09:09:53'),(32,34.63,47,'Clear','2026-05-21 09:10:28'),(33,34.63,47,'Clear','2026-05-21 09:12:27'),(34,34.63,47,'Clear','2026-05-21 09:16:26'),(35,36.27,42,'Clear','2026-05-21 10:52:24'),(36,36.27,42,'Clear','2026-05-21 10:55:13'),(37,32.39,51,'Clear','2026-05-26 20:23:49');
/*!40000 ALTER TABLE `weathers` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-30 22:38:48
