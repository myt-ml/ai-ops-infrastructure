// ===== Chat Configuration =====
// Connected to your live Flowise chatflows
const DEMO_CONFIG = {
    'knowledge-agent': {
        name: 'Knowledge Agent',
        icon: '🧠',
        // Flowise chatflow: Knowledge Agent
        endpoint: 'https://your-flowise-instance.example.com/api/v1/prediction/YOUR-CHATFLOW-ID',
        welcomeMessage: `Hello! I'm the Knowledge Agent. I can answer questions based on the documents in my knowledge base.

Try asking me something like:
• "What are the main topics covered?"
• "Summarize the key points"
• "Explain [specific concept]"`,
        type: 'flowise'
    },
    'rag': {
        name: 'RAG Assistant',
        icon: '📚',
        // Flowise chatflow: rag
        endpoint: 'https://your-flowise-instance.example.com/api/v1/prediction/YOUR-CHATFLOW-ID',
        welcomeMessage: `I'm a Retrieval-Augmented Generation assistant. I can search through documents and provide accurate answers with sources.

Ask me anything about the indexed documents!`,
        type: 'flowise'
    },
    'fluid': {
        name: 'Fluid Products',
        icon: '🛒',
        // Flowise chatflow: fluid (product catalog with 1000 products)
        endpoint: 'https://your-flowise-instance.example.com/api/v1/prediction/YOUR-CHATFLOW-ID',
        welcomeMessage: `I'm your product catalog assistant! I have access to 1000+ products in the database.

Try asking me:
• "Show me electronics under $100"
• "What's the most popular product?"
• "Find products with good reviews"`,
        type: 'flowise'
    }
};

// ===== State =====
let currentDemo = 'knowledge-agent';
let isLoading = false;

// ===== DOM Elements =====
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const clearChatBtn = document.getElementById('clearChat');
const attachBtn = document.getElementById('attachBtn');
const fileInput = document.getElementById('fileInput');
const chatTitle = document.getElementById('chatTitle');
const demoSelectBtns = document.querySelectorAll('.demo-select-btn');

// ===== Initialize =====
function init() {
    // Check URL params for demo selection
    const urlParams = new URLSearchParams(window.location.search);
    const demoParam = urlParams.get('demo');
    if (demoParam && DEMO_CONFIG[demoParam]) {
        currentDemo = demoParam;
    }
    
    // Update UI for selected demo
    updateDemoUI();
    
    // Event listeners
    messageInput?.addEventListener('input', handleInputChange);
    messageInput?.addEventListener('keydown', handleKeyDown);
    sendBtn?.addEventListener('click', sendMessage);
    clearChatBtn?.addEventListener('click', clearChat);
    attachBtn?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', handleFileUpload);
    
    // Demo selection buttons
    demoSelectBtns.forEach(btn => {
        btn.addEventListener('click', () => selectDemo(btn.dataset.demo));
    });
}

// ===== Demo Selection =====
function selectDemo(demoId) {
    if (!DEMO_CONFIG[demoId]) return;
    
    currentDemo = demoId;
    updateDemoUI();
    clearChat();
    
    // Update URL without reload
    const url = new URL(window.location);
    url.searchParams.set('demo', demoId);
    window.history.pushState({}, '', url);
}

function updateDemoUI() {
    const config = DEMO_CONFIG[currentDemo];
    
    // Update header
    if (chatTitle) chatTitle.textContent = config.name;
    const headerIcon = document.querySelector('.chat-demo-icon');
    if (headerIcon) headerIcon.textContent = config.icon;
    
    // Update sidebar selection
    demoSelectBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.demo === currentDemo);
    });
    
    // Show welcome message
    if (messagesContainer) {
        messagesContainer.innerHTML = '';
        addMessage(config.welcomeMessage, 'ai', config.icon);
    }
}

// ===== Input Handling =====
function handleInputChange() {
    // Auto-resize textarea
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
    
    // Enable/disable send button
    sendBtn.disabled = !messageInput.value.trim() || isLoading;
}

function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled) {
            sendMessage();
        }
    }
}

// ===== Message Functions =====
function addMessage(content, type, icon = null) {
    const message = document.createElement('div');
    message.className = `message ${type}-message`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = type === 'user' ? '👤' : (icon || DEMO_CONFIG[currentDemo].icon);
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    // Parse content (handle newlines and lists)
    const lines = content.split('\n');
    let html = '';
    let inList = false;
    
    lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            html += `<li>${trimmed.substring(1).trim()}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            if (trimmed) {
                html += `<p>${trimmed}</p>`;
            }
        }
    });
    
    if (inList) html += '</ul>';
    contentDiv.innerHTML = html || `<p>${content}</p>`;
    
    message.appendChild(avatar);
    message.appendChild(contentDiv);
    messagesContainer.appendChild(message);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addTypingIndicator() {
    const typing = document.createElement('div');
    typing.className = 'message ai-message';
    typing.id = 'typingIndicator';
    typing.innerHTML = `
        <div class="message-avatar">${DEMO_CONFIG[currentDemo].icon}</div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(typing);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function removeTypingIndicator() {
    document.getElementById('typingIndicator')?.remove();
}

// ===== Send Message =====
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isLoading) return;
    
    // Add user message
    addMessage(message, 'user');
    
    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    sendBtn.disabled = true;
    isLoading = true;
    
    // Show typing indicator
    addTypingIndicator();
    
    try {
        const config = DEMO_CONFIG[currentDemo];
        let response;
        
        if (config.type === 'flowise') {
            response = await sendToFlowise(config.endpoint, message);
        } else {
            response = await sendToN8N(config.endpoint, message);
        }
        
        removeTypingIndicator();
        addMessage(response, 'ai');
        
    } catch (error) {
        console.error('Error:', error);
        removeTypingIndicator();
        addMessage('Sorry, I encountered an error. Please try again.', 'ai');
    }
    
    isLoading = false;
    handleInputChange();
}

// ===== API Calls =====
async function sendToFlowise(endpoint, message) {
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            question: message,
            // Add session ID for conversation memory
            overrideConfig: {
                sessionId: getSessionId()
            }
        })
    });
    
    if (!response.ok) {
        throw new Error('Flowise request failed');
    }
    
    const data = await response.json();
    return data.text || data.answer || 'No response received.';
}

async function sendToN8N(endpoint, message) {
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            message: message,
            sessionId: getSessionId()
        })
    });
    
    if (!response.ok) {
        throw new Error('n8n request failed');
    }
    
    const data = await response.json();
    return data.response || data.message || data.output || 'No response received.';
}

// ===== Session Management =====
function getSessionId() {
    let sessionId = sessionStorage.getItem('chatSessionId');
    if (!sessionId) {
        sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        sessionStorage.setItem('chatSessionId', sessionId);
    }
    return sessionId;
}

// ===== File Upload =====
async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    // Show file message
    addMessage(`📎 Uploaded: ${file.name}`, 'user');
    
    isLoading = true;
    addTypingIndicator();
    
    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('sessionId', getSessionId());
        
        const config = DEMO_CONFIG[currentDemo];
        const response = await fetch(config.endpoint, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) throw new Error('Upload failed');
        
        const data = await response.json();
        removeTypingIndicator();
        addMessage(data.response || data.message || 'File processed successfully!', 'ai');
        
    } catch (error) {
        console.error('Upload error:', error);
        removeTypingIndicator();
        addMessage('Sorry, I couldn\'t process that file. Please try again.', 'ai');
    }
    
    isLoading = false;
    fileInput.value = '';
}

// ===== Clear Chat =====
function clearChat() {
    // Generate new session
    sessionStorage.removeItem('chatSessionId');
    
    // Reset UI
    updateDemoUI();
}

// ===== Start =====
init();
