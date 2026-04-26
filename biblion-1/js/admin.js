import { supabaseUtils, handleSupabaseError } from './supabase-client.js';
import { getUserProfile } from './auth.js';
import { ModalManager, FormManager } from './ui.js';

// Module state
let users = [];
let stats = {
    totalUsers: 0,
    totalContent: 0,
    pendingContent: 0,
    repositorioContent: 0,
    conocimientoContent: 0,
    bibliotecaContent: 0
};

// DOM elements
let usersTableBody;
let totalUsers;
let totalContent;
let pendingContent;
let repositorioContent;
let conocimientoContent;
let bibliotecaContent;
let refreshUsers;

// Initialize admin module
export async function init() {
    console.log('Initializing admin module...');
    
    // Get DOM elements
    usersTableBody = document.getElementById('usersTableBody');
    totalUsers = document.getElementById('totalUsers');
    totalContent = document.getElementById('totalContent');
    pendingContent = document.getElementById('pendingContent');
    repositorioContent = document.getElementById('repositorioContent');
    conocimientoContent = document.getElementById('conocimientoContent');
    bibliotecaContent = document.getElementById('bibliotecaContent');
    refreshUsers = document.getElementById('refreshUsers');
    
    // Setup event listeners
    setupEventListeners();
    
    // Load data
    await loadData();
    
    // Setup role modal
    setupRoleModal();
}

// Setup event listeners
function setupEventListeners() {
    // Refresh users button
    if (refreshUsers) {
        refreshUsers.addEventListener('click', () => {
            loadUsers();
        });
    }
}

// Load all data
async function loadData() {
    try {
        // Load users
        await loadUsers();
        
        // Load stats
        await loadStats();
        
    } catch (error) {
        console.error('Error loading data:', error);
        showError('Error al cargar los datos');
    }
}

// Load users
async function loadUsers() {
    if (!usersTableBody) return;
    
    try {
        // Show loading state
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading-row">
                    <div class="loading-state">
                        <div class="spinner"></div>
                        <p>Cargando usuarios...</p>
                    </div>
                </td>
            </tr>
        `;
        
        // Load users from database
        users = await supabaseUtils.getAllUsers();
        
        // Render users table
        renderUsersTable();
        
    } catch (error) {
        console.error('Error loading users:', error);
        showError('Error al cargar usuarios');
    }
}

// Load statistics
async function loadStats() {
    try {
        stats = await supabaseUtils.getStats();
        updateStatsDisplay();
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Update stats display
function updateStatsDisplay() {
    if (totalUsers) totalUsers.textContent = stats.totalUsers;
    if (totalContent) totalContent.textContent = stats.totalContent;
    if (pendingContent) pendingContent.textContent = stats.pendingContent;
    if (repositorioContent) repositorioContent.textContent = stats.repositorioContent;
    if (conocimientoContent) conocimientoContent.textContent = stats.conocimientoContent;
    if (bibliotecaContent) bibliotecaContent.textContent = stats.bibliotecaContent;
}

// Render users table
function renderUsersTable() {
    if (!usersTableBody) return;
    
    if (users.length === 0) {
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-row">
                    <div class="empty-state">
                        <p>No hay usuarios registrados</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    usersTableBody.innerHTML = users.map(user => createUserTableRow(user)).join('');
    
    // Add event listeners to action buttons
    addUserActionListeners();
}

// Create user table row HTML
function createUserTableRow(user) {
    const roleClass = getRoleClass(user.role);
    const roleText = getRoleText(user.role);
    
    return `
        <tr data-id="${user.id}">
            <td class="user-cell">
                <div class="user-info">
                    <div class="user-avatar">
                        ${user.avatar_url ? 
                            `<img src="${user.avatar_url}" alt="${escapeHtml(user.full_name)}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">` :
                            `<span>${getInitials(user.full_name)}</span>`
                        }
                    </div>
                    <div class="user-details">
                        <div class="user-name">${escapeHtml(user.full_name || 'Sin nombre')}</div>
                    </div>
                </div>
            </td>
            <td class="email-cell">${escapeHtml(user.email || 'Sin email')}</td>
            <td class="role-cell">
                <span class="role-badge ${roleClass}">${roleText}</span>
            </td>
            <td class="date-cell">${formatDate(user.created_at)}</td>
            <td class="actions-cell">
                <div class="action-buttons">
                    <button class="btn btn-sm btn-primary change-role-btn" data-id="${user.id}" data-email="${escapeHtml(user.email)}" data-name="${escapeHtml(user.full_name)}" data-role="${user.role}" title="Cambiar rol">
                        <span>👤</span>
                        <span>Cambiar Rol</span>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Get role class
function getRoleClass(role) {
    const roleClasses = {
        'alumno': 'role-alumno',
        'docente': 'role-docente',
        'moderador': 'role-moderador',
        'admin': 'role-admin'
    };
    
    return roleClasses[role] || role;
}

// Get role text
function getRoleText(role) {
    const roleTexts = {
        'alumno': 'Alumno',
        'docente': 'Docente',
        'moderador': 'Moderador',
        'admin': 'Administrador'
    };
    
    return roleTexts[role] || role;
}

// Get user initials
function getInitials(name) {
    if (!name) return 'U';
    
    const parts = name.trim().split(' ');
    if (parts.length === 1) {
        return parts[0].charAt(0).toUpperCase();
    }
    
    return parts[0].charAt(0).toUpperCase() + parts[parts.length - 1].charAt(0).toUpperCase();
}

// Add user action listeners
function addUserActionListeners() {
    // Change role buttons
    document.querySelectorAll('.change-role-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const userId = btn.dataset.id;
            const userEmail = btn.dataset.email;
            const userName = btn.dataset.name;
            const userRole = btn.dataset.role;
            
            showRoleModal(userId, userName, userEmail, userRole);
        });
    });
}

// Setup role modal
function setupRoleModal() {
    const modal = document.getElementById('roleModal');
    const closeBtn = document.getElementById('closeRoleModal');
    const cancelBtn = document.getElementById('cancelRoleChange');
    const roleForm = document.getElementById('roleForm');
    
    if (!modal) return;
    
    // Close modal
    [closeBtn, cancelBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                window.modalManager.closeModal(modal);
            });
        }
    });
    
    // Form submission
    if (roleForm) {
        const formManager = new FormManager(roleForm);
        
        roleForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            try {
                const errors = formManager.validate();
                if (errors.length > 0) {
                    formManager.showErrors(errors);
                    return;
                }
                
                formManager.setLoading(true);
                
                const formData = formManager.getFormData();
                await handleRoleChange(modal.currentUserId, formData.roleSelect);
                
                // Success
                window.toastManager.show('Rol cambiado exitosamente', 'success');
                window.modalManager.closeModal(modal);
                formManager.reset();
                
                // Reload users
                await loadUsers();
                
            } catch (error) {
                console.error('Error changing role:', error);
                window.toastManager.show(handleSupabaseError(error), 'error');
            } finally {
                formManager.setLoading(false);
            }
        });
    }
}

// Show role modal
function showRoleModal(userId, userName, userEmail, currentRole) {
    const modal = document.getElementById('roleModal');
    if (!modal) return;
    
    // Update modal content
    document.getElementById('roleModalName').textContent = userName || 'Usuario';
    document.getElementById('roleModalEmail').textContent = userEmail || 'Sin email';
    
    // Update avatar
    const avatar = document.getElementById('roleModalAvatar');
    if (avatar) {
        avatar.innerHTML = `<span>${getInitials(userName)}</span>`;
    }
    
    // Set current role
    const roleSelect = document.getElementById('roleSelect');
    if (roleSelect) {
        roleSelect.value = currentRole;
    }
    
    // Store current user ID
    modal.currentUserId = userId;
    
    // Show modal
    window.modalManager.openModal(modal);
}

// Handle role change
async function handleRoleChange(userId, newRole) {
    try {
        const currentUser = getUserProfile();
        if (!currentUser) {
            throw new Error('Debes iniciar sesión para cambiar roles');
        }
        
        // Prevent user from changing their own role
        if (userId === currentUser.id) {
            throw new Error('No puedes cambiar tu propio rol');
        }
        
        // Update user role
        await supabaseUtils.updateUserRole(userId, newRole);
        
    } catch (error) {
        console.error('Error changing role:', error);
        throw error;
    }
}

// Show error message
function showError(message) {
    if (usersTableBody) {
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="error-row">
                    <div class="error-state">
                        <h3>Error</h3>
                        <p>${message}</p>
                        <button class="btn btn-primary" onclick="location.reload()">Recargar</button>
                    </div>
                </td>
            </tr>
        `;
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Add admin-specific styles
if (!document.querySelector('#admin-styles')) {
    const style = document.createElement('style');
    style.id = 'admin-styles';
    style.textContent = `
        .admin-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1.5rem;
            margin-bottom: 2rem;
        }
        
        .stat-card {
            background-color: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            padding: 1.5rem;
            text-align: center;
            transition: all 0.3s ease;
        }
        
        .stat-card:hover {
            transform: translateY(-2px);
            box-shadow: var(--shadow-lg);
        }
        
        .stat-number {
            font-size: 2.5rem;
            font-weight: 700;
            color: var(--accent-primary);
            margin-bottom: 0.5rem;
        }
        
        .stat-label {
            color: var(--text-secondary);
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .admin-section {
            background-color: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            padding: 2rem;
            margin-bottom: 2rem;
        }
        
        .section-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 2rem;
            padding-bottom: 1rem;
            border-bottom: 1px solid var(--border-color);
        }
        
        .section-header h2 {
            margin: 0;
            font-size: 1.5rem;
        }
        
        .section-actions {
            display: flex;
            gap: 1rem;
        }
        
        .users-table-container {
            overflow-x: auto;
        }
        
        .users-table {
            width: 100%;
            border-collapse: collapse;
        }
        
        .users-table th {
            background-color: var(--bg-tertiary);
            padding: 1rem;
            text-align: left;
            font-weight: 600;
            color: var(--text-primary);
            border-bottom: 1px solid var(--border-color);
        }
        
        .users-table td {
            padding: 1rem;
            border-bottom: 1px solid var(--border-color);
            vertical-align: middle;
        }
        
        .users-table tr:hover {
            background-color: var(--bg-tertiary);
        }
        
        .user-cell {
            min-width: 200px;
        }
        
        .user-info {
            display: flex;
            align-items: center;
            gap: 1rem;
        }
        
        .user-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background-color: var(--bg-tertiary);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            color: var(--text-secondary);
            flex-shrink: 0;
        }
        
        .user-details {
            flex: 1;
        }
        
        .user-name {
            font-weight: 600;
            color: var(--text-primary);
        }
        
        .email-cell {
            max-width: 250px;
            word-break: break-word;
        }
        
        .role-badge {
            padding: 0.25rem 0.75rem;
            border-radius: var(--radius-sm);
            font-size: 0.8rem;
            font-weight: 600;
            text-transform: capitalize;
        }
        
        .role-badge.role-alumno {
            background-color: rgba(108, 99, 255, 0.2);
            color: var(--accent-primary);
        }
        
        .role-badge.role-docente {
            background-color: rgba(56, 189, 248, 0.2);
            color: var(--accent-secondary);
        }
        
        .role-badge.role-moderador {
            background-color: rgba(245, 158, 11, 0.2);
            color: #F59E0B;
        }
        
        .role-badge.role-admin {
            background-color: rgba(239, 68, 68, 0.2);
            color: #EF4444;
        }
        
        .action-buttons {
            display: flex;
            gap: 0.5rem;
        }
        
        .loading-row,
        .error-row,
        .empty-row {
            text-align: center;
            padding: 2rem;
        }
        
        .system-info-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 1.5rem;
        }
        
        .info-card {
            background-color: var(--bg-tertiary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            padding: 1.5rem;
        }
        
        .info-card h3 {
            margin: 0 0 1rem 0;
            font-size: 1.1rem;
            color: var(--text-primary);
        }
        
        .info-content {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
        }
        
        .info-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .info-label {
            color: var(--text-secondary);
            font-size: 0.9rem;
        }
        
        .info-value {
            color: var(--text-primary);
            font-size: 0.9rem;
            font-weight: 500;
        }
        
        .status-online {
            color: #10B981;
        }
        
        .user-info {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding: 1rem;
            background-color: var(--bg-tertiary);
            border-radius: var(--radius-md);
            margin-bottom: 1.5rem;
        }
        
        .user-info .user-avatar {
            width: 50px;
            height: 50px;
            font-size: 1.2rem;
        }
        
        .user-info .user-details {
            flex: 1;
        }
        
        .user-info .user-name {
            font-size: 1.1rem;
            margin-bottom: 0.25rem;
        }
        
        .user-info .user-email {
            color: var(--text-muted);
            font-size: 0.9rem;
        }
        
        .role-descriptions {
            margin-top: 1rem;
            padding: 1rem;
            background-color: var(--bg-tertiary);
            border-radius: var(--radius-md);
        }
        
        .role-desc {
            margin-bottom: 0.75rem;
            font-size: 0.9rem;
            line-height: 1.5;
        }
        
        .role-desc:last-child {
            margin-bottom: 0;
        }
        
        @media (max-width: 768px) {
            .admin-stats {
                grid-template-columns: repeat(2, 1fr);
            }
            
            .users-table {
                font-size: 0.8rem;
            }
            
            .users-table th,
            .users-table td {
                padding: 0.5rem;
            }
            
            .user-info {
                flex-direction: column;
                text-align: center;
                gap: 0.5rem;
            }
            
            .action-buttons {
                flex-direction: column;
                gap: 0.25rem;
            }
            
            .system-info-grid {
                grid-template-columns: 1fr;
            }
        }
        
        @media (max-width: 480px) {
            .admin-stats {
                grid-template-columns: 1fr;
            }
            
            .section-header {
                flex-direction: column;
                gap: 1rem;
                align-items: flex-start;
            }
        }
    `;
    document.head.appendChild(style);
}

// Cleanup function
export function cleanup() {
    // Remove event listeners and clean up
    console.log('Cleaning up admin module...');
}
