// admin.js - Admin panel functionality
document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const userConnectionIdInput = document.getElementById('userConnectionId');
    const connectToUserBtn = document.getElementById('connectToUserBtn');
    const usersList = document.getElementById('usersList');
    
    // Admin connection ID (you can set this to something specific)
    const adminConnectionId = 'admin_' + Date.now();
    localStorage.setItem('chat_connection_id', adminConnectionId);
    localStorage.setItem('chat_username', 'Administrator');
    
    // Listen for users
    function listenForUsers() {
        firebaseApp.db.collection('users')
            .where('isOnline', '==', true)
            .onSnapshot(snapshot => {
                updateUsersList(snapshot.docs);
            });
    }
    
    // Update users list
    function updateUsersList(userDocs) {
        usersList.innerHTML = '';
        
        if (userDocs.length === 0) {
            usersList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-friends"></i>
                    <p>No users connected yet</p>
                </div>
            `;
            return;
        }
        
        userDocs.forEach(doc => {
            const user = doc.data();
            if (user.connectionId === adminConnectionId) return; // Skip admin
            
            const userElement = document.createElement('div');
            userElement.className = 'user-card';
            userElement.innerHTML = `
                <div class="user-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <div class="user-info">
                    <h4>${user.username || 'Anonymous'}</h4>
                    <p class="user-id">ID: ${user.connectionId.substring(0, 12)}...</p>
                    <p class="user-status"><i class="fas fa-circle"></i> Online</p>
                </div>
                <button class="btn-primary connect-btn" data-id="${user.connectionId}">
                    <i class="fas fa-comment"></i> Chat
                </button>
            `;
            usersList.appendChild(userElement);
        });
        
        // Add event listeners to connect buttons
        document.querySelectorAll('.connect-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const userId = this.getAttribute('data-id');
                startChatWithUser(userId);
            });
        });
    }
    
    // Start chat with user
    function startChatWithUser(userId) {
        // Save target user ID
        sessionStorage.setItem('target_user_id', userId);
        
        // Redirect to chat page with partner parameter
        window.location.href = `chat.html?partner=${userId}`;
    }
    
    // Connect to user via ID input
    connectToUserBtn.addEventListener('click', function() {
        const userId = userConnectionIdInput.value.trim();
        if (userId) {
            startChatWithUser(userId);
        } else {
            alert('Please enter a user connection ID');
        }
    });
    
    // User can also press Enter
    userConnectionIdInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            connectToUserBtn.click();
        }
    });
    
    // Initialize
    listenForUsers();
    
    // Update stats every 30 seconds
    setInterval(updateStats, 30000);
    updateStats();
    
    function updateStats() {
        firebaseApp.db.collection('users').where('isOnline', '==', true).get()
            .then(snapshot => {
                document.getElementById('activeUsersCount').textContent = snapshot.size;
            });
    }
});