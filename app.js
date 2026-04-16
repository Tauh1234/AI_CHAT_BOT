// App.js - Handles UI logic and user interactions

let conversationHistory = [];
let currentCategory = null;
let isProcessing = false;

const researchCategories = {
    environment: {
        name: 'Environment', icon: '🌍',
        quickPrompts: ['Latest climate change research', 'Renewable energy developments', 'Ocean conservation efforts', 'Biodiversity loss solutions']
    },
    space: {
        name: 'Space', icon: '🚀',
        quickPrompts: ['Recent space discoveries', 'Mars exploration updates', 'Exoplanet research', 'Space technology advances']
    },
    animals: {
        name: 'Animals', icon: '🦋',
        quickPrompts: ['Animal behavior studies', 'Endangered species conservation', 'Marine life discoveries', 'Wildlife adaptation research']
    },
    technology: {
        name: 'Technology', icon: '⚡',
        quickPrompts: ['AI development trends', 'Quantum computing advances', 'Biotechnology breakthroughs', 'Renewable tech innovations']
    },
    history: {
        name: 'History', icon: '📜',
        quickPrompts: ['Ancient civilization discoveries', 'Historical archaeological finds', 'Cultural heritage research', 'Historical analysis and insights']
    },
    science: {
        name: 'Science', icon: '🔬',
        quickPrompts: ['Medical research breakthroughs', 'Physics discoveries', 'Chemistry innovations', 'Scientific methodology insights']
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.addEventListener('input', () => autoResizeInput(messageInput));
        messageInput.addEventListener('keydown', handleInputKeydown);
    }
    document.getElementById('sendButton')?.addEventListener('click', sendMessage);
    showCategories();
});

function selectCategory(categoryKey) {
    const category = researchCategories[categoryKey];
    if (!category) return;

    currentCategory = categoryKey;
    document.getElementById('categoriesPanel').style.display = 'none';
    document.getElementById('chatContainer').classList.add('active');
    document.querySelector('.category-badge').innerHTML = `${category.icon} ${category.name} Research`;

    const qpc = document.getElementById('quickPrompts');
    if (qpc) qpc.innerHTML = category.quickPrompts
        .map(p => `<button class="quick-prompt" onclick="useQuickPrompt('${p}')">${p}</button>`)
        .join('');

    conversationHistory = [];
    document.getElementById('messagesArea').innerHTML = `
        <div class="welcome-message">
            <h2>Exploring ${category.name}</h2>
            <p>Ready to research ${category.name.toLowerCase()} topics. What would you like to discover?</p>
        </div>`;

    document.getElementById('messageInput')?.focus();
}

function showCategories() {
    currentCategory = null;
    document.getElementById('categoriesPanel').style.display = 'block';
    document.getElementById('chatContainer').classList.remove('active');
    const qpc = document.getElementById('quickPrompts');
    if (qpc) qpc.innerHTML = '';
}

function useQuickPrompt(prompt) {
    const input = document.getElementById('messageInput');
    if (input) { input.value = prompt; sendMessage(); }
}

async function sendMessage() {
    if (isProcessing) return;

    const messageInput = document.getElementById('messageInput');
    const userMessage = messageInput.value.trim();
    if (!userMessage) return;

    messageInput.value = '';
    autoResizeInput(messageInput);
    setProcessingState(true);
    addMessageToChat('user', userMessage);

    if (currentCategory && window.validateTopicRelevance) {
        const validation = window.validateTopicRelevance(userMessage, currentCategory);
        if (!validation.isValid) {
            addMessageToChat('ai', validation.suggestion, true);
            setProcessingState(false);
            messageInput.focus();
            return;
        }
    }

    try {
        showTypingIndicator();
        const response = await window.callClaudeAPI(userMessage, currentCategory);
        hideTypingIndicator();
        addMessageToChat('ai', response);
        conversationHistory.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    } catch (error) {
        hideTypingIndicator();
        addMessageToChat('ai', window.handleAPIError ? window.handleAPIError(error) : 'I encountered an error. Please try again.');
    } finally {
        setProcessingState(false);
        messageInput.focus();
    }
}

function addMessageToChat(sender, message, isWarning = false) {
    const messagesArea = document.getElementById('messagesArea');
    if (!messagesArea) return;

    messagesArea.querySelector('.welcome-message')?.remove();

    const el = document.createElement('div');
    el.className = `message message-${sender}${isWarning && sender === 'ai' ? ' message-warning' : ''}`;
    el.innerHTML = `<div class="message-content">${isWarning && sender === 'ai' ? '<span class="warning-icon">⚠️</span>' : ''}${formatMessage(message)}</div>`;
    messagesArea.appendChild(el);
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

function formatMessage(msg) {
    return msg
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        .replace(/^\s*/, '<p>')
        .replace(/\s*$/, '</p>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');
}

function showTypingIndicator() {
    const messagesArea = document.getElementById('messagesArea');
    if (!messagesArea) return;
    const el = document.createElement('div');
    el.className = 'message message-ai';
    el.id = 'typingIndicator';
    el.innerHTML = `<div class="message-content typing-indicator"><span>Researching</span><div class="typing-dots"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
    messagesArea.appendChild(el);
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

function hideTypingIndicator() {
    document.getElementById('typingIndicator')?.remove();
}

function setProcessingState(processing) {
    isProcessing = processing;
    const btn = document.getElementById('sendButton');
    if (btn) { btn.disabled = processing; btn.classList.toggle('loading', processing); }
}

function handleInputKeydown(event) {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); }
}

function autoResizeInput(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
}

function clearSession() {
    conversationHistory = [];
    document.getElementById('messagesArea').innerHTML = `
        <div class="welcome-message">
            <h2>Ready to Explore</h2>
            <p>Choose a research category above or ask me anything directly.</p>
        </div>`;
    showCategories();
    const input = document.getElementById('messageInput');
    if (input) { input.value = ''; autoResizeInput(input); }
}

Object.assign(window, { selectCategory, showCategories, useQuickPrompt, sendMessage, handleInputKeydown, autoResizeInput, clearSession });