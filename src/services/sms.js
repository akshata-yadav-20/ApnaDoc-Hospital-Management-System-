import twilio from 'twilio';

function twilioConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );
}

let client = null;
function getClient() {
  if (!client) {
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return client;
}

export function normalizePhoneNumber(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  if (raw.startsWith('00')) {
    return `+${digits.slice(2)}`;
  }
  if (raw.startsWith('+')) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  return `+${digits}`;
}

export async function sendSMS(to, message) {
  const normalized = normalizePhoneNumber(to);

  if (!normalized || normalized.replace(/\D/g, '').length < 7) {
    console.error('SMS not sent: invalid phone number:', to);
    return { success: false, error: 'Invalid phone number' };
  }

  if (!twilioConfigured()) {
    console.log('📱 Demo SMS would be sent to:', normalized);
    console.log('📝 Message:', message);
    return { success: true, demo: true };
  }

  try {
    const result = await getClient().messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: normalized,
    });
    return { success: true, sid: result.sid };
  } catch (error) {
    console.error('Twilio SMS error:', error);
    return { success: false, error: 'SMS delivery failed' };
  }
}

export async function sendAppointmentConfirmation(to, appointmentDetails) {
  const message = `🏥 ApnaDoc अपॉइंटमेंट कन्फर्मेशन / Appointment Confirmation

✅ आपकी अपॉइंटमेंट कन्फर्म हो गई है!
Your appointment has been confirmed!

📅 दिनांक / Date: ${appointmentDetails.date}
⏰ समय / Time: ${appointmentDetails.time}
👨‍⚕️ डॉक्टर / Doctor: ${appointmentDetails.doctor}
🏥 विभाग / Department: ${appointmentDetails.department}

📍 कृपया 15 मिनट पहले पहुंचें
Please arrive 15 minutes early

🆘 आपातकाल के लिए: Emergency Services
📞 सहायता: Contact Support

धन्यवाद! Thank you!
- ApnaDoc Team`;

  return sendSMS(to, message);
}

export async function sendBedBookingConfirmation(to, bedDetails) {
  const message = `🏥 ApnaDoc बेड बुकिंग कन्फर्मेशन / Bed Booking Confirmation

✅ आपका बेड बुकिंग कन्फर्म हो गया है!
Your bed booking has been confirmed!

🛏️ बेड नंबर / Bed Number: ${bedDetails.bedNumber}
🏥 वार्ड / Ward: ${bedDetails.ward}
📅 दिनांक / Date: ${bedDetails.date}

📋 कृपया निम्नलिखित दस्तावेज लेकर आएं:
Please bring the following documents:
• आधार कार्ड / Aadhar Card
• मेडिकल रिपोर्ट्स / Medical Reports
• बीमा कार्ड / Insurance Card

🆘 आपातकाल के लिए: Emergency Services
📞 सहायता: Contact Support

धन्यवाद! Thank you!
- ApnaDoc Team`;

  return sendSMS(to, message);
}
