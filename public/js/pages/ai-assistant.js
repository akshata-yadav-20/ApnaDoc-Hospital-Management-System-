import { initI18n } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, $$, createEl, onReady } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { formatTimeHi } from '../shared/format.js';

const INITIAL_MESSAGE = `🙏 नमस्ते! मैं डॉ. अपनाडॉक हूं, आपका AI स्वास्थ्य सहायक।

Hello! I'm Dr. ApnaDoc, your AI Health Assistant.

मैं आपको निम्नलिखित में मदद कर सकता हूं / I can help you with:
• सामान्य लक्षणों के लिए घरेलू उपचार / Home remedies for common symptoms
• पारंपरिक भारतीय उपाय / Traditional Indian remedies
• आयुर्वेदिक सुझाव / Ayurvedic suggestions
• कब डॉक्टर से मिलना चाहिए / When to see a doctor

⚠️ **महत्वपूर्ण:** मैं पेशेवर चिकित्सा सलाह का विकल्प नहीं हूं।
**Important:** I'm not a substitute for professional medical advice.

आज मैं आपकी कैसे मदद कर सकता हूं? / How can I help you today?`;

const EMPTY_RESPONSE =
  "मुझे खुशी होगी कि मैं आपकी मदद कर सकूं। कृपया अपने लक्षणों के बारे में बताएं। I'd be happy to help you. Please tell me about your symptoms.";

const ERROR_RESPONSE = `मुझे खेद है, मैं वर्तमान में उपलब्ध नहीं हूं। 
I'm sorry, I'm currently unavailable.

🌿 **तत्काल सहायता / Immediate Help:**
• आपातकाल के लिए Emergency Services का उपयोग करें
• Use Emergency Services for urgent medical needs
• गंभीर लक्षणों के लिए तुरंत डॉक्टर से मिलें
• Consult a doctor immediately for serious symptoms

आपका स्वास्थ्य हमारी प्राथमिकता है! Your health is our priority! 🏥`;

let messageCounter = 0;

onReady(() => {
  hydrateIcons();
  initI18n();

  const scroll = $('[data-chat-scroll]');
  const messagesRoot = $('[data-chat-messages]');
  const input = $('[data-chat-input]');
  const sendButton = $('[data-chat-send]');
  const quickButtons = $$('[data-quick-question]');

  let loading = false;

  const scrollToBottom = () => {
    if (scroll) {
      scroll.scrollTop = scroll.scrollHeight;
    }
  };

  const appendMessage = (message, sender) => {
    messageCounter += 1;
    const row = createEl('div', {
      className: `ai-message ai-message--${sender}`,
      dataset: { messageId: String(messageCounter) },
    });

    const avatar = createEl('div', {
      className: `ai-avatar ai-avatar--${sender}`,
      html: icon(sender === 'user' ? 'User' : 'Bot', { size: 5, className: 'text-white' }),
    });

    const bubble = createEl('div', { className: 'ai-bubble' });
    bubble.append(
      createEl('p', { className: 'ai-bubble__text', text: message }),
      createEl('p', { className: 'ai-bubble__time', text: formatTimeHi(new Date()) })
    );

    if (sender === 'assistant') {
      row.append(avatar, bubble);
    } else {
      row.append(bubble, avatar);
    }

    messagesRoot.append(row);
    scrollToBottom();
    return row;
  };

  const setLoading = (nextLoading) => {
    loading = nextLoading;
    input.disabled = loading;
    sendButton.disabled = loading || !input.value.trim();
    quickButtons.forEach((button) => {
      button.disabled = loading;
    });
  };

  const showTyping = () => {
    const row = createEl('div', {
      className: 'ai-message ai-message--assistant',
      dataset: { typing: 'true' },
    });
    const avatar = createEl('div', {
      className: 'ai-avatar ai-avatar--assistant',
      html: icon('Bot', { size: 5, className: 'text-white' }),
    });
    const bubble = createEl('div', { className: 'ai-bubble' });
    const typing = createEl('div', { className: 'ai-typing' });
    typing.append(
      createEl('span', {
        className: 'ai-typing__icon',
        html: icon('Loader2', { size: 4, className: 'spin' }),
      }),
      createEl('span', {
        className: 'ai-typing__text',
        text: 'डॉ. अपनाडॉक सोच रहे हैं... / Dr. ApnaDoc is thinking...',
      })
    );
    bubble.append(typing);
    row.append(avatar, bubble);
    messagesRoot.append(row);
    scrollToBottom();
    return row;
  };

  const removeTyping = () => {
    messagesRoot.querySelector('[data-typing="true"]')?.remove();
  };

  const sendMessage = async (messageText) => {
    const value = String(messageText ?? input.value);
    if (!value.trim() || loading) return;

    appendMessage(value, 'user');
    input.value = '';
    setLoading(true);
    showTyping();

    try {
      const data = await apiFetch('/api/chat', {
        method: 'POST',
        body: { message: value },
      });
      removeTyping();
      appendMessage(data?.response || EMPTY_RESPONSE, 'assistant');
    } catch {
      removeTyping();
      appendMessage(ERROR_RESPONSE, 'assistant');
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  input.addEventListener('input', () => {
    if (!loading) {
      sendButton.disabled = !input.value.trim();
    }
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  sendButton.addEventListener('click', () => {
    sendMessage();
  });

  quickButtons.forEach((button) => {
    button.addEventListener('click', () => {
      sendMessage(button.getAttribute('data-quick-question'));
    });
  });

  appendMessage(INITIAL_MESSAGE, 'assistant');
  setLoading(false);
  scrollToBottom();
});
