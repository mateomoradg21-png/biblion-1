import { canAccessModule, getUserProfile } from './auth.js';

// Router state
let currentModule = 'repositorio';
let moduleInstances = {};

// DOM elements
const navLinks = document.querySelectorAll('.nav-link');
const pageTitle = document.getElementById('pageTitle');
const contentArea = document.getElementById('contentArea');

// Module configurations
const moduleConfig = {
    repositorio: {
        title: 'Repositorio',
        file: 'pages/repositorio.html',
        script: 'repositorio.js'
    },
    conocimiento: {
        title: 'Base de Conocimiento',
        file: 'pages/conocimiento.html',
        script: 'conocimiento.js'
    },
    biblioteca: {
        title: 'Biblioteca',
        file: 'pages/biblioteca.html',
        script: 'biblioteca.js'
    },
    favoritos: {
        title: 'Favoritos',
        file: 'pages/favoritos.html',
        script: 'favoritos.js'
    },
    moderacion: {
        title: 'Moderación',
        file: 'pages/moderacion.html',
        script: 'moderacion.js'
    },
    admin: {
        title: 'Administración',
        file: 'pages/admin.html',
        script: 'admin.js'
    }
};

// Initialize router
export function initRouter() {
    // Setup navigation
    setupNavigation();
    
    // Handle initial route
    handleInitialRoute();
    
    // Listen for browser back/forward
    window.addEventListener('popstate', handleRouteChange);
    
    // Listen for hash changes
    window.addEventListener('hashchange', handleRouteChange);
}

// Setup navigation links
function setupNavigation() {
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const module = link.dataset.module;
            
            if (canAccessModule(module)) {
                navigateToModule(module);
            } else {
                showAccessDeniedMessage(module);
            }
        });
    });
}

// Handle initial route
function handleInitialRoute() {
    const hash = window.location.hash.slice(1);
    const module = hash || 'repositorio';
    
    if (canAccessModule(module)) {
        navigateToModule(module, false);
    } else {
        navigateToModule('repositorio', false);
    }
}

// Navigate to a module
export async function navigateToModule(module, updateHistory = true) {
    if (!canAccessModule(module)) {
        showAccessDeniedMessage(module);
        return;
    }
    
    // Update current module
    currentModule = module;
    
    // Update URL
    if (updateHistory) {
        const url = `${window.location.pathname}#${module}`;
        window.history.pushState({ module }, '', url);
    }
    
    // Update UI
    updateNavigationUI(module);
    updatePageTitle(module);
    
    // Load module content
    await loadModuleContent(module);
    
    // Initialize module script
    await initializeModuleScript(module);
}

// Update navigation UI
function updateNavigationUI(activeModule) {
    navLinks.forEach(link => {
        const linkModule = link.dataset.module;
        if (linkModule === activeModule) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Update page title
function updatePageTitle(module) {
    if (pageTitle) {
        pageTitle.textContent = moduleConfig[module]?.title || 'Módulo';
    }
    
    // Update document title
    document.title = `${moduleConfig[module]?.title || 'Módulo'} — Biblion`;
}

// Load module content
async function loadModuleContent(module) {
    if (!contentArea) return;
    
    const config = moduleConfig[module];
    if (!config) {
        contentArea.innerHTML = '<div class="error-state">Módulo no encontrado</div>';
        return;
    }
    
    try {
        // Show loading state
        showLoadingState();
        
        // Load module HTML
        const response = await fetch(config.file);
        if (!response.ok) {
            throw new Error(`Failed to load ${config.file}`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading module content:', error);
        contentArea.innerHTML = `
            <div class="error-state">
                <h3>Error al cargar el módulo</h3>
                <p>No se pudo cargar el contenido del módulo ${config.title}.</p>
                <button class="btn btn-primary" onclick="location.reload()">Recargar</button>
            </div>
        `;
    }
}

// Initialize module script
async function initializeModuleScript(module) {
    const config = moduleConfig[module];
    if (!config) return;
    
    try {
        // Clean up previous module instance
        if (moduleInstances[currentModule] && moduleInstances[currentModule].cleanup) {
            moduleInstances[currentModule].cleanup();
        }
        
        // Load and execute module script
        const moduleUrl = `js/${config.script}`;
        const module = await import(moduleUrl);
        
        // Initialize module if it has an init function
        if (module.init) {
            await module.init();
        }
        
        // Store module instance for cleanup
        moduleInstances[module] = module;
        
    } catch (error) {
        console.error('Error initializing module script:', error);
    }
}

// Handle route changes
function handleRouteChange() {
    const hash = window.location.hash.slice(1);
    const module = hash || 'repositorio';
    
    if (module !== currentModule && canAccessModule(module)) {
        navigateToModule(module, false);
    }
}

// Show loading state
function showLoadingState() {
    if (!contentArea) return;
    
    contentArea.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <p>Cargando módulo...</p>
        </div>
    `;
}

// Show access denied message
function showAccessDeniedMessage(module) {
    const userProfile = getUserProfile();
    const userRole = userProfile?.role || 'invitado';
    
    if (contentArea) {
        contentArea.innerHTML = `
            <div class="error-state">
                <div class="error-icon">🚫</div>
                <h3>Acceso Denegado</h3>
                <p>No tienes permisos para acceder al módulo "${moduleConfig[module]?.title || module}".</p>
                <p>Tu rol actual: <strong>${userRole}</strong></p>
                <button class="btn btn-primary" onclick="router.navigateToModule('repositorio')">
                    Ir al Repositorio
                </button>
            </div>
        `;
    }
    
    // Update URL to show access denied
    const url = `${window.location.pathname}#${module}`;
    window.history.pushState({ module, accessDenied: true }, '', url);
}

// Get current module
export function getCurrentModule() {
    return currentModule;
}

// Check if module is loaded
export function isModuleLoaded(module) {
    return !!moduleInstances[module];
}

// Get module instance
export function getModuleInstance(module) {
    return moduleInstances[module];
}

// Reload current module
export async function reloadCurrentModule() {
    await navigateToModule(currentModule, false);
}

// Navigation utility functions
export function navigateToRepositorio() {
    navigateToModule('repositorio');
}

export function navigateToConocimiento() {
    navigateToModule('conocimiento');
}

export function navigateToBiblioteca() {
    navigateToModule('biblioteca');
}

export function navigateToFavoritos() {
    navigateToModule('favoritos');
}

export function navigateToModeracion() {
    navigateToModule('moderacion');
}

export function navigateToAdmin() {
    navigateToModule('admin');
}

// Create global router object for access from HTML
window.router = {
    navigateToModule,
    getCurrentModule,
    reloadCurrentModule,
    navigateToRepositorio,
    navigateToConocimiento,
    navigateToBiblioteca,
    navigateToFavoritos,
    navigateToModeracion,
    navigateToAdmin
};

// Initialize router when DOM is ready
document.addEventListener('DOMContentLoaded', initRouter);
