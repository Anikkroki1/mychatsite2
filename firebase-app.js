// firebase-app.js - Firebase configuration
// Get your config from: https://console.firebase.google.com/
<script type="module"></script>

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js"; 
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-analytics.js";

const firebaseConfig = {
    apiKey: "AIzaSyDsyyIun3wJl9x_HsyQYT3EOkUgiWVTxiw",
    authDomain: "mychatsite-e00cf.firebaseapp.com",
    projectId: "mychatsite-e00cf",
    storageBucket: "mychatsite-e00cf.firebasestorage.app",
    messagingSenderId: "919172448580",
    appId: "1:919172448580:web:4b3cdb410a7350b87a5711",
    measurementId: "G-JNRR3QVEPS"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

// Chat functionality
class ChatApp {
    constructor() {
        this.currentUser = null;
        this.currentConnectionId = null;
        this.chatPartner = null;
        this.messagesRef = null;
    }
    
    // Initialize user session
    initUser(username, connectionId) {
        this.currentUser = username;
        this.currentConnectionId = connectionId;
        
        // Save to Firestore
        db.collection('users').doc(connectionId).set({
            username: username,
            connectionId: connectionId,
            isOnline: true,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        return connectionId;
    }
    
    // Connect to another user
    connectToUser(targetConnectionId) {
        this.chatPartner = targetConnectionId;
        
        // Create chat room ID (sorted to ensure same room for both users)
        const chatRoomId = [this.currentConnectionId, targetConnectionId]
            .sort()
            .join('_');
        
        this.messagesRef = db.collection('chats').doc(chatRoomId).collection('messages');
        
        // Listen for new messages
        this.messagesRef.orderBy('timestamp').onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    this.displayMessage(change.doc.data());
                }
            });
        });
        
        return chatRoomId;
    }
    
    // Send text message
    async sendMessage(text) {
        if (!this.messagesRef || !text.trim()) return;
        
        const message = {
            senderId: this.currentConnectionId,
            senderName: this.currentUser,
            text: text.trim(),
            type: 'text',
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            read: false
        };
        
        await this.messagesRef.add(message);
    }
    
    // Send image
    async sendImage(file) {
        if (!this.messagesRef || !file) return;
        
        // Upload to Firebase Storage
        const storageRef = storage.ref(`chat_images/${Date.now()}_${file.name}`);
        const uploadTask = storageRef.put(file);
        
        uploadTask.on('state_changed',
            (snapshot) => {
                // Upload progress
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
            },
            (error) => {
                console.error('Upload failed:', error);
            },
            async () => {
                // Upload completed
                const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
                
                const message = {
                    senderId: this.currentConnectionId,
                    senderName: this.currentUser,
                    imageUrl: downloadURL,
                    type: 'image',
                    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                    read: false
                };
                
                await this.messagesRef.add(message);
            }
        );
    }
    
    // Display message in UI
    displayMessage(message) {
        // This should be implemented in chat.js
        console.log('New message:', message);
        // Will trigger UI update in chat.html
    }
    
    // Get online users
    async getOnlineUsers() {
        const snapshot = await db.collection('users')
            .where('isOnline', '==', true)
            .get();
        
        return snapshot.docs.map(doc => doc.data());
    }
}

// Export for use in other files
window.ChatApp = ChatApp;
window.firebaseApp = {
    db: db,
    storage: storage,
    firestore: firebase.firestore
};