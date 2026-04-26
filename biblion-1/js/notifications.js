import { supabaseUtils, handleSupabaseError } from './supabase-client.js';
import { getUserProfile } from './auth.js';

// Notifications state
let notifications = [];
let unreadCount = 0;

// DOM elements
let notificationsBtn;
let notificationsBadge;
let notificationsDropdown;
let notificationsList;
let markAllReadBtn;

// Initialize notifications
export async function initNotifications() {
    // Get DOM elements
    notificationsBtn = document.getElementById('notificationsBtn');
    notificationsBadge = document.getElementById('notificationsBadge');
    notificationsDropdown = document.getElementById('notificationsDropdown');
    notificationsList = document.getElementById('notificationsList');
    markAllReadBtn = document.getElementById('markAllReadBtn');
    
    if (!notificationsBtn) return;
    
    // Setup event listeners
    setupEventListeners();
    
    // Load notifications
    await loadNotifications();
    
    // Setup periodic refresh
    setInterval(refreshNotifications, 30000); // Every 30 seconds
}

// Setup event listeners
function setupEventListeners() {
    // Notifications button click
    if (notificationsBtn) {
        notificationsBtn.addEventListener('click', toggleNotificationsDropdown);
    }
    
    // Mark all as read
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', markAllAsRead);
    }
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (notificationsDropdown && 
            !notificationsDropdown.contains(e.target) && 
            !notificationsBtn.contains(e.target)) {
            hideNotificationsDropdown();
        }
    });
    
    // Close on escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideNotificationsDropdown();
        }
    });
}

// Toggle notifications dropdown
function toggleNotificationsDropdown() {
    if (notificationsDropdown.style.display === 'block') {
        hideNotificationsDropdown();
    } else {
        showNotificationsDropdown();
    }
}

// Show notifications dropdown
function showNotificationsDropdown() {
    if (!notificationsDropdown) return;
    
    notificationsDropdown.style.display = 'block';
    
    // Mark notifications as viewed (not read, just viewed)
    setTimeout(() => {
        updateBadge();
    }, 100);
}

// Hide notifications dropdown
function hideNotificationsDropdown() {
    if (notificationsDropdown) {
        notificationsDropdown.style.display = 'none';
    }
}

// Load notifications
async function loadNotifications() {
    try {
        const userProfile = getUserProfile();
        if (!userProfile) return;
        
        notifications = await supabaseUtils.getNotifications(userProfile.id);
        unreadCount = await supabaseUtils.getUnreadNotificationsCount(userProfile.id);
        
        renderNotifications();
        updateBadge();
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Refresh notifications
async function refreshNotifications() {
    await loadNotifications();
}

// Render notifications
function renderNotifications() {
    if (!notificationsList) return;
    
    if (notifications.length === 0) {
        notificationsList.innerHTML = `
            <div class="notifications-empty">
                <p>No tienes notificaciones</p>
            </div>
        `;
        return;
    }
    
    notificationsList.innerHTML = notifications.map(notification => 
        createNotificationItem(notification)
    ).join('');
    
    // Add click handlers to notification items
    addNotificationItemHandlers();
}

// Create notification item HTML
function createNotificationItem(notification) {
    const timeAgo = getTimeAgo(notification.created_at);
    const unreadClass = notification.read ? '' : 'unread';
    
    return `
        <div class="notification-item ${unreadClass}" data-id="${notification.id}">
            <div class="notification-title">${escapeHtml(notification.title)}</div>
            <div class="notification-message">${escapeHtml(notification.message)}</div>
            <div class="notification-time">${timeAgo}</div>
        </div>
    `;
}

// Add notification item handlers
function addNotificationItemHandlers() {
    document.querySelectorAll('.notification-item').forEach(item => {
        item.addEventListener('click', () => {
            const notificationId = item.dataset.id;
            handleNotificationClick(notificationId, item);
        });
    });
}

// Handle notification click
async function handleNotificationClick(notificationId, itemElement) {
    try {
        // Mark as read
        await supabaseUtils.markNotificationAsRead(notificationId);
        
        // Update UI
        itemElement.classList.remove('unread');
        
        // Update unread count
        unreadCount = Math.max(0, unreadCount - 1);
        updateBadge();
        
        // Update local notification
        const notification = notifications.find(n => n.id === notificationId);
        if (notification) {
            notification.read = true;
        }
        
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

// Mark all notifications as read
async function markAllAsRead() {
    try {
        const userProfile = getUserProfile();
        if (!userProfile) return;
        
        await supabaseUtils.markAllNotificationsAsRead(userProfile.id);
        
        // Update UI
        document.querySelectorAll('.notification-item').forEach(item => {
            item.classList.remove('unread');
        });
        
        // Update local data
        notifications.forEach(n => n.read = true);
        unreadCount = 0;
        updateBadge();
        
        // Show success message
        if (window.toastManager) {
            window.toastManager.show('Todas las notificaciones marcadas como leídas', 'success');
        }
        
    } catch (error) {
        console.error('Error marking all as read:', error);
        if (window.toastManager) {
            window.toastManager.show('Error al marcar notificaciones como leídas', 'error');
        }
    }
}

// Update badge
function updateBadge() {
    if (!notificationsBadge) return;
    
    if (unreadCount > 0) {
        notificationsBadge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        notificationsBadge.style.display = 'block';
    } else {
        notificationsBadge.style.display = 'none';
    }
}

// Create notification (for other modules to use)
export async function createNotification(userId, title, message) {
    try {
        const notification = await supabaseUtils.createNotification({
            user_id: userId,
            title,
            message
        });
        
        // Refresh notifications if this is for current user
        const currentUser = getUserProfile();
        if (currentUser && currentUser.id === userId) {
            await loadNotifications();
        }
        
        return notification;
        
    } catch (error) {
        console.error('Error creating notification:', error);
        throw error;
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (seconds < 60) return 'Ahora';
    if (minutes < 60) return `Hace ${minutes} min`;
    if (hours < 24) return `Hace ${hours} h`;
    if (days < 7) return `Hace ${days} días`;
    
    return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

// Add notification styles
if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        .notifications-empty {
            padding: 2rem;
            text-align: center;
            color: var(--text-muted);
            font-size: 0.9rem;
        }
        
        .notification-item {
            cursor: pointer;
            transition: background-color 0.2s ease;
        }
        
        .notification-item:hover {
            background-color: var(--bg-tertiary);
        }
        
        .notification-item.unread {
            background-color: rgba(108, 99, 255, 0.05);
            border-left: 3px solid var(--accent-primary);
        }
        
        .notification-item.unread::before {
            content: '';
            position: absolute;
            left: 8px;
            top: 50%;
            transform: translateY(-50%);
            width: 8px;
            height: 8px;
            background-color: var(--accent-primary);
            border-radius: 50%;
        }
    `;
    document.head.appendChild(style);
}
