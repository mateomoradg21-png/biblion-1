import { supabaseUtils, handleSupabaseError } from './supabase-client.js';
import { getUserProfile } from './auth.js';
import { ModalManager } from './ui.js';

// Module state
let contentItems = [];
let categories = [];
let currentFilters = {
    status: 'pendiente',
    module: ''
};
let currentSort = 'created_at-desc';
let stats = {
    pending: 0,
    approved: 0,
    rejected: 0
};

// DOM elements
let tableBody;
let contentCount;
let emptyState;
let sortSelect;
let pendingCount;
let approvedCount;
let rejectedCount;

// Initialize moderacion module
export async function init() {
    console.log('Initializing moderacion module...');
    
    // Get DOM elements
    tableBody = document.getElementById('tableBody');
    contentCount = document.getElementById('contentCount');
    emptyState = document.getElementById('emptyState');
    sortSelect = document.getElementById('sortSelect');
    pendingCount = document.getElementById('pendingCount');
    approvedCount = document.getElementById('approvedCount');
    rejectedCount = document.getElementById('rejectedCount');
    
    // Setup event listeners
    setupEventListeners();
    
    // Load data
    await loadData();
    
    // Setup moderation modal
    setupModerationModal();
}

// Setup event listeners
function setupEventListeners() {
    // Filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', () => handleFilterClick(chip));
    });
    
    // Sort select
    if (sortSelect) {
        sortSelect.addEventListener('change', handleSortChange);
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

// Handle sort change
function handleSortChange(e) {
    currentSort = e.target.value;
    renderContent();
}

// Load all data
async function loadData() {
    try {
        // Load categories
        await loadCategories();
        
        // Load content
        await loadContent();
        
        // Load stats
        await loadStats();
        
    } catch (error) {
        console.error('Error loading data:', error);
        showError('Error al cargar los datos');
    }
}

// Load categories
async function loadCategories() {
    try {
        categories = await supabaseUtils.getCategories();
    } catch (error) {
        console.error('Error loading categories:', error);
        throw error;
    }
}

// Load content
async function loadContent() {
    if (!tableBody) return;
    
    try {
        // Show loading state
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="loading-row">
                    <div class="loading-state">
                        <div class="spinner"></div>
                        <p>Cargando contenido...</p>
                    </div>
                </td>
            </tr>
        `;
        
        // Build filters
        const filters = { ...currentFilters };
        
        // Remove empty filters
        Object.keys(filters).forEach(key => {
            if (filters[key] === '') {
                delete filters[key];
            }
        });
        
        // Load content items (moderators can see all content)
        contentItems = await supabaseUtils.getContentItems(filters);
        
        // Render content
        renderContent();
        
        // Update stats
        updateStats();
        
    } catch (error) {
        console.error('Error loading content:', error);
        showError('Error al cargar el contenido');
    }
}

// Load statistics
async function loadStats() {
    try {
        // Get counts for each status
        const [pendingData, approvedData, rejectedData] = await Promise.all([
            supabaseUtils.getContentItems({ status: 'pendiente' }),
            supabaseUtils.getContentItems({ status: 'aprobado' }),
            supabaseUtils.getContentItems({ status: 'rechazado' })
        ]);
        
        stats = {
            pending: pendingData.length,
            approved: approvedData.length,
            rejected: rejectedData.length
        };
        
        updateStatsDisplay();
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Update stats display
function updateStatsDisplay() {
    if (pendingCount) pendingCount.textContent = stats.pending;
    if (approvedCount) approvedCount.textContent = stats.approved;
    if (rejectedCount) rejectedCount.textContent = stats.rejected;
}

// Render content
function renderContent() {
    if (!tableBody) return;
    
    // Sort items
    sortContentItems();
    
    if (contentItems.length === 0) {
        tableBody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }
    
    if (emptyState) emptyState.style.display = 'none';
    
    tableBody.innerHTML = contentItems.map(item => createTableRow(item)).join('');
    
    // Add event listeners to action buttons
    addActionListeners();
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

// Create table row HTML
function createTableRow(item) {
    const category = categories.find(cat => cat.id === item.category_id);
    const statusClass = getStatusClass(item.status);
    const statusText = getStatusText(item.status);
    
    return `
        <tr data-id="${item.id}">
            <td class="title-cell">
                <div class="title-content">
                    <strong>${escapeHtml(item.title)}</strong>
                    ${item.description ? `<div class="title-description">${escapeHtml(truncateText(item.description, 100))}</div>` : ''}
                </div>
            </td>
            <td class="module-cell">
                <span class="module-badge module-${item.module}">${getModuleDisplayName(item.module)}</span>
            </td>
            <td class="category-cell">${category?.name || 'Sin categoría'}</td>
            <td class="author-cell">${escapeHtml(item.profiles?.full_name || 'Anónimo')}</td>
            <td class="date-cell">${formatDate(item.created_at)}</td>
            <td class="status-cell">
                <span class="status-badge ${statusClass}">${statusText}</span>
            </td>
            <td class="actions-cell">
                <div class="action-buttons">
                    <button class="btn btn-sm btn-ghost view-btn" data-id="${item.id}" title="Ver detalles">
                        <span>👁️</span>
                    </button>
                    ${item.status === 'pendiente' ? `
                        <button class="btn btn-sm btn-success approve-btn" data-id="${item.id}" title="Aprobar">
                            <span>✅</span>
                        </button>
                        <button class="btn btn-sm btn-danger reject-btn" data-id="${item.id}" title="Rechazar">
                            <span>❌</span>
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `;
}

// Get status class
function getStatusClass(status) {
    const statusClasses = {
        'pendiente': 'pending',
        'aprobado': 'approved',
        'rechazado': 'rejected'
    };
    
    return statusClasses[status] || status;
}

// Get status text
function getStatusText(status) {
    const statusTexts = {
        'pendiente': 'Pendiente',
        'aprobado': 'Aprobado',
        'rechazado': 'Rechazado'
    };
    
    return statusTexts[status] || status;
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

// Add action listeners
function addActionListeners() {
    // View buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            handleViewClick(btn.dataset.id);
        });
    });
    
    // Approve buttons
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            handleApproveClick(btn.dataset.id);
        });
    });
    
    // Reject buttons
    document.querySelectorAll('.reject-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            handleRejectClick(btn.dataset.id);
        });
    });
}

// Handle view click
function handleViewClick(itemId) {
    const item = contentItems.find(i => i.id === itemId);
    if (!item) return;
    
    showModerationModal(item);
}

// Handle approve click
async function handleApproveClick(itemId) {
    const item = contentItems.find(i => i.id === itemId);
    if (!item) return;
    
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            window.toastManager.show('Debes iniciar sesión para moderar contenido', 'warning');
            return;
        }
        
        // Show confirmation
        const confirmed = confirm(`¿Estás seguro de aprobar "${item.title}"?`);
        if (!confirmed) return;
        
        // Moderate content
        await supabaseUtils.moderateContent(itemId, userProfile.id, 'aprobado');
        
        // Show success
        window.toastManager.show('Contenido aprobado exitosamente', 'success');
        
        // Reload data
        await loadData();
        
    } catch (error) {
        console.error('Error approving content:', error);
        window.toastManager.show('Error al aprobar contenido', 'error');
    }
}

// Handle reject click
function handleRejectClick(itemId) {
    const item = contentItems.find(i => i.id === itemId);
    if (!item) return;
    
    showModerationModal(item, 'reject');
}

// Setup moderation modal
function setupModerationModal() {
    const modal = document.getElementById('moderationModal');
    const closeBtn = document.getElementById('closeModerationModal');
    const cancelBtn = document.getElementById('cancelModeration');
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    
    if (!modal) return;
    
    // Close modal
    [closeBtn, cancelBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', () => {
                window.modalManager.closeModal(modal);
            });
        }
    });
    
    // Approve button
    if (approveBtn) {
        approveBtn.addEventListener('click', () => {
            handleModalApprove();
        });
    }
    
    // Reject button
    if (rejectBtn) {
        rejectBtn.addEventListener('click', () => {
            handleModalReject();
        });
    }
}

// Show moderation modal
function showModerationModal(item, action = 'view') {
    const modal = document.getElementById('moderationModal');
    if (!modal) return;
    
    // Update modal content
    document.getElementById('modalTitle').textContent = action === 'reject' ? 'Rechazar Contenido' : 'Revisar Contenido';
    document.getElementById('previewTitle').textContent = item.title;
    document.getElementById('previewModule').textContent = getModuleDisplayName(item.module);
    document.getElementById('previewCategory').textContent = item.categories?.name || 'Sin categoría';
    document.getElementById('previewAuthor').textContent = item.profiles?.full_name || 'Anónimo';
    document.getElementById('previewDescription').textContent = item.description || 'Sin descripción';
    
    // Update tags
    const tagsContainer = document.getElementById('previewTags');
    const tags = item.tags || [];
    tagsContainer.innerHTML = tags.map(tag => `<span class="detail-tag">${escapeHtml(tag)}</span>`).join('');
    
    // Update links
    const linksContainer = document.getElementById('previewLinks');
    const links = [];
    
    if (item.file_url) {
        links.push(`<a href="${item.file_url}" target="_blank" class="detail-link">📁 Ver archivo</a>`);
    }
    
    if (item.external_url) {
        links.push(`<a href="${item.external_url}" target="_blank" class="detail-link">🔗 Ver enlace externo</a>`);
    }
    
    linksContainer.innerHTML = links.length > 0 ? links.join('') : '<span class="no-links">No hay archivos o enlaces</span>';
    
    // Store current item
    modal.currentItem = item;
    modal.currentAction = action;
    
    // Update button visibility
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    const reasonField = document.getElementById('rejectionReason');
    
    if (action === 'reject') {
        approveBtn.style.display = 'none';
        rejectBtn.style.display = 'flex';
        reasonField.style.display = 'block';
        reasonField.focus();
    } else {
        approveBtn.style.display = item.status === 'pendiente' ? 'flex' : 'none';
        rejectBtn.style.display = item.status === 'pendiente' ? 'flex' : 'none';
        reasonField.style.display = 'none';
        reasonField.value = '';
    }
    
    // Show modal
    window.modalManager.openModal(modal);
}

// Handle modal approve
async function handleModalApprove() {
    const modal = document.getElementById('moderationModal');
    const item = modal.currentItem;
    
    if (!item) return;
    
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            window.toastManager.show('Debes iniciar sesión para moderar contenido', 'warning');
            return;
        }
        
        // Moderate content
        await supabaseUtils.moderateContent(item.id, userProfile.id, 'aprobado');
        
        // Show success
        window.toastManager.show('Contenido aprobado exitosamente', 'success');
        
        // Close modal
        window.modalManager.closeModal(modal);
        
        // Reload data
        await loadData();
        
    } catch (error) {
        console.error('Error approving content:', error);
        window.toastManager.show('Error al aprobar contenido', 'error');
    }
}

// Handle modal reject
async function handleModalReject() {
    const modal = document.getElementById('moderationModal');
    const item = modal.currentItem;
    const reasonField = document.getElementById('rejectionReason');
    
    if (!item) return;
    
    try {
        const userProfile = getUserProfile();
        if (!userProfile) {
            window.toastManager.show('Debes iniciar sesión para moderar contenido', 'warning');
            return;
        }
        
        const reason = reasonField.value.trim();
        
        // Moderate content
        await supabaseUtils.moderateContent(item.id, userProfile.id, 'rechazado', reason);
        
        // Show success
        window.toastManager.show('Contenido rechazado exitosamente', 'success');
        
        // Close modal
        window.modalManager.closeModal(modal);
        
        // Reload data
        await loadData();
        
    } catch (error) {
        console.error('Error rejecting content:', error);
        window.toastManager.show('Error al rechazar contenido', 'error');
    }
}

// Update statistics
function updateStats() {
    if (contentCount) {
        contentCount.textContent = contentItems.length;
    }
}

// Show error message
function showError(message) {
    if (tableBody) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="error-row">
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

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Add moderation-specific styles
if (!document.querySelector('#moderation-styles')) {
    const style = document.createElement('style');
    style.id = 'moderation-styles';
    style.textContent = `
        .moderation-stats {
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
        }
        
        .stat-number {
            font-size: 2rem;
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
        
        .moderation-table-container {
            background-color: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            overflow: hidden;
        }
        
        .moderation-table {
            width: 100%;
            border-collapse: collapse;
        }
        
        .moderation-table th {
            background-color: var(--bg-tertiary);
            padding: 1rem;
            text-align: left;
            font-weight: 600;
            color: var(--text-primary);
            border-bottom: 1px solid var(--border-color);
        }
        
        .moderation-table td {
            padding: 1rem;
            border-bottom: 1px solid var(--border-color);
            vertical-align: top;
        }
        
        .moderation-table tr:hover {
            background-color: var(--bg-tertiary);
        }
        
        .title-cell {
            max-width: 300px;
        }
        
        .title-content strong {
            display: block;
            margin-bottom: 0.25rem;
        }
        
        .title-description {
            font-size: 0.8rem;
            color: var(--text-muted);
        }
        
        .module-badge {
            padding: 0.25rem 0.75rem;
            border-radius: var(--radius-sm);
            font-size: 0.8rem;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .module-badge.module-repositorio {
            background-color: rgba(108, 99, 255, 0.2);
            color: var(--accent-primary);
        }
        
        .module-badge.module-conocimiento {
            background-color: rgba(56, 189, 248, 0.2);
            color: var(--accent-secondary);
        }
        
        .module-badge.module-biblioteca {
            background-color: rgba(16, 185, 129, 0.2);
            color: #10B981;
        }
        
        .status-badge {
            padding: 0.25rem 0.75rem;
            border-radius: var(--radius-sm);
            font-size: 0.8rem;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .status-badge.pending {
            background-color: rgba(245, 158, 11, 0.2);
            color: #F59E0B;
        }
        
        .status-badge.approved {
            background-color: rgba(16, 185, 129, 0.2);
            color: #10B981;
        }
        
        .status-badge.rejected {
            background-color: rgba(239, 68, 68, 0.2);
            color: #EF4444;
        }
        
        .action-buttons {
            display: flex;
            gap: 0.5rem;
        }
        
        .loading-row,
        .error-row {
            text-align: center;
            padding: 2rem;
        }
        
        .moderation-content {
            display: grid;
            grid-template-columns: 1fr;
            gap: 2rem;
        }
        
        .content-preview {
            background-color: var(--bg-tertiary);
            border-radius: var(--radius-md);
            padding: 1.5rem;
        }
        
        .preview-meta {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            margin-bottom: 1rem;
            color: var(--text-muted);
            font-size: 0.9rem;
        }
        
        .preview-description {
            margin-bottom: 1rem;
            line-height: 1.6;
        }
        
        .preview-tags {
            margin-bottom: 1rem;
        }
        
        .detail-link {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            color: var(--accent-primary);
            text-decoration: none;
            margin-right: 1rem;
            font-size: 0.9rem;
        }
        
        .detail-link:hover {
            color: var(--accent-secondary);
        }
        
        .no-links {
            color: var(--text-muted);
            font-style: italic;
            font-size: 0.9rem;
        }
        
        @media (max-width: 768px) {
            .moderation-table {
                font-size: 0.8rem;
            }
            
            .moderation-table th,
            .moderation-table td {
                padding: 0.5rem;
            }
            
            .title-cell {
                max-width: 200px;
            }
            
            .action-buttons {
                flex-direction: column;
                gap: 0.25rem;
            }
            
            .moderation-stats {
                grid-template-columns: 1fr;
            }
        }
    `;
    document.head.appendChild(style);
}

// Cleanup function
export function cleanup() {
    // Remove event listeners and clean up
    console.log('Cleaning up moderacion module...');
}
