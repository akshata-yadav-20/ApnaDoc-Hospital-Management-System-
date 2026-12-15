export function serializeUser(row) {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    createdAt: row.created_at,
  };
}

export function serializeAppointment(row) {
  return {
    id: String(row.id),
    patientId: row.patient_id === null || row.patient_id === undefined ? null : String(row.patient_id),
    patientName: row.patient_name,
    patientEmail: row.patient_email,
    patientPhone: row.patient_phone,
    department: row.department,
    doctor: row.doctor,
    date: row.date,
    time: row.time,
    reason: row.reason,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeBedBooking(row) {
  return {
    id: String(row.id),
    patientId: row.patient_id === null || row.patient_id === undefined ? null : String(row.patient_id),
    patientName: row.patient_name,
    patientEmail: row.patient_email,
    patientPhone: row.patient_phone,
    bedType: row.bed_type,
    ward: row.ward,
    bedNumber: row.bed_number || undefined,
    admissionDate: row.admission_date,
    dischargeDate: row.discharge_date || undefined,
    reason: row.reason,
    status: row.status,
    emergencyContact: row.emergency_contact,
    medicalHistory: row.medical_history || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializePatient(row) {
  let history = row.medical_history;
  if (typeof history === 'string') {
    try {
      history = JSON.parse(history);
    } catch {
      history = [];
    }
  }
  if (!Array.isArray(history)) history = [];

  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    age: row.age,
    gender: row.gender,
    bloodGroup: row.blood_group,
    address: row.address,
    emergencyContact: row.emergency_contact,
    medicalHistory: history,
    lastVisit: row.last_visit,
    status: row.status,
    registrationDate: row.registration_date,
  };
}

export const APPOINTMENT_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  cancelled: [],
  completed: [],
};

export const BED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['occupied', 'cancelled'],
  occupied: ['discharged'],
  discharged: [],
  cancelled: [],
};

export function canTransition(transitions, currentStatus, nextStatus) {
  return Boolean(transitions[currentStatus]?.includes(nextStatus));
}

export function generatePatientBedNumber() {
  return `B-${Math.floor(Math.random() * 100 + 1)}`;
}

export function generateAssignedBedNumber(bedType) {
  const prefix = bedType === 'icu' ? 'ICU' : bedType === 'private' ? 'P' : 'G';
  const suffix = Math.floor(Math.random() * 100 + 1)
    .toString()
    .padStart(2, '0');
  return `${prefix}-${suffix}`;
}
