import { supabaseUtils, handleSupabaseError } from './supabase-client.js';
import { getUserProfile } from './auth.js';
import { ModalManager, FormManager } from './ui.js';

// Module state
let contentItems = [];
let categories = [];
let currentFilters = {
    category_id: ''
};
let currentSort = 'created_at-desc';

// DOM elements
let contentGrid;
let contentCount;
let emptyState;
let sortSelect;

// Initialize biblioteca module
export async function init() {
    console.log('Initializing biblioteca module...');
    
    // Get DOM elements
    contentGrid = document.getElementById('contentGrid');
    contentCount = document.getElementById('contentCount');
    emptyState = document.getElementById('emptyState');
    sortSelect = document.getElementById('sortSelect');
    
    // Setup event listeners
    setupEventListeners();
    
    // Load data
    await loadData();
    
    // Setup upload modal
    setupUploadModal();
}

// Setup event listeners
function setupEventListeners() {
    // Filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', () => handleFilterClick(chip));
    });
    
    // Clear filters
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }
    
    // Sort select
    if (sortSelect) {
        sortSelect.addEventListener('change', handleSortChange);
    }
    
    // Empty state upload button
    const emptyUploadBtn = document.getElementById('emptyUploadBtn');
    if (emptyUploadBtn) {
        emptyUploadBtn.addEventListener('click', () => {
            window.modalManager.openModal('uploadModal');
        });
    }
}

// Handle filter click
function handleFilterClick(chip) {
    const filterType = chip.dataset.filter;
    const filterValue = chip.dataset.value;
    
    // Update active state
    document.querySelectorAll(`.filter-chip[data-filter="${filterType}"]`).forEach(c => {
        c.classList.remove('active');
    });
    chip.classList.add('active');
    
    // Update filters
    currentFilters[filterType] = filterValue;
    
    // Reload content
    loadContent();
}

// Clear all filters
function clearFilters() {
    currentFilters = {
        category_id: ''
    };
    
    // Reset filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
        if (chip.dataset.value === '') {
            chip.classList.add('active');
        }
    });
    
    loadContent();
}

// Handle sort change
function handleSortChange(e) {
    currentSort = e.target.value;
    loadContent();
}

// Load all data
async function loadData() {
    try {
        // Load categories
        await loadCategories();
        
        // Load content
        await loadContent();
        
    } catch (error) {
        console.error('Error loading data:', error);
        showError('Error al cargar los datos');
    }
}

// Load categories
async function loadCategories() {
    try {
        categories = await supabaseUtils.getCategories('biblioteca');
        
        // Populate category filters
        const categoryFilters = document.getElementById('categoryFilters');
        if (categoryFilters) {
            categoryFilters.innerHTML = `
                <button class="filter-chip active" data-filter="category_id" data-value="">Todas</button>
                ${categories.map(cat => `
                    <button class="filter-chip" data-filter="category_id" data-value="${cat.id}">${cat.name}</button>
                `).join('')}
            `;
            
            // Add event listeners to new chips
            categoryFilters.querySelectorAll('.filter-chip').forEach(chip => {
                chip.addEventListener('click', () => handleFilterClick(chip));
            });
        }
        
        // Populate upload modal categories
        const uploadCategory = document.getElementById('uploadCategory');
        if (uploadCategory) {
            uploadCategory.innerHTML = '<option value="">Seleccionar...</option>' + 
                categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
        }
        
    } catch (error) {
        console.error('Error loading categories:', error);
        throw error;
    }
}

// Load content
async function loadContent() {
    if (!contentGrid) return;
    
    try {
        // Show loading state
        contentGrid.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Cargando contenido...</p>
            </div>
        `;
        
        // Build filters
        const filters = {
            module: 'biblioteca',
            status: 'aprobado',
            ...currentFilters
        };
        
        // Remove empty filters
        Object.keys(filters).forEach(key => {
            if (filters[key] === '') {
                delete filters[key];
            }
        });
        
        // Load content items
        contentItems = await supabaseUtils.getContentItems(filters);
        
        // Sort items
        sortContentItems();
        
        // Render content
        renderContent();
        
        // Update stats
        updateStats();
        
    } catch (error) {
        console.error('Error loading content:', error);
        showError('Error al cargar el contenido');
    }
}

// Sort content items
function sortContentItems() {
    const [field, direction] = currentSort.split('-');
    
    contentItems.sort((a, b) => {
        let aValue = a[field];
        let bValue = b[field];
        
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

// Render content
function renderContent() {
    if (!contentGrid) return;
    
    if (contentItems.length === 0) {
        contentGrid.style.display = 'none';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }
    
    contentGrid.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';
    
    contentGrid.innerHTML = contentItems.map(item => createContentCard(item)).join('');
    
    // Add event listeners to cards
    addCardEventListeners();
}

// Create content card HTML
function createContentCard(item) {
    const category = categories.find(cat => cat.id === item.category_id);
    const tags = item.tags || [];
    
    // Generate cover image placeholder based on category
    const coverImage = generateCoverImage(category?.name);
    
    return `
        <div class="card" data-id="${item.id}">
            <div class="card-cover">
                <img src="${coverImage}" alt="${escapeHtml(item.title)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="card-cover-placeholder" style="display: none;">
                    <span>${getCategoryIcon(category?.name)}</span>
                </div>
            </div>
            
            <div class="card-header">
                <div>
                    <h3 class="card-title">${escapeHtml(item.title)}</h3>
                    <div class="card-subtitle">${category?.name || 'Sin categoría'}</div>
                </div>
            </div>
            
            <div class="card-description">
                ${item.description ? escapeHtml(truncateText(item.description, 120)) : 'Sin descripción'}
            </div>
            
            <div class="card-meta">
                ${tags.map(tag => `<span class="card-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
            
            <div class="card-footer">
                <div class="card-author">
                    <span>👤</span>
                    <span>${escapeHtml(item.profiles?.full_name || 'Anónimo')}</span>
                </div>
                <div class="card-actions">
                    <button class="card-action-btn favorite-btn" data-id="${item.id}" title="Agregar a favoritos">
                        <span>❤️</span>
                    </button>
                    ${item.external_url ? `
                        <button class="card-action-btn download-btn" data-id="${item.id}" title="Ver recurso externo">
                            <span>🔗</span>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

// Generate cover image URL
function generateCoverImage(category) {
    const categoryImages = {
        'Ficción': 'https://picsum.photos/seed/fiction/300/400',
        'No Ficción': 'https://picsum.photos/seed/nonfiction/300/400',
        'Técnico': 'https://picsum.photos/seed/technical/300/400',
        'Artículo': 'https://picsum.photos/seed/article/300/400',
        'Ensayo': 'https://picsum.photos/seed/essay/300/400',
        'Recurso Web': 'https://picsum.photos/seed/webresource/300/400'
    };
    
    return categoryImages[category] || 'https://picsum.photos/seed/default/300/400';
}

// Get category icon
function getCategoryIcon(category) {
    const categoryIcons = {
        'Ficción': '📚',
        'No Ficción': '📖',
        'Técnico': '🔧',
        'Artículo': '📄',
        'Ensayo': '📝',
        'Recurso Web': '🌐'
    };
    
    return categoryIcons[category] || '📚';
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
    
    // Download buttons (external links)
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

// Handle favorite click
async function handleFavoriteClick(itemId, button) {
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            window.toastManager.show('Debes iniciar sesión para agregar favoritos', 'warning');
            return;
        }
        
        button.disabled = true;
        
        const isFavorited = await supabaseUtils.toggleFavorite(userProfile.id, itemId);
        
        // Update button state
        if (isFavorited) {
            button.classList.add('active');
            window.toastManager.show('Agregado a favoritos', 'success');
        } else {
            button.classList.remove('active');
            window.toastManager.show('Eliminado de favoritos', 'info');
        }
        
    } catch (error) {
        console.error('Error toggling favorite:', error);
        window.toastManager.show('Error al actualizar favoritos', 'error');
    } finally {
        button.disabled = false;
    }
}

// Handle download click (external link)
function handleDownloadClick(itemId) {
    const item = contentItems.find(i => i.id === itemId);
    if (!item) return;
    
    const url = item.external_url;
    if (url) {
        window.open(url, '_blank');
    }
}

// Handle card click
function handleCardClick(itemId) {
    const item = contentItems.find(i => i.id === itemId);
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
    const url = item.external_url;
    if (url) {
        downloadBtn.style.display = 'flex';
        downloadBtn.innerHTML = '<span>🔗</span><span>Ver recurso externo</span>';
        downloadBtn.onclick = () => window.open(url, '_blank');
    } else {
        downloadBtn.style.display = 'none';
    }
    
    // Setup favorite button
    setupFavoriteButton(item.id);
    
    // Show modal
    window.modalManager.openModal('detailModal');
}

// Setup favorite button in detail modal
async function setupFavoriteButton(itemId) {
    const favoriteBtn = document.getElementById('favoriteBtn');
    if (!favoriteBtn) return;
    
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            favoriteBtn.style.display = 'none';
            return;
        }
        
        favoriteBtn.style.display = 'flex';
        
        // Check if already favorited
        const isFavorited = await supabaseUtils.isFavorited(userProfile.id, itemId);
        
        if (isFavorited) {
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

// Setup upload modal
function setupUploadModal() {
    const uploadModal = document.getElementById('uploadModal');
    const uploadForm = document.getElementById('uploadForm');
    const moduleSelect = document.getElementById('uploadModule');
    const contentTypeRadios = document.querySelectorAll('input[name="contentType"]');
    
    if (!uploadModal || !uploadForm) return;
    
    const formManager = new FormManager(uploadForm);
    
    // Set default module to biblioteca
    if (moduleSelect) {
        moduleSelect.value = 'biblioteca';
        updateUploadFormForModule('biblioteca');
    }
    
    // Module change handler
    if (moduleSelect) {
        moduleSelect.addEventListener('change', (e) => {
            const module = e.target.value;
            updateUploadFormForModule(module);
        });
    }
    
    // Content type change handler
    contentTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const contentType = e.target.value;
            updateContentTypeFields(contentType);
        });
    });
    
    // Form submission
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            const errors = formManager.validate();
            if (errors.length > 0) {
                formManager.showErrors(errors);
                return;
            }
            
            formManager.setLoading(true);
            
            const formData = formManager.getFormData();
            await handleUpload(formData);
            
            // Success
            window.toastManager.show('Recurso agregado exitosamente', 'success');
            window.modalManager.closeModal(uploadModal);
            formManager.reset();
            
            // Reload content
            await loadContent();
            
        } catch (error) {
            console.error('Upload error:', error);
            window.toastManager.show(handleSupabaseError(error), 'error');
        } finally {
            formManager.setLoading(false);
        }
    });
    
    // Cancel button
    const cancelUpload = document.getElementById('cancelUpload');
    if (cancelUpload) {
        cancelUpload.addEventListener('click', () => {
            window.modalManager.closeModal(uploadModal);
            formManager.reset();
        });
    }
    
    // Close button
    const closeUploadModal = document.getElementById('closeUploadModal');
    if (closeUploadModal) {
        closeUploadModal.addEventListener('click', () => {
            window.modalManager.closeModal(uploadModal);
            formManager.reset();
        });
    }
}

// Update upload form for module
function updateUploadFormForModule(module) {
    const repositorioFields = document.getElementById('repositorioFields');
    const subjectField = document.getElementById('subjectField');
    
    if (module === 'repositorio') {
        repositorioFields.style.display = 'grid';
        subjectField.style.display = 'none';
    } else {
        repositorioFields.style.display = 'none';
        subjectField.style.display = 'block';
    }
    
    // For biblioteca, default to URL upload
    const urlRadio = document.querySelector('input[name="contentType"][value="url"]');
    const fileRadio = document.querySelector('input[name="contentType"][value="file"]');
    
    if (module === 'biblioteca' && urlRadio) {
        urlRadio.checked = true;
        updateContentTypeFields('url');
    }
    
    // Update categories
    updateCategoriesForModule(module);
}

// Update categories for module
async function updateCategoriesForModule(module) {
    const categorySelect = document.getElementById('uploadCategory');
    if (!categorySelect) return;
    
    try {
        const cats = await supabaseUtils.getCategories(module);
        categorySelect.innerHTML = '<option value="">Seleccionar...</option>' + 
            cats.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Update content type fields
function updateContentTypeFields(contentType) {
    const fileUploadGroup = document.getElementById('fileUploadGroup');
    const urlUploadGroup = document.getElementById('urlUploadGroup');
    
    if (contentType === 'file') {
        fileUploadGroup.style.display = 'block';
        urlUploadGroup.style.display = 'none';
    } else {
        fileUploadGroup.style.display = 'none';
        urlUploadGroup.style.display = 'block';
    }
}

// Handle upload
async function handleUpload(formData) {
    const userProfile = getUserProfile();
    if (!userProfile) {
        throw new Error('Debes iniciar sesión para subir contenido');
    }
    
    // Prepare content item data
    const contentData = {
        title: formData.uploadTitle,
        description: formData.uploadDescription || '',
        module: formData.uploadModule,
        category_id: parseInt(formData.uploadCategory),
        author_id: userProfile.id,
        tags: formData.uploadTags ? formData.uploadTags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
        status: 'pendiente'
    };
    
    // Add module-specific fields
    if (formData.uploadModule === 'repositorio') {
        contentData.year = formData.uploadYear || null;
        contentData.subject = formData.uploadSubject || null;
    } else {
        contentData.subject = formData.uploadSubjectGeneral || null;
    }
    
    // Handle file or URL
    const contentType = formData.contentType;
    
    if (contentType === 'file') {
        const fileInput = document.getElementById('uploadFile');
        const file = fileInput.files[0];
        
        if (file) {
            // Upload file to storage
            const fileName = `${Date.now()}-${file.name}`;
            const bucket = formData.uploadModule === 'repositorio' ? 'repositorio' : 'conocimiento';
            
            await supabaseUtils.uploadFile(bucket, file, fileName);
            
            // Get public URL
            const { publicUrl } = supabaseUtils.getPublicUrl(bucket, fileName);
            contentData.file_url = publicUrl;
        }
    } else {
        contentData.external_url = formData.uploadUrl || null;
    }
    
    // Create content item
    await supabaseUtils.createContentItem(contentData);
}

// Update statistics
function updateStats() {
    if (contentCount) {
        contentCount.textContent = contentItems.length;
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

// Cleanup function
export function cleanup() {
    // Remove event listeners and clean up
    console.log('Cleaning up biblioteca module...');
}
