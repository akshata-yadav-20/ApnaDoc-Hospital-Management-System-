import { getLanguage, initI18n, t } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, $$, createEl, clear, onReady } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { formatTime } from '../shared/format.js';

const INITIAL_MESSAGES = {
  en: `👋 Hello! I'm Dr. ApnaDoc, your AI Health Assistant.

I can help you with:
• Home remedies for common symptoms
• Traditional Indian remedies
• Ayurvedic suggestions
• When to see a doctor

⚠️ **Important:** I'm not a substitute for professional medical advice.

How can I help you today?`,
  hi: `🙏 नमस्ते! मैं डॉ. अपनाडॉक हूं, आपका एआई स्वास्थ्य सहायक।

मैं इन विषयों में आपकी मदद कर सकता हूं:
• सामान्य लक्षणों के घरेलू उपचार
• पारंपरिक भारतीय उपचार
• आयुर्वेदिक सुझाव
• डॉक्टर से कब मिलना चाहिए

⚠️ **महत्वपूर्ण:** मैं पेशेवर चिकित्सा सलाह का विकल्प नहीं हूं।

आज मैं आपकी कैसे मदद कर सकता हूं?`,
};

const EMPTY_RESPONSES = {
  en: "I'd be happy to help you. Please tell me more about your symptoms.",
  hi: 'मुझे आपकी मदद करने में खुशी होगी। कृपया अपने लक्षणों के बारे में विस्तार से बताएं।',
};

const ERROR_RESPONSES = {
  en: `I'm sorry, I'm currently unavailable.

🌿 **Immediate help:**
• Use Emergency Services for urgent medical needs
• Consult a doctor immediately for serious symptoms

Your health is our priority! 🏥`,
  hi: `मुझे खेद है, मैं अभी उपलब्ध नहीं हूं।

🌿 **तत्काल सहायता:**
• आपातकालीन जरूरतों के लिए आपातकालीन सेवाएं देखें
• गंभीर लक्षणों के लिए तुरंत डॉक्टर से मिलें

आपका स्वास्थ्य हमारी प्राथमिकता है! 🏥`,
};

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
  let conversationGeneration = 0;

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
    const text = createEl('p', { className: 'ai-bubble__text', text: message });
    if (sender === 'user') {
      text.setAttribute('data-no-i18n', '');
    }
    bubble.append(
      text,
      createEl('p', { className: 'ai-bubble__time', text: formatTime(new Date()) })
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
        text: t('Dr. ApnaDoc is thinking...'),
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

  const resetConversation = () => {
    conversationGeneration += 1;
    clear(messagesRoot);
    removeTyping();
    setLoading(false);
    appendMessage(INITIAL_MESSAGES[getLanguage()], 'assistant');
    scrollToBottom();
  };

  const sendMessage = async (messageText) => {
    const value = String(messageText ?? input.value);
    if (!value.trim() || loading) return;

    const language = getLanguage();
    const requestGeneration = conversationGeneration;

    appendMessage(value, 'user');
    input.value = '';
    setLoading(true);
    showTyping();

    try {
      const data = await apiFetch('/api/chat', {
        method: 'POST',
        body: { message: value, language },
      });
      if (requestGeneration !== conversationGeneration) return;
      removeTyping();
      appendMessage(data?.response || EMPTY_RESPONSES[language], 'assistant');
    } catch {
      if (requestGeneration !== conversationGeneration) return;
      removeTyping();
      appendMessage(ERROR_RESPONSES[language], 'assistant');
    } finally {
      if (requestGeneration === conversationGeneration) {
        setLoading(false);
        scrollToBottom();
      }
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
      const question =
        getLanguage() === 'hi'
          ? button.getAttribute('data-question-hi')
          : button.getAttribute('data-question-en');
      sendMessage(question || button.getAttribute('data-quick-question'));
    });
  });

  window.addEventListener('apnadoc:languagechange', resetConversation);

  appendMessage(INITIAL_MESSAGES[getLanguage()], 'assistant');
  setLoading(false);
  scrollToBottom();
});
