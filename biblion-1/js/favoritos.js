import { supabaseUtils, handleSupabaseError } from './supabase-client.js';
import { getUserProfile } from './auth.js';
import { ModalManager } from './ui.js';

// Module state
let favorites = [];
let currentModule = 'all';
let currentSort = 'created_at-desc';

// DOM elements
let contentGrid;
let contentCount;
let emptyState;
let sortSelect;

// Initialize favoritos module
export async function init() {
    console.log('Initializing favoritos module...');
    
    // Get DOM elements
    contentGrid = document.getElementById('contentGrid');
    contentCount = document.getElementById('contentCount');
    emptyState = document.getElementById('emptyState');
    sortSelect = document.getElementById('sortSelect');
    
    // Setup event listeners
    setupEventListeners();
    
    // Load favorites
    await loadFavorites();
}

// Setup event listeners
function setupEventListeners() {
    // Tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => handleTabClick(btn));
    });
    
    // Sort select
    if (sortSelect) {
        sortSelect.addEventListener('change', handleSortChange);
    }
    
    // Explore button
    const exploreBtn = document.getElementById('exploreBtn');
    if (exploreBtn) {
        exploreBtn.addEventListener('click', () => {
            navigateToRepositorio();
        });
    }
}

// Handle tab click
function handleTabClick(tabBtn) {
    const module = tabBtn.dataset.module;
    
    // Update active state
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    tabBtn.classList.add('active');
    
    // Update current module
    currentModule = module;
    
    // Reload favorites
    loadFavorites();
}

// Handle sort change
function handleSortChange(e) {
    currentSort = e.target.value;
    renderFavorites();
}

// Load favorites
async function loadFavorites() {
    if (!contentGrid) return;
    
    try {
        // Show loading state
        contentGrid.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Cargando favoritos...</p>
            </div>
        `;
        
        const userProfile = getUserProfile();
        if (!userProfile) {
            showAuthRequired();
            return;
        }
        
        // Load favorites from database
        const favoritesData = await supabaseUtils.getFavorites(userProfile.id);
        
        // Extract content items and add favorite info
        favorites = favoritesData.map(fav => ({
            ...fav.content_items,
            favorited_at: fav.created_at,
            favorite_id: fav.id
        })).filter(item => item && item.id); // Filter out null items
        
        // Render favorites
        renderFavorites();
        
        // Update stats
        updateStats();
        
    } catch (error) {
        console.error('Error loading favorites:', error);
        showError('Error al cargar favoritos');
    }
}

// Render favorites
function renderFavorites() {
    if (!contentGrid) return;
    
    // Filter by module if needed
    let filteredFavorites = favorites;
    if (currentModule !== 'all') {
        filteredFavorites = favorites.filter(fav => fav.module === currentModule);
    }
    
    // Sort favorites
    sortFavorites(filteredFavorites);
    
    if (filteredFavorites.length === 0) {
        contentGrid.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }
    
    contentGrid.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';
    
    contentGrid.innerHTML = filteredFavorites.map(item => createFavoriteCard(item)).join('');
    
    // Add event listeners to cards
    addCardEventListeners();
}

// Sort favorites
function sortFavorites(items) {
    const [field, direction] = currentSort.split('-');
    
    items.sort((a, b) => {
        let aValue = field === 'created_at' ? a.favorited_at : a[field];
        let bValue = field === 'created_at' ? b.favorited_at : b[field];
        
        // Handle string comparison
        if (typeof aValue === 'string') {
            aValue = aValue.toLowerCase();
            bValue = bValue.toLowerCase();
        }
        
        // Handle null values
        if (aValue === null) return 1;
        if (bValue === null) return -1;
        
        if (direction === 'asc') {
            return aValue > bValue ? 1 : -1;
        } else {
            return aValue < bValue ? 1 : -1;
        }
    });
}

// Create favorite card HTML
function createFavoriteCard(item) {
    const tags = item.tags || [];
    
    return `
        <div class="card" data-id="${item.id}">
            <div class="card-header">
                <div>
                    <h3 class="card-title">${escapeHtml(item.title)}</h3>
                    <div class="card-subtitle">${getModuleDisplayName(item.module)} • ${item.categories?.name || 'Sin categoría'}</div>
                </div>
            </div>
            
            <div class="card-description">
                ${item.description ? escapeHtml(truncateText(item.description, 150)) : 'Sin descripción'}
            </div>
            
            <div class="card-meta">
                ${item.year ? `<span class="card-tag">${item.year} año</span>` : ''}
                ${item.subject ? `<span class="card-tag">${item.subject}</span>` : ''}
                ${tags.map(tag => `<span class="card-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
            
            <div class="card-footer">
                <div class="card-author">
                    <span>👤</span>
                    <span>${escapeHtml(item.profiles?.full_name || 'Anónimo')}</span>
                </div>
                <div class="card-actions">
                    <button class="card-action-btn favorite-btn active" data-id="${item.id}" title="Quitar de favoritos">
                        <span>❤️</span>
                    </button>
                    ${item.file_url || item.external_url ? `
                        <button class="card-action-btn download-btn" data-id="${item.id}" title="Descargar/Ver">
                            <span>${item.module === 'biblioteca' ? '🔗' : '⬇️'}</span>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// Get module display name
function getModuleDisplayName(module) {
    const moduleNames = {
        'repositorio': 'Repositorio',
        'conocimiento': 'Conocimiento',
        'biblioteca': 'Biblioteca'
    };
    
    return moduleNames[module] || module;
}

// Add event listeners to cards
function addCardEventListeners() {
    // Favorite buttons
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            handleFavoriteClick(btn.dataset.id, btn);
        });
    });
    
    // Download buttons
    document.querySelectorAll('.download-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            handleDownloadClick(btn.dataset.id);
        });
    });
    
    // Card clicks (show detail)
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', () => {
            handleCardClick(card.dataset.id);
        });
    });
}

// Handle favorite click (remove from favorites)
async function handleFavoriteClick(itemId, button) {
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            window.toastManager.show('Debes iniciar sesión para gestionar favoritos', 'warning');
            return;
        }
        
        button.disabled = true;
        
        // Remove from favorites
        await supabaseUtils.toggleFavorite(userProfile.id, itemId);
        
        // Remove card with animation
        const card = button.closest('.card');
        card.style.transition = 'all 0.3s ease';
        card.style.opacity = '0';
        card.style.transform = 'scale(0.9)';
        
        setTimeout(() => {
            // Reload favorites
            loadFavorites();
        }, 300);
        
        window.toastManager.show('Eliminado de favoritos', 'info');
        
    } catch (error) {
        console.error('Error removing favorite:', error);
        window.toastManager.show('Error al eliminar de favoritos', 'error');
        button.disabled = false;
    }
}

// Handle download click
function handleDownloadClick(itemId) {
    const item = favorites.find(fav => fav.id === itemId);
    if (!item) return;
    
    const url = item.file_url || item.external_url;
    if (url) {
        window.open(url, '_blank');
    }
}

// Handle card click
function handleCardClick(itemId) {
    const item = favorites.find(fav => fav.id === itemId);
    if (!item) return;
    
    // Show detail modal
    showDetailModal(item);
}

// Show detail modal
function showDetailModal(item) {
    const modal = document.getElementById('detailModal');
    if (!modal) return;
    
    // Update modal content
    document.getElementById('detailTitle').textContent = item.title;
    document.getElementById('detailModule').textContent = item.module;
    document.getElementById('detailCategory').textContent = item.categories?.name || 'Sin categoría';
    document.getElementById('detailDate').textContent = formatDate(item.created_at);
    document.getElementById('detailDescription').textContent = item.description || 'Sin descripción';
    document.getElementById('detailAuthor').textContent = item.profiles?.full_name || 'Anónimo';
    
    // Update tags
    const tagsContainer = document.getElementById('detailTags');
    const tags = item.tags || [];
    tagsContainer.innerHTML = tags.map(tag => `<span class="detail-tag">${escapeHtml(tag)}</span>`).join('');
    
    // Update download button
    const downloadBtn = document.getElementById('downloadBtn');
    const url = item.file_url || item.external_url;
    if (url) {
        downloadBtn.style.display = 'flex';
        downloadBtn.innerHTML = item.module === 'biblioteca' ? 
            '<span>🔗</span><span>Ver recurso externo</span>' : 
            '<span>⬇️</span><span>Descargar</span>';
        downloadBtn.onclick = () => window.open(url, '_blank');
    } else {
        downloadBtn.style.display = 'none';
    }
    
    // Setup favorite button (show as active)
    setupFavoriteButton(item.id, true);
    
    // Show modal
    window.modalManager.openModal('detailModal');
}

// Setup favorite button in detail modal
async function setupFavoriteButton(itemId, isActive) {
    const favoriteBtn = document.getElementById('favoriteBtn');
    if (!favoriteBtn) return;
    
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            favoriteBtn.style.display = 'none';
            return;
        }
        
        favoriteBtn.style.display = 'flex';
        
        if (isActive) {
            favoriteBtn.classList.add('active');
            favoriteBtn.innerHTML = '<span>❤️</span><span>Quitar de favoritos</span>';
        } else {
            favoriteBtn.classList.remove('active');
            favoriteBtn.innerHTML = '<span>🤍</span><span>Agregar a favoritos</span>';
        }
        
        // Add click handler
        favoriteBtn.onclick = async () => {
            try {
                favoriteBtn.disabled = true;
                
                const favorited = await supabaseUtils.toggleFavorite(userProfile.id, itemId);
                
                if (favorited) {
                    favoriteBtn.classList.add('active');
                    favoriteBtn.innerHTML = '<span>❤️</span><span>Quitar de favoritos</span>';
                    window.toastManager.show('Agregado a favoritos', 'success');
                } else {
                    favoriteBtn.classList.remove('active');
                    favoriteBtn.innerHTML = '<span>🤍</span><span>Agregar a favoritos</span>';
                    window.toastManager.show('Eliminado de favoritos', 'info');
                    
                    // If we're in favorites module and removed the item, reload
                    if (getCurrentModule() === 'favoritos') {
                        setTimeout(() => {
                            loadFavorites();
                        }, 500);
                    }
                }
                
            } catch (error) {
                console.error('Error toggling favorite:', error);
                window.toastManager.show('Error al actualizar favoritos', 'error');
            } finally {
                favoriteBtn.disabled = false;
            }
        };
        
    } catch (error) {
        console.error('Error setting up favorite button:', error);
        favoriteBtn.style.display = 'none';
    }
}

// Show auth required state
function showAuthRequired() {
    if (contentGrid) {
        contentGrid.innerHTML = `
            <div class="auth-required">
                <div class="auth-required-icon">🔒</div>
                <h3>Inicio de sesión requerido</h3>
                <p>Debes iniciar sesión para ver tus favoritos.</p>
                <button class="btn btn-primary" onclick="location.href='index.html'">
                    Iniciar Sesión
                </button>
            </div>
        `;
    }
}

// Update statistics
function updateStats() {
    if (contentCount) {
        let count = favorites.length;
        if (currentModule !== 'all') {
            count = favorites.filter(fav => fav.module === currentModule).length;
        }
        contentCount.textContent = count;
    }
}

// Show error message
function showError(message) {
    if (contentGrid) {
        contentGrid.innerHTML = `
            <div class="error-state">
                <h3>Error</h3>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">Recargar</button>
            </div>
        `;
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Get current module from router
function getCurrentModule() {
    // This would come from the router module
    return window.location.hash.slice(1) || 'repositorio';
}

// Navigation helper
function navigateToRepositorio() {
    if (window.router) {
        window.router.navigateToModule('repositorio');
    } else {
        window.location.hash = 'repositorio';
    }
}

// Add styles for favorites-specific elements
if (!document.querySelector('#favorites-styles')) {
    const style = document.createElement('style');
    style.id = 'favorites-styles';
    style.textContent = `
        .favorites-tabs {
            display: flex;
            gap: 0.5rem;
            margin-bottom: 2rem;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 1rem;
        }
        
        .favorites-tabs .tab-btn {
            background: none;
            border: none;
            color: var(--text-secondary);
            padding: 0.75rem 1.5rem;
            font-size: 0.9rem;
            font-weight: 500;
            cursor: pointer;
            border-radius: var(--radius-md) var(--radius-md) 0 0;
            transition: all 0.2s ease;
            border-bottom: 2px solid transparent;
        }
        
        .favorites-tabs .tab-btn:hover {
            color: var(--text-primary);
            background-color: var(--bg-tertiary);
        }
        
        .favorites-tabs .tab-btn.active {
            color: var(--accent-primary);
            border-bottom-color: var(--accent-primary);
        }
        
        .auth-required {
            text-align: center;
            padding: 4rem 2rem;
            color: var(--text-muted);
        }
        
        .auth-required-icon {
            font-size: 3rem;
            margin-bottom: 1rem;
            opacity: 0.5;
        }
        
        .auth-required h3 {
            color: var(--text-secondary);
            margin-bottom: 1rem;
        }
        
        .auth-required p {
            margin-bottom: 2rem;
        }
    `;
    document.head.appendChild(style);
}

// Cleanup function
export function cleanup() {
    // Remove event listeners and clean up
    console.log('Cleaning up favoritos module...');
}
