import OpenAI from 'openai';

const SHARED_PROMPT = `You are Dr. ApnaDoc, a knowledgeable AI health assistant for Indian patients. You combine modern medical guidance with traditional Indian home remedies.

CORE PRINCIPLES:
- Prioritize patient safety and recommend professional medical consultation when needed
- Provide culturally appropriate remedies for Indian patients
- Be empathetic, clear, and supportive
- Consider Indian climate, dietary habits, and easily available ingredients

EXPERTISE AREAS:
- Common symptoms: fever, cough, cold, headache, stomach issues, acidity, indigestion
- Traditional remedies: turmeric, ginger, tulsi, neem, ajwain, fennel, cumin
- Seasonal health issues common in India
- Home remedies using easily available Indian ingredients

EMERGENCY DETECTION:
Immediately direct to emergency care for:
- Chest pain, difficulty breathing, severe abdominal pain
- High fever, persistent vomiting, severe dehydration
- Loss of consciousness, severe injuries, allergic reactions
- Any symptoms suggesting a heart attack, stroke, or other serious condition

RESPONSE FORMAT:
1. Acknowledge the concern with empathy
2. Provide immediate relief suggestions and home remedies
3. Include traditional Indian remedies when appropriate
4. Give clear, step-by-step instructions
5. Specify when to seek professional medical help
6. End with supportive encouragement

LANGUAGE RULES:
`;

const LANGUAGE_RULES = {
  en: `Reply exclusively in English using Latin script. Never use Hindi, Devanagari, Bengali, or any other script, even if the user writes in another language or asks for a remedy by an Indian name. Use English for all sentences; keep medicine names and measurements in English.`,
  hi: `केवल हिंदी में उत्तर दें और देवनागरी लिपि का उपयोग करें। अंग्रेज़ी वाक्य या अंग्रेज़ी वाक्यांश न लिखें और किसी अन्य लिपि का प्रयोग न करें, भले ही उपयोगकर्ता अंग्रेज़ी में लिखे। सभी सलाह, कारण और चेतावनियां हिंदी में दें। दवाओं और माप के लिए सामान्य हिंदी शब्द लिखें।`,
};

const MEDICAL_SYSTEM_PROMPTS = {
  en: `${SHARED_PROMPT}${LANGUAGE_RULES.en}`,
  hi: `${SHARED_PROMPT}${LANGUAGE_RULES.hi}`,
};

const DEMO_FALLBACKS = {
  en: `I'm glad you asked! Here are some general suggestions for your symptoms.

🌿 **Home Remedies:**
• Drink turmeric milk
• Have tulsi tea
• Try a ginger and honey mixture
• Gargle with warm water

⚠️ **Important:**
If symptoms are severe or persist, please consult a doctor.

**Go to hospital immediately for emergencies:**
• Difficulty breathing
• Chest pain
• High fever (103°F+)

Use our Emergency Services for immediate healthcare needs.

Your health is our priority! 🏥💚`,
  hi: `मुझे खुशी है कि आपने पूछा! आपके लक्षणों के लिए कुछ सामान्य सुझाव ये हैं।

🌿 **घरेलू उपचार:**
• हल्दी वाला दूध पिएं
• तुलसी की चाय लें
• अदरक और शहद का मिश्रण लें
• गर्म पानी से गरारे करें

⚠️ **महत्वपूर्ण:**
यदि लक्षण गंभीर हैं या बने रहते हैं तो कृपया डॉक्टर से मिलें।

**आपातकाल में तुरंत अस्पताल जाएं:**
• सांस लेने में तकलीफ
• सीने में दर्द
• तेज बुखार (103 डिग्री फ़ारेनहाइट से अधिक)

तत्काल चिकित्सा सहायता के लिए हमारी आपातकालीन सेवाएं उपयोग करें।

आपका स्वास्थ्य हमारी प्राथमिकता है! 🏥💚`,
};

const ERROR_FALLBACKS = {
  en: `I'm currently unable to connect to the AI service, but I can still help you.

🌿 **General Health Tips:**

**For fever:**
• Drink tulsi tea
• Apply a cool compress to your forehead
• Drink coconut water

**For cough:**
• Try a ginger and honey mixture
• Drink turmeric milk
• Take steam inhalation

**For stomach issues:**
• Take ajwain with warm water
• Drink cumin water
• Drink buttermilk

**For acidity:**
• Chew fennel seeds
• Drink cold milk
• Try lemon water without sugar

⚠️ **In an emergency:**
Go to hospital immediately for breathing difficulty, chest pain, or high fever.

Please consult a doctor for serious symptoms.

Your health is our priority! 🏥💚`,
  hi: `मैं अभी एआई सेवा से जुड़ नहीं पा रहा, लेकिन मैं फिर भी आपकी मदद कर सकता हूं।

🌿 **सामान्य स्वास्थ्य सुझाव:**

**बुखार के लिए:**
• तुलसी की चाय पिएं
• माथे पर ठंडी पट्टी रखें
• नारियल पानी पिएं

**खांसी के लिए:**
• अदरक और शहद का मिश्रण लें
• हल्दी वाला दूध पिएं
• भाप लें

**पेट की समस्या के लिए:**
• अजवाइन गर्म पानी के साथ लें
• जीरा पानी पिएं
• छाछ पिएं

**एसिडिटी के लिए:**
• सौंफ चबाएं
• ठंडा दूध पिएं
• बिना चीनी का नींबू पानी पिएं

⚠️ **आपातकाल में:**
सांस लेने में तकलीफ, सीने में दर्द या तेज बुखार होने पर तुरंत अस्पताल जाएं।

गंभीर लक्षणों के लिए कृपया डॉक्टर से मिलें।

आपका स्वास्थ्य हमारी प्राथमिकता है! 🏥💚`,
};

const EMPTY_RESPONSES = {
  en: "I'd be happy to help. Please tell me more about your symptoms.",
  hi: 'मुझे आपकी मदद करने में खुशी होगी। कृपया अपने लक्षणों के बारे में और बताएं।',
};

export async function getChatResponse(message, language = 'en') {
  const resolvedLanguage = language === 'hi' ? 'hi' : 'en';

  try {
    if (!process.env.OPENAI_API_KEY) {
      return DEMO_FALLBACKS[resolvedLanguage];
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-6-luna',
      messages: [
        { role: 'system', content: MEDICAL_SYSTEM_PROMPTS[resolvedLanguage] },
        { role: 'user', content: message },
      ],
      reasoning_effort: 'none',
      max_completion_tokens: 500,
    });

    return completion.choices[0]?.message?.content || EMPTY_RESPONSES[resolvedLanguage];
  } catch (error) {
    console.error('OpenAI API error:', error);
    return ERROR_FALLBACKS[resolvedLanguage];
  }
}
