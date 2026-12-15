CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('patient', 'admin') NOT NULL DEFAULT 'patient',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
  expires INT UNSIGNED NOT NULL,
  data MEDIUMTEXT COLLATE utf8mb4_bin,
  PRIMARY KEY (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id BIGINT UNSIGNED NULL,
  patient_name VARCHAR(120) NOT NULL,
  patient_email VARCHAR(190) NOT NULL,
  patient_phone VARCHAR(30) NOT NULL DEFAULT '',
  department VARCHAR(80) NOT NULL,
  doctor VARCHAR(120) NOT NULL,
  date DATE NOT NULL,
  time VARCHAR(5) NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appointments_patient_id (patient_id),
  KEY idx_appointments_status (status),
  KEY idx_appointments_date (date),
  CONSTRAINT fk_appointments_patient
    FOREIGN KEY (patient_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bed_bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id BIGINT UNSIGNED NULL,
  patient_name VARCHAR(120) NOT NULL,
  patient_email VARCHAR(190) NOT NULL,
  patient_phone VARCHAR(30) NOT NULL DEFAULT '',
  bed_type VARCHAR(20) NOT NULL,
  ward VARCHAR(80) NOT NULL,
  bed_number VARCHAR(10) NULL,
  admission_date DATE NOT NULL,
  discharge_date DATE NULL,
  reason TEXT NOT NULL,
  emergency_contact VARCHAR(30) NOT NULL,
  medical_history TEXT NOT NULL,
  status ENUM('pending', 'confirmed', 'occupied', 'discharged', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_bed_bookings_patient_id (patient_id),
  KEY idx_bed_bookings_status (status),
  KEY idx_bed_bookings_admission_date (admission_date),
  CONSTRAINT fk_bed_bookings_patient
    FOREIGN KEY (patient_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS patients (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  age INT NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL,
  blood_group VARCHAR(5) NOT NULL,
  address VARCHAR(255) NOT NULL,
  emergency_contact VARCHAR(30) NOT NULL,
  medical_history JSON NOT NULL,
  last_visit DATE NOT NULL,
  status ENUM('active', 'inactive') NOT NULL,
  registration_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_patients_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
