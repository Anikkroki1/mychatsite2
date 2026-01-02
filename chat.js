// chat.js - Complete chat functionality
document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatMessages = document.getElementById('chatMessages');
    const imageInput = document.getElementById('imageInput');
    const imageUploadBtn = document.getElementById('imageUploadBtn');
    const connectionIdDisplay = document.getElementById('myConnectionId');
    
    // Chat state
    let currentUser = null;
    let currentConnectionId = null;
    let chatPartnerId = null;
    let chatRoomId = null;
    let messagesRef = null;
    
    // Initialize
    function init() {
        // Get user data from localStorage
        currentUser = localStorage.getItem('chat_username') || 'Anonymous';
        currentConnectionId = localStorage.getItem('chat_connection_id');
        
        if (!currentConnectionId) {
            alert('No connection ID found. Please go back to home page.');
            window.location.href = 'index.html';
            return;
        }
        
        // Display connection ID
        connectionIdDisplay.textContent = currentConnectionId.substring(0, 12) + '...';
        
        // Check if we have a chat partner from URL
        const urlParams = new URLSearchParams(window.location.search);
        chatPartnerId = urlParams.get('partner');
        
        if (chatPartnerId) {
            setupChat(chatPartnerId);
        } else {
            // Admin mode - wait for connection
            document.getElementById('partnerName').textContent = 'Waiting for connection...';
        }
    }
    
    // Setup chat with partner
    function setupChat(partnerId) {
        chatPartnerId = partnerId;
        
        // Create chat room ID (sorted for consistency)
        const ids = [currentConnectionId, partnerId].sort();
        chatRoomId = `chat_${ids[0]}_${ids[1]}`;
        
        // Update UI
        document.getElementById('partnerName').textContent = `User: ${partnerId.substring(0, 8)}...`;
        document.getElementById('connectionStatus').innerHTML = '<i class="fas fa-circle"></i> Connected';
        
        // Reference to messages collection
        messagesRef = firebaseApp.db.collection('chats').doc(chatRoomId).collection('messages');
        
        // Load existing messages
        loadMessages();
        
        // Listen for new messages
        listenForMessages();
    }
    
    // Load existing messages
    function loadMessages() {
        messagesRef.orderBy('timestamp', 'asc').get()
            .then(snapshot => {
                snapshot.forEach(doc => {
                    displayMessage(doc.data());
                });
                scrollToBottom();
            })
            .catch(error => console.error('Error loading messages:', error));
    }
    
    // Listen for new messages in real-time
    function listenForMessages() {
        messagesRef.orderBy('timestamp', 'asc')
            .onSnapshot(snapshot => {
                snapshot.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        displayMessage(change.doc.data());
                        scrollToBottom();
                    }
                });
            });
    }
    
    // Send text message
    function sendMessage() {
        const text = messageInput.value.trim();
        if (!text || !messagesRef) return;
        
        const message = {
            senderId: currentConnectionId,
            senderName: currentUser,
            text: text,
            type: 'text',
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            read: false
        };
        
        messagesRef.add(message)
            .then(() => {
                messageInput.value = '';
                messageInput.style.height = 'auto';
            })
            .catch(error => console.error('Error sending message:', error));
    }
    
    // Send image
    function sendImage(file) {
        if (!file || !messagesRef) return;
        
        // Show loading
        const loadingId = Date.now();
        displaySystemMessage('Uploading image...');
        
        // Create storage reference
        const storageRef = firebaseApp.storage.ref(`chat_images/${currentConnectionId}_${Date.now()}_${file.name}`);
        
        // Upload file
        storageRef.put(file)
            .then(snapshot => snapshot.ref.getDownloadURL())
            .then(downloadURL => {
                const message = {
                    senderId: currentConnectionId,
                    senderName: currentUser,
                    imageUrl: downloadURL,
                    type: 'image',
                    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                    read: false
                };
                
                return messagesRef.add(message);
            })
            .then(() => {
                // Remove loading message
                const loadingMsg = document.getElementById(`loading-${loadingId}`);
                if (loadingMsg) loadingMsg.remove();
            })
            .catch(error => {
                console.error('Error uploading image:', error);
                displaySystemMessage('Failed to upload image');
            });
    }
    
    // Display message in UI
    function displayMessage(data) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${data.senderId === currentConnectionId ? 'message-sent' : 'message-received'}`;
        
        const time = data.timestamp ? new Date(data.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now';
        
        if (data.type === 'text') {
            messageDiv.innerHTML = `
                <div class="message-bubble">
                    <div class="message-text">${escapeHtml(data.text)}</div>
                    <div class="message-time">${time}</div>
                </div>
            `;
        } else if (data.type === 'image' && data.imageUrl) {
            messageDiv.innerHTML = `
                <div class="message-bubble">
                    <img src="${data.imageUrl}" alt="Shared image" class="message-image" onclick="openImageModal('${data.imageUrl}')">
                    <div class="message-time">${time}</div>
                </div>
            `;
        }
        
        chatMessages.appendChild(messageDiv);
    }
    
    // Display system message
    function displaySystemMessage(text) {
        const div = document.createElement('div');
        div.className = 'message-system';
        div.innerHTML = `<p><i class="fas fa-info-circle"></i> ${text}</p>`;
        chatMessages.appendChild(div);
        scrollToBottom();
    }
    
    // Utility functions
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    function openImageModal(url) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="text-align: center;">
                <span class="close-modal" onclick="this.parentElement.parentElement.remove()">&times;</span>
                <img src="${url}" style="max-width: 90vw; max-height: 80vh; border-radius: 10px;">
                <div style="margin-top: 20px;">
                    <a href="${url}" download class="btn-primary">Download Image</a>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    // Event Listeners
    sendBtn.addEventListener('click', sendMessage);
    
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Auto-resize textarea
    messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });
    
    imageUploadBtn.addEventListener('click', function() {
        imageInput.click();
    });
    
    imageInput.addEventListener('change', function(e) {
        if (e.target.files[0]) {
            sendImage(e.target.files[0]);
            this.value = ''; // Reset input
        }
    });
    
    // Make openImageModal available globally
    window.openImageModal = openImageModal;
    
    // Initialize app
    init();
});