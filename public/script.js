document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');
    const welcomeScreen = document.getElementById('welcome-screen');
    const clearChatBtn = document.getElementById('clear-chat-btn');

    // Load active conversation messages from local storage
    let messages = JSON.parse(localStorage.getItem('fitbuddy_messages')) || [];

    // Configure marked options if marked is loaded
    if (window.marked) {
        marked.setOptions({
            gfm: true,
            breaks: true
        });
    }

    // Initialize application state
    initApp();

    function initApp() {
        if (messages.length === 0) {
            welcomeScreen.classList.remove('hidden');
            chatBox.classList.add('hidden');
        } else {
            welcomeScreen.classList.add('hidden');
            chatBox.classList.remove('hidden');
            chatBox.innerHTML = '';
            messages.forEach(msg => {
                appendMessageToUI(msg.role, msg.text);
            });
        }
        scrollToBottom();
    }

    // Clear chat conversation
    clearChatBtn.addEventListener('click', () => {
        if (messages.length === 0) return;
        if (confirm('Are you sure you want to reset this chat conversation?')) {
            messages = [];
            localStorage.removeItem('fitbuddy_messages');
            initApp();
        }
    });

    // Send prompt logic
    async function sendMessage(text) {
        const messageText = text.trim();
        if (!messageText) return;

        // Save and render user message
        messages.push({ role: 'user', text: messageText });
        localStorage.setItem('fitbuddy_messages', JSON.stringify(messages));

        welcomeScreen.classList.add('hidden');
        chatBox.classList.remove('hidden');
        appendMessageToUI('user', messageText);
        scrollToBottom();

        // Show thinking animation shimmer
        const thinkingId = 'thinking-' + Date.now();
        appendLoaderToUI(thinkingId);
        scrollToBottom();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ conversation: messages })
            });

            if (!response.ok) {
                throw new Error(`Server returned code: ${response.status}`);
            }

            const data = await response.json();
            
            const loaderElement = document.getElementById(thinkingId);
            if (loaderElement) {
                loaderElement.remove();
            }

            if (data && data.result) {
                messages.push({ role: 'model', text: data.result });
                localStorage.setItem('fitbuddy_messages', JSON.stringify(messages));
                appendMessageToUI('model', data.result);
            } else {
                appendMessageToUI('model', 'Error: No response content received.');
            }

        } catch (error) {
            console.error('Chat API Error:', error);
            const loaderElement = document.getElementById(thinkingId);
            if (loaderElement) {
                loaderElement.remove();
            }
            appendMessageToUI('model', '⚠️ Failed to connect to server. Check network connection or wait for quota reset.');
        }

        scrollToBottom();
    }

    // Append user/model message element to DOM
    function appendMessageToUI(role, text) {
        const wrapper = document.createElement('div');
        wrapper.className = `message-wrapper ${role}`;

        if (role === 'model') {
            const avatar = document.createElement('div');
            avatar.className = 'message-avatar';
            avatar.innerHTML = '<span class="material-symbols-outlined">auto_awesome</span>';
            wrapper.appendChild(avatar);
        }

        const content = document.createElement('div');
        content.className = 'message-content';

        if (role === 'model') {
            content.innerHTML = window.marked ? marked.parse(text) : text;
        } else {
            content.textContent = text;
        }

        wrapper.appendChild(content);
        chatBox.appendChild(wrapper);
    }

    // Append shimmer placeholder loading waves to UI
    function appendLoaderToUI(id) {
        const wrapper = document.createElement('div');
        wrapper.className = 'message-wrapper model';
        wrapper.id = id;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = '<span class="material-symbols-outlined">auto_awesome</span>';
        wrapper.appendChild(avatar);

        const content = document.createElement('div');
        content.className = 'message-content';
        content.innerHTML = `
            <div class="loading-wrapper">
                <div class="shimmer-bar bar-1"></div>
                <div class="shimmer-bar bar-2"></div>
                <div class="shimmer-bar bar-3"></div>
            </div>
        `;

        wrapper.appendChild(content);
        chatBox.appendChild(wrapper);
    }

    function scrollToBottom() {
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // Chat form submit
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = userInput.value.trim();
        if (!text) return;
        
        userInput.value = '';
        sendMessage(text);
    });

    // Handle suggestion cards
    const suggestionCards = document.querySelectorAll('.suggestion-card');
    suggestionCards.forEach(card => {
        card.addEventListener('click', () => {
            const prompt = card.getAttribute('data-prompt');
            if (prompt) {
                sendMessage(prompt);
            }
        });
    });
});