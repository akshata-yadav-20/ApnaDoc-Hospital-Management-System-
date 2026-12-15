import bcrypt from 'bcrypt';
import { pathToFileURL } from 'node:url';
import pool from './pool.js';

const SALT_ROUNDS = 12;

const USERS = [
  {
    id: 1,
    name: 'Demo Patient',
    email: 'demo@apnadoc.com',
    phone: '+1-555-0123',
    password: '123456',
    role: 'patient',
    createdAt: '2024-01-01 00:00:00',
  },
  {
    id: 2,
    name: 'Administrator',
    email: 'admin@apnadoc.com',
    phone: '',
    passwordSource: 'admin',
    role: 'admin',
    createdAt: '2024-01-01 00:00:00',
  },
];

const APPOINTMENTS = [
  {
    id: 4,
    patientId: 1,
    patientName: 'Demo Patient',
    patientEmail: 'demo@apnadoc.com',
    patientPhone: '+1-555-0123',
    department: 'Cardiology',
    doctor: 'Dr. Sarah Smith',
    date: '2024-01-15',
    time: '10:00',
    reason: 'Regular checkup',
    status: 'confirmed',
    createdAt: '2024-01-05 09:00:00',
  },
  {
    id: 5,
    patientId: 1,
    patientName: 'Demo Patient',
    patientEmail: 'demo@apnadoc.com',
    patientPhone: '+1-555-0123',
    department: 'General Medicine',
    doctor: 'Dr. Ana Garcia',
    date: '2024-01-20',
    time: '14:00',
    reason: 'Follow-up consultation',
    status: 'pending',
    createdAt: '2024-01-06 10:15:00',
  },
  {
    id: 1,
    patientId: null,
    patientName: 'John Doe',
    patientEmail: 'john@example.com',
    patientPhone: '+1-555-0123',
    department: 'Cardiology',
    doctor: 'Dr. Sarah Smith',
    date: '2024-01-15',
    time: '10:00',
    reason: 'Regular checkup for heart condition',
    status: 'pending',
    createdAt: '2024-01-10 09:00:00',
  },
  {
    id: 2,
    patientId: null,
    patientName: 'Jane Smith',
    patientEmail: 'jane@example.com',
    patientPhone: '+1-555-0124',
    department: 'General Medicine',
    doctor: 'Dr. Ana Garcia',
    date: '2024-01-16',
    time: '14:00',
    reason: 'Follow-up consultation for diabetes',
    status: 'confirmed',
    createdAt: '2024-01-11 10:30:00',
  },
  {
    id: 3,
    patientId: null,
    patientName: 'Mike Johnson',
    patientEmail: 'mike@example.com',
    patientPhone: '+1-555-0125',
    department: 'Orthopedics',
    doctor: 'Dr. Robert Brown',
    date: '2024-01-17',
    time: '09:00',
    reason: 'Knee pain after sports injury',
    status: 'pending',
    createdAt: '2024-01-12 14:15:00',
  },
];

const BED_BOOKINGS = [
  {
    id: 1,
    patientName: 'Alice Johnson',
    patientEmail: 'alice@example.com',
    patientPhone: '+1-555-0126',
    bedType: 'private',
    ward: 'Private Wing',
    bedNumber: 'P-101',
    admissionDate: '2024-01-15',
    dischargeDate: '2024-01-18',
    reason: 'Post-surgery recovery',
    emergencyContact: '+1-555-0127',
    medicalHistory: '',
    status: 'confirmed',
    createdAt: '2024-01-10 09:00:00',
  },
  {
    id: 2,
    patientName: 'Bob Wilson',
    patientEmail: 'bob@example.com',
    patientPhone: '+1-555-0128',
    bedType: 'general',
    ward: 'General Ward A',
    bedNumber: null,
    admissionDate: '2024-01-16',
    dischargeDate: null,
    reason: 'Observation for chest pain',
    emergencyContact: '+1-555-0129',
    medicalHistory: '',
    status: 'pending',
    createdAt: '2024-01-11 14:30:00',
  },
  {
    id: 3,
    patientName: 'Carol Davis',
    patientEmail: 'carol@example.com',
    patientPhone: '+1-555-0130',
    bedType: 'icu',
    ward: 'ICU',
    bedNumber: 'ICU-05',
    admissionDate: '2024-01-14',
    dischargeDate: null,
    reason: 'Critical care monitoring',
    emergencyContact: '+1-555-0131',
    medicalHistory: '',
    status: 'occupied',
    createdAt: '2024-01-09 11:15:00',
  },
];

const PATIENTS = [
  {
    id: 1,
    name: 'राज कुमार शर्मा',
    email: 'raj.sharma@gmail.com',
    phone: '+91-9876543210',
    age: 45,
    gender: 'male',
    bloodGroup: 'B+',
    address: 'सेक्टर 15, गुरुग्राम, हरियाणा',
    emergencyContact: '+91-9876543211',
    medicalHistory: ['Diabetes', 'Hypertension'],
    lastVisit: '2024-01-10',
    status: 'active',
    registrationDate: '2023-06-15',
  },
  {
    id: 2,
    name: 'प्रिया देवी',
    email: 'priya.devi@gmail.com',
    phone: '+91-8765432109',
    age: 32,
    gender: 'female',
    bloodGroup: 'A+',
    address: 'कनॉट प्लेस, नई दिल्ली',
    emergencyContact: '+91-8765432108',
    medicalHistory: ['Asthma'],
    lastVisit: '2024-01-12',
    status: 'active',
    registrationDate: '2023-08-20',
  },
  {
    id: 3,
    name: 'अमित पटेल',
    email: 'amit.patel@gmail.com',
    phone: '+91-7654321098',
    age: 28,
    gender: 'male',
    bloodGroup: 'O+',
    address: 'अहमदाबाद, गुजरात',
    emergencyContact: '+91-7654321097',
    medicalHistory: ['Allergies'],
    lastVisit: '2024-01-08',
    status: 'active',
    registrationDate: '2023-09-10',
  },
  {
    id: 4,
    name: 'सुनीता रानी',
    email: 'sunita.rani@gmail.com',
    phone: '+91-6543210987',
    age: 38,
    gender: 'female',
    bloodGroup: 'AB+',
    address: 'पुणे, महाराष्ट्र',
    emergencyContact: '+91-6543210986',
    medicalHistory: ['Thyroid', 'Migraine'],
    lastVisit: '2024-01-05',
    status: 'inactive',
    registrationDate: '2023-05-25',
  },
];

export async function seedDatabase({ quiet = false } = {}) {
  const adminPasscode = process.env.ADMIN_PASSCODE || '123456';
  const demoPasswordHash = await bcrypt.hash('123456', SALT_ROUNDS);
  const adminPasswordHash = await bcrypt.hash(adminPasscode, SALT_ROUNDS);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    for (const user of USERS) {
      const passwordHash =
        user.passwordSource === 'admin' ? adminPasswordHash : demoPasswordHash;
      await connection.query(
        `INSERT INTO users (id, name, email, phone, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = VALUES(email),
           phone = VALUES(phone),
           password_hash = VALUES(password_hash),
           role = VALUES(role)`,
        [
          user.id,
          user.name,
          user.email,
          user.phone,
          passwordHash,
          user.role,
          user.createdAt,
        ]
      );
    }

    for (const appointment of APPOINTMENTS) {
      await connection.query(
        `INSERT INTO appointments
           (id, patient_id, patient_name, patient_email, patient_phone, department,
            doctor, date, time, reason, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           patient_id = VALUES(patient_id),
           patient_name = VALUES(patient_name),
           patient_email = VALUES(patient_email),
           patient_phone = VALUES(patient_phone),
           department = VALUES(department),
           doctor = VALUES(doctor),
           date = VALUES(date),
           time = VALUES(time),
           reason = VALUES(reason),
           status = VALUES(status),
           created_at = VALUES(created_at)`,
        [
          appointment.id,
          appointment.patientId,
          appointment.patientName,
          appointment.patientEmail,
          appointment.patientPhone,
          appointment.department,
          appointment.doctor,
          appointment.date,
          appointment.time,
          appointment.reason,
          appointment.status,
          appointment.createdAt,
        ]
      );
    }

    for (const booking of BED_BOOKINGS) {
      await connection.query(
        `INSERT INTO bed_bookings
           (id, patient_id, patient_name, patient_email, patient_phone, bed_type,
            ward, bed_number, admission_date, discharge_date, reason, emergency_contact,
            medical_history, status, created_at)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           patient_id = NULL,
           patient_name = VALUES(patient_name),
           patient_email = VALUES(patient_email),
           patient_phone = VALUES(patient_phone),
           bed_type = VALUES(bed_type),
           ward = VALUES(ward),
           bed_number = VALUES(bed_number),
           admission_date = VALUES(admission_date),
           discharge_date = VALUES(discharge_date),
           reason = VALUES(reason),
           emergency_contact = VALUES(emergency_contact),
           medical_history = VALUES(medical_history),
           status = VALUES(status),
           created_at = VALUES(created_at)`,
        [
          booking.id,
          booking.patientName,
          booking.patientEmail,
          booking.patientPhone,
          booking.bedType,
          booking.ward,
          booking.bedNumber,
          booking.admissionDate,
          booking.dischargeDate,
          booking.reason,
          booking.emergencyContact,
          booking.medicalHistory,
          booking.status,
          booking.createdAt,
        ]
      );
    }

    for (const patient of PATIENTS) {
      await connection.query(
        `INSERT INTO patients
           (id, name, email, phone, age, gender, blood_group, address,
            emergency_contact, medical_history, last_visit, status, registration_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = VALUES(email),
           phone = VALUES(phone),
           age = VALUES(age),
           gender = VALUES(gender),
           blood_group = VALUES(blood_group),
           address = VALUES(address),
           emergency_contact = VALUES(emergency_contact),
           medical_history = VALUES(medical_history),
           last_visit = VALUES(last_visit),
           status = VALUES(status),
           registration_date = VALUES(registration_date)`,
        [
          patient.id,
          patient.name,
          patient.email,
          patient.phone,
          patient.age,
          patient.gender,
          patient.bloodGroup,
          patient.address,
          patient.emergencyContact,
          JSON.stringify(patient.medicalHistory),
          patient.lastVisit,
          patient.status,
          patient.registrationDate,
        ]
      );
    }

    await connection.commit();

    if (!quiet) {
      console.log('Seed data is ready.');
      console.log('Demo patient: demo@apnadoc.com / 123456');
      console.log('Admin passcode: configured by ADMIN_PASSCODE');
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  seedDatabase()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch(async (error) => {
      console.error('Database seed failed:', error.message);
      await pool.end();
      process.exit(1);
    });
}
