// script.js - Main frontend logic
document.addEventListener('DOMContentLoaded', function() {
    // Connection functionality
    const connectBtn = document.getElementById('connectBtn');
    const usernameInput = document.getElementById('username');
    const connectionModal = document.getElementById('connectionModal');
    const displayConnectionId = document.getElementById('displayConnectionId');
    const goToChatBtn = document.getElementById('goToChatBtn');
    
    // Generate unique connection ID
    function generateConnectionId() {
        return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    // Handle connection
    connectBtn.addEventListener('click', function() {
        const username = usernameInput.value.trim();
        
        if (!username) {
            alert('Please enter your name');
            return;
        }
        
        const connectionId = generateConnectionId();
        
        // Store in localStorage
        localStorage.setItem('chat_username', username);
        localStorage.setItem('chat_connection_id', connectionId);
        
        // Show connection ID
        displayConnectionId.textContent = connectionId;
        connectionModal.style.display = 'flex';
    });
    
    // Go to chat page
    goToChatBtn.addEventListener('click', function() {
        window.location.href = 'chat.html';
    });
    
    // Close modal
    document.querySelector('.close-modal').addEventListener('click', function() {
        connectionModal.style.display = 'none';
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        if (event.target === connectionModal) {
            connectionModal.style.display = 'none';
        }
    });
});