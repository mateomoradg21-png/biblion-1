import { supabase, supabaseUtils, handleSupabaseError } from './supabase-client.js';

// Global state
let currentUser = null;
let userProfile = null;

// DOM elements
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authMessage = document.getElementById('authMessage');

// Tab switching
const tabBtns = document.querySelectorAll('.tab-btn');
const authForms = document.querySelectorAll('.auth-form');

// Initialize auth
export async function initAuth() {
    // Check if we're on the login page or app page
    if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
        initLoginPage();
    } else {
        await initAppPage();
    }
}

// Login page initialization
function initLoginPage() {
    // Tab switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            
            // Update button states
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update form visibility
            authForms.forEach(form => {
                form.classList.remove('active');
                if (form.id === `${targetTab}Form`) {
                    form.classList.add('active');
                }
            });
            
            // Clear message
            hideMessage();
        });
    });

    // Login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Register form submission
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    // Check if user is already logged in
    checkExistingSession();
}

// App page initialization
async function initAppPage() {
    try {
        const session = await supabaseUtils.getCurrentSession();
        
        if (!session) {
            // Redirect to login
            window.location.href = 'index.html';
            return;
        }

        currentUser = session.user;
        userProfile = await supabaseUtils.getUserProfile(currentUser.id);
        
        // Update UI with user info
        updateUserUI();
        
        // Setup logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', handleLogout);
        }
        
        // Listen for auth changes
        supabase.auth.onAuthStateChange(handleAuthStateChange);
        
    } catch (error) {
        console.error('Error initializing app:', error);
        window.location.href = 'index.html';
    }
}

// Check existing session
async function checkExistingSession() {
    try {
        const session = await supabaseUtils.getCurrentSession();
        
        if (session) {
            // User is already logged in, redirect to app
            window.location.href = 'app.html';
        }
    } catch (error) {
        console.error('Error checking session:', error);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showMessage('Por favor, completa todos los campos.', 'error');
        return;
    }
    
    setFormLoading('loginForm', true);
    
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        
        if (error) throw error;
        
        showMessage('¡Inicio de sesión exitoso!', 'success');
        
        // Redirect to app
        setTimeout(() => {
            window.location.href = 'app.html';
        }, 1000);
        
    } catch (error) {
        console.error('Login error:', error);
        showMessage(handleSupabaseError(error), 'error');
    } finally {
        setFormLoading('loginForm', false);
    }
}

// Handle registration
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    // Validation
    if (!name || !email || !password || !confirmPassword) {
        showMessage('Por favor, completa todos los campos.', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage('La contraseña debe tener al menos 6 caracteres.', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showMessage('Las contraseñas no coinciden.', 'error');
        return;
    }
    
    setFormLoading('registerForm', true);
    
    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name
                }
            }
        });
        
        if (error) throw error;
        
        showMessage('¡Cuenta creada exitosamente! Revisa tu email para confirmar.', 'success');
        
        // Clear form
        registerForm.reset();
        
        // Switch to login tab
        setTimeout(() => {
            document.querySelector('[data-tab="login"]').click();
        }, 2000);
        
    } catch (error) {
        console.error('Registration error:', error);
        showMessage(handleSupabaseError(error), 'error');
    } finally {
        setFormLoading('registerForm', false);
    }
}

// Handle logout
async function handleLogout() {
    try {
        await supabase.auth.signOut();
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Logout error:', error);
        showMessage('Error al cerrar sesión', 'error');
    }
}

// Handle auth state changes
function handleAuthStateChange(event, session) {
    if (!session) {
        // User logged out, redirect to login
        window.location.href = 'index.html';
    }
}

// Update UI with user information
function updateUserUI() {
    if (!userProfile) return;
    
    // Update user info in sidebar
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    const userAvatar = document.getElementById('userAvatar');
    
    if (userName) {
        userName.textContent = userProfile.full_name || 'Usuario';
    }
    
    if (userRole) {
        userRole.textContent = userProfile.role || 'alumno';
    }
    
    if (userAvatar) {
        if (userProfile.avatar_url) {
            userAvatar.innerHTML = `<img src="${userProfile.avatar_url}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
        } else {
            // Show first letter of name
            const firstLetter = (userProfile.full_name || 'U').charAt(0).toUpperCase();
            userAvatar.innerHTML = `<span style="font-weight: 600;">${firstLetter}</span>`;
        }
    }
    
    // Show/hide admin menu items
    const adminItems = document.querySelectorAll('.nav-item-admin');
    const isAdmin = userProfile.role === 'moderador' || userProfile.role === 'admin';
    
    adminItems.forEach(item => {
        item.style.display = isAdmin ? 'block' : 'none';
    });
}

// Utility functions
function showMessage(message, type = 'info') {
    if (!authMessage) return;
    
    authMessage.textContent = message;
    authMessage.className = `auth-message ${type}`;
    authMessage.style.display = 'block';
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        hideMessage();
    }, 5000);
}

function hideMessage() {
    if (!authMessage) return;
    
    authMessage.style.display = 'none';
    authMessage.className = 'auth-message';
}

function setFormLoading(formId, loading) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    const submitBtn = form.querySelector('button[type="submit"]');
    if (!submitBtn) return;
    
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    
    if (loading) {
        submitBtn.disabled = true;
        if (btnText) btnText.style.display = 'none';
        if (btnLoader) btnLoader.style.display = 'inline';
    } else {
        submitBtn.disabled = false;
        if (btnText) btnText.style.display = 'inline';
        if (btnLoader) btnLoader.style.display = 'none';
    }
}

// Get current user info (for other modules)
export function getCurrentUser() {
    return currentUser;
}

export function getUserProfile() {
    return userProfile;
}

export function hasRole(requiredRole) {
    if (!userProfile) return false;
    
    const roleHierarchy = {
        'alumno': 0,
        'docente': 1,
        'moderador': 2,
        'admin': 3
    };
    
    const userRoleLevel = roleHierarchy[userProfile.role] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;
    
    return userRoleLevel >= requiredRoleLevel;
}

export function isAdmin() {
    return hasRole('moderador');
}

export function isSuperAdmin() {
    return userProfile?.role === 'admin';
}

// Check if user can access a module
export function canAccessModule(module) {
    if (!userProfile) return false;
    
    // All logged-in users can access basic modules
    if (['repositorio', 'conocimiento', 'biblioteca', 'favoritos'].includes(module)) {
        return true;
    }
    
    // Only moderators and admins can access moderation
    if (module === 'moderacion') {
        return hasRole('moderador');
    }
    
    // Only admins can access admin panel
    if (module === 'admin') {
        return isSuperAdmin();
    }
    
    return false;
}

// Initialize auth when DOM is ready
document.addEventListener('DOMContentLoaded', initAuth);
