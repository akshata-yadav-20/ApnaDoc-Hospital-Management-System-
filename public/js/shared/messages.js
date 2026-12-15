export const MESSAGES = {
  required: 'Required',
  invalidEmail: 'Invalid email address',
  passwordMin: 'Password must be at least 6 characters',
  nameMin: 'Name must be at least 2 characters',
  phoneMin: 'Phone number must be at least 10 digits',
  passwordsMismatch: "Passwords don't match",
  passcodeRequired: 'Passcode is required',
  departmentRequired: 'Please select a department',
  doctorRequired: 'Please select a doctor',
  dateRequired: 'Please select a date',
  timeRequired: 'Please select a time',
  appointmentReasonMin: 'Please provide a detailed reason (minimum 10 characters)',
  bedTypeRequired: 'Please select a bed type',
  wardRequired: 'Please select a ward',
  admissionDateRequired: 'Please select admission date',
  dischargeBeforeAdmission: 'Discharge date cannot be before the admission date',
  bedReasonMin: 'Please provide a detailed reason (minimum 10 characters)',
  emergencyContactRequired: 'Please provide emergency contact number',
  medicalHistoryMin: 'Please provide brief medical history',
  subjectRequired: 'Please select a subject',
  messageMin: 'Message must be at least 10 characters',
};

export const MESSAGES_HI = {
  required: 'आवश्यक',
  invalidEmail: 'अमान्य ईमेल पता',
  passwordMin: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए',
  nameMin: 'नाम कम से कम 2 अक्षरों का होना चाहिए',
  phoneMin: 'फोन नंबर कम से कम 10 अंकों का होना चाहिए',
  passwordsMismatch: 'पासवर्ड मेल नहीं खाते',
  passcodeRequired: 'पासकोड आवश्यक है',
  departmentRequired: 'कृपया विभाग चुनें',
  doctorRequired: 'कृपया डॉक्टर चुनें',
  dateRequired: 'कृपया तारीख चुनें',
  timeRequired: 'कृपया समय चुनें',
  appointmentReasonMin: 'कृपया विस्तृत कारण बताएं (कम से कम 10 अक्षर)',
  bedTypeRequired: 'कृपया बेड प्रकार चुनें',
  wardRequired: 'कृपया वार्ड चुनें',
  admissionDateRequired: 'कृपया भर्ती तिथि चुनें',
  dischargeBeforeAdmission: 'छुट्टी की तिथि भर्ती तिथि से पहले नहीं हो सकती',
  bedReasonMin: 'कृपया विस्तृत कारण बताएं (कम से कम 10 अक्षर)',
  emergencyContactRequired: 'कृपया आपातकालीन संपर्क नंबर दें',
  medicalHistoryMin: 'कृपया संक्षिप्त चिकित्सा इतिहास दें',
  subjectRequired: 'कृपया विषय चुनें',
  messageMin: 'संदेश कम से कम 10 अक्षरों का होना चाहिए',
};

const API_MESSAGES_HI = {
  'Invalid credentials. Please check the email and password.':
    'अमान्य क्रेडेंशियल। कृपया ईमेल और पासवर्ड जांचें।',
  'An account with this email already exists.': 'इस ईमेल से खाता पहले से मौजूद है।',
  'Invalid admin passcode': 'अमान्य एडमिन पासकोड',
  'Too many requests. Please try again later.': 'बहुत अधिक अनुरोध। कृपया बाद में पुनः प्रयास करें।',
  'Unauthorized': 'अनधिकृत',
  'Forbidden': 'अनुमति नहीं है',
  'Not found': 'नहीं मिला',
  'Invalid request body': 'अमान्य अनुरोध',
  'Internal server error': 'आंतरिक सर्वर त्रुटि',
  'Invalid status': 'अमान्य स्थिति',
  'Message is required': 'संदेश आवश्यक है',
  'Invalid appointment details': 'अमान्य अपॉइंटमेंट विवरण',
  'Invalid bed booking details': 'अमान्य बेड बुकिंग विवरण',
  'Invalid login details': 'अमान्य लॉगिन विवरण',
  'Invalid registration details': 'अमान्य पंजीकरण विवरण',
  'Please select a department': MESSAGES_HI.departmentRequired,
  'Please select a doctor': MESSAGES_HI.doctorRequired,
  'Please select a time': MESSAGES_HI.timeRequired,
  'Please select a date': MESSAGES_HI.dateRequired,
  'Please select a bed type': MESSAGES_HI.bedTypeRequired,
  'Please select a ward': MESSAGES_HI.wardRequired,
  'Please select admission date': MESSAGES_HI.admissionDateRequired,
  'Discharge date cannot be before the admission date': MESSAGES_HI.dischargeBeforeAdmission,
  'Appointment not found': 'अपॉइंटमेंट नहीं मिली',
  'Bed booking not found': 'बेड बुकिंग नहीं मिली',
  'Unable to connect. Please try again.': 'कनेक्ट नहीं हो सका। कृपया पुनः प्रयास करें।',
  'Something went wrong. Please try again.': 'कुछ गलत हो गया। कृपया पुनः प्रयास करें।',
};

const API_FIELD_MESSAGES_HI = {
  ...Object.fromEntries(
    Object.entries(MESSAGES).map(([key, value]) => [value, MESSAGES_HI[key]])
  ),
  ...API_MESSAGES_HI,
};

export function getMessages(language = 'en') {
  return language === 'hi' ? MESSAGES_HI : MESSAGES;
}

export function localizeApiMessage(message, language = 'en') {
  if (!message || language !== 'hi') return message;
  return API_FIELD_MESSAGES_HI[message] || message;
}
