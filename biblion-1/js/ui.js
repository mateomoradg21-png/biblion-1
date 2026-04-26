// UI utilities and global interactions

// Mobile menu toggle
export function initMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (mobileMenuToggle && sidebar) {
        mobileMenuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
        
        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }
}

// Modal management
export class ModalManager {
    constructor() {
        this.modals = new Map();
        this.init();
    }
    
    init() {
        // Setup modal close buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-close')) {
                this.closeModal(e.target.closest('.modal'));
            }
        });
        
        // Close modal on background click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target);
            }
        });
        
        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.modal[style*="block"]');
                if (openModal) {
                    this.closeModal(openModal);
                }
            }
        });
    }
    
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            
            // Focus first input
            const firstInput = modal.querySelector('input, textarea, select');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    }
    
    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    }
    
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            this.closeModal(modal);
        });
    }
}

// Toast notifications
export class ToastManager {
    constructor() {
        this.container = this.createContainer();
        this.toasts = new Map();
    }
    
    createContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 3000;
            pointer-events: none;
        `;
        document.body.appendChild(container);
        return container;
    }
    
    show(message, type = 'info', duration = 5000) {
        const toast = this.createToast(message, type);
        const toastId = Date.now();
        
        this.container.appendChild(toast);
        this.toasts.set(toastId, toast);
        
        // Animate in
        setTimeout(() => {
            toast.style.transform = 'translateX(0)';
            toast.style.opacity = '1';
        }, 10);
        
        // Auto remove
        if (duration > 0) {
            setTimeout(() => {
                this.remove(toastId);
            }, duration);
        }
        
        return toastId;
    }
    
    createToast(message, type) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const colors = {
            success: { bg: '#10B981', text: 'white' },
            error: { bg: '#EF4444', text: 'white' },
            warning: { bg: '#F59E0B', text: 'white' },
            info: { bg: '#6C63FF', text: 'white' }
        };
        
        const color = colors[type] || colors.info;
        
        toast.style.cssText = `
            background-color: ${color.bg};
            color: ${color.text};
            padding: 1rem 1.5rem;
            border-radius: 8px;
            margin-bottom: 1rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            transform: translateX(100%);
            opacity: 0;
            transition: all 0.3s ease;
            pointer-events: auto;
            cursor: pointer;
            max-width: 400px;
            font-size: 0.9rem;
            line-height: 1.4;
        `;
        
        toast.textContent = message;
        
        // Click to dismiss
        toast.addEventListener('click', () => {
            const toastId = Array.from(this.toasts.entries()).find(([id, el]) => el === toast)?.[0];
            if (toastId) this.remove(toastId);
        });
        
        return toast;
    }
    
    remove(toastId) {
        const toast = this.toasts.get(toastId);
        if (toast) {
            toast.style.transform = 'translateX(100%)';
            toast.style.opacity = '0';
            
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
                this.toasts.delete(toastId);
            }, 300);
        }
    }
    
    clear() {
        this.toasts.forEach((_, toastId) => this.remove(toastId));
    }
}

// Form utilities
export class FormManager {
    constructor(form) {
        this.form = form;
        this.submitButton = form.querySelector('button[type="submit"]');
        this.originalButtonText = this.submitButton?.querySelector('.btn-text')?.textContent;
    }
    
    setLoading(loading) {
        if (!this.submitButton) return;
        
        const btnText = this.submitButton.querySelector('.btn-text');
        const btnLoader = this.submitButton.querySelector('.btn-loader');
        
        this.submitButton.disabled = loading;
        
        if (loading) {
            if (btnText) btnText.style.display = 'none';
            if (btnLoader) btnLoader.style.display = 'inline';
        } else {
            if (btnText) btnText.style.display = 'inline';
            if (btnLoader) btnLoader.style.display = 'none';
        }
    }
    
    reset() {
        this.form.reset();
        this.setLoading(false);
    }
    
    getFormData() {
        const formData = new FormData(this.form);
        const data = {};
        
        for (let [key, value] of formData.entries()) {
            // Handle checkboxes
            if (this.form.querySelector(`[name="${key}"][type="checkbox"]`)) {
                data[key] = this.form.querySelector(`[name="${key}"]`).checked;
            } else {
                data[key] = value;
            }
        }
        
        return data;
    }
    
    validate() {
        const errors = [];
        const requiredFields = this.form.querySelectorAll('[required]');
        
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                errors.push(`El campo "${field.previousElementSibling?.textContent || field.name}" es requerido.`);
                field.classList.add('error');
            } else {
                field.classList.remove('error');
            }
        });
        
        // Email validation
        const emailField = this.form.querySelector('[type="email"]');
        if (emailField && emailField.value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(emailField.value)) {
                errors.push('El email no es válido.');
                emailField.classList.add('error');
            } else {
                emailField.classList.remove('error');
            }
        }
        
        // Password validation
        const passwordField = this.form.querySelector('[type="password"]');
        if (passwordField && passwordField.value && passwordField.value.length < 6) {
            errors.push('La contraseña debe tener al menos 6 caracteres.');
            passwordField.classList.add('error');
        } else {
            passwordField?.classList.remove('error');
        }
        
        return errors;
    }
    
    showErrors(errors) {
        // Clear previous errors
        this.clearErrors();
        
        // Show new errors
        errors.forEach(error => {
            const errorElement = document.createElement('div');
            errorElement.className = 'form-error';
            errorElement.textContent = error;
            errorElement.style.cssText = `
                color: #EF4444;
                font-size: 0.8rem;
                margin-top: 0.25rem;
            `;
            
            // Add after first invalid field
            const firstInvalid = this.form.querySelector('.error');
            if (firstInvalid) {
                firstInvalid.parentNode.insertBefore(errorElement, firstInvalid.nextSibling);
            }
        });
    }
    
    clearErrors() {
        this.form.querySelectorAll('.form-error').forEach(error => error.remove());
        this.form.querySelectorAll('.error').forEach(field => field.classList.remove('error'));
    }
}

// File upload utilities
export class FileUploadManager {
    constructor(input, options = {}) {
        this.input = input;
        this.options = {
            maxSize: 10 * 1024 * 1024, // 10MB
            allowedTypes: ['image/jpeg', 'image/png', 'application/pdf', 'text/plain'],
            ...options
        };
        
        this.setupEvents();
    }
    
    setupEvents() {
        this.input.addEventListener('change', (e) => this.handleFileSelect(e));
        this.input.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.input.addEventListener('drop', (e) => this.handleDrop(e));
    }
    
    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.validateFile(file);
        }
    }
    
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.input.files = files;
            this.validateFile(files[0]);
        }
    }
    
    validateFile(file) {
        const errors = [];
        
        if (file.size > this.options.maxSize) {
            errors.push(`El archivo es demasiado grande. Máximo ${this.formatFileSize(this.options.maxSize)}`);
        }
        
        if (!this.options.allowedTypes.includes(file.type)) {
            errors.push('Tipo de archivo no permitido.');
        }
        
        if (errors.length > 0) {
            this.showError(errors.join(' '));
            this.input.value = '';
        } else {
            this.showSuccess(`Archivo seleccionado: ${file.name} (${this.formatFileSize(file.size)})`);
        }
    }
    
    showError(message) {
        // Create or update error message
        let errorElement = this.input.parentNode.querySelector('.file-error');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'file-error';
            errorElement.style.cssText = `
                color: #EF4444;
                font-size: 0.8rem;
                margin-top: 0.5rem;
            `;
            this.input.parentNode.appendChild(errorElement);
        }
        errorElement.textContent = message;
    }
    
    showSuccess(message) {
        // Create or update success message
        let successElement = this.input.parentNode.querySelector('.file-success');
        if (!successElement) {
            successElement = document.createElement('div');
            successElement.className = 'file-success';
            successElement.style.cssText = `
                color: #10B981;
                font-size: 0.8rem;
                margin-top: 0.5rem;
            `;
            this.input.parentNode.appendChild(successElement);
        }
        successElement.textContent = message;
    }
    
    clearMessages() {
        const errorElement = this.input.parentNode.querySelector('.file-error');
        const successElement = this.input.parentNode.querySelector('.file-success');
        
        if (errorElement) errorElement.remove();
        if (successElement) successElement.remove();
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    getFile() {
        return this.input.files[0] || null;
    }
}

// Search utilities
export class SearchManager {
    constructor(input, resultsContainer, options = {}) {
        this.input = input;
        this.resultsContainer = resultsContainer;
        this.options = {
            minQueryLength: 3,
            debounceMs: 300,
            ...options
        };
        
        this.debounceTimer = null;
        this.setupEvents();
    }
    
    setupEvents() {
        this.input.addEventListener('input', (e) => this.handleInput(e));
        this.input.addEventListener('focus', () => this.showResults());
        this.input.addEventListener('blur', () => {
            setTimeout(() => this.hideResults(), 200);
        });
        
        // Close on escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideResults();
            }
        });
        
        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!this.input.contains(e.target) && !this.resultsContainer.contains(e.target)) {
                this.hideResults();
            }
        });
    }
    
    handleInput(e) {
        const query = e.target.value.trim();
        
        clearTimeout(this.debounceTimer);
        
        if (query.length < this.options.minQueryLength) {
            this.hideResults();
            return;
        }
        
        this.debounceTimer = setTimeout(() => {
            this.search(query);
        }, this.options.debounceMs);
    }
    
    async search(query) {
        try {
            const results = await this.options.onSearch(query);
            this.displayResults(results, query);
        } catch (error) {
            console.error('Search error:', error);
            this.displayError('Error en la búsqueda');
        }
    }
    
    displayResults(results, query) {
        if (!results || results.length === 0) {
            this.displayEmpty(query);
            return;
        }
        
        const html = results.map(result => this.renderResult(result, query)).join('');
        this.resultsContainer.innerHTML = html;
        this.showResults();
    }
    
    renderResult(result, query) {
        const title = this.highlightMatch(result.title, query);
        const description = this.highlightMatch(result.description || '', query);
        
        return `
            <div class="search-result-item" data-id="${result.id}" data-module="${result.module}">
                <div class="search-result-title">${title}</div>
                <div class="search-result-description">${description}</div>
                <div class="search-result-meta">
                    <span class="search-result-module">${result.module}</span>
                    <span>•</span>
                    <span>${result.category || 'Sin categoría'}</span>
                    <span>•</span>
                    <span>${this.formatDate(result.created_at)}</span>
                </div>
            </div>
        `;
    }
    
    highlightMatch(text, query) {
        if (!text || !query) return text;
        
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    }
    
    displayEmpty(query) {
        this.resultsContainer.innerHTML = `
            <div class="search-empty">
                <p>No se encontraron resultados para "${query}"</p>
            </div>
        `;
        this.showResults();
    }
    
    displayError(message) {
        this.resultsContainer.innerHTML = `
            <div class="search-error">
                <p>${message}</p>
            </div>
        `;
        this.showResults();
    }
    
    showResults() {
        this.resultsContainer.style.display = 'block';
    }
    
    hideResults() {
        this.resultsContainer.style.display = 'none';
    }
    
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        
        if (days === 0) return 'Hoy';
        if (days === 1) return 'Ayer';
        if (days < 7) return `Hace ${days} días`;
        if (days < 30) return `Hace ${Math.floor(days / 7)} semanas`;
        if (days < 365) return `Hace ${Math.floor(days / 30)} meses`;
        return `Hace ${Math.floor(days / 365)} años`;
    }
}

// Initialize global UI components
export function initUI() {
    // Initialize mobile menu
    initMobileMenu();
    
    // Create global instances
    window.modalManager = new ModalManager();
    window.toastManager = new ToastManager();
    
    // Add global styles for toasts
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            mark {
                background-color: rgba(108, 99, 255, 0.3);
                color: inherit;
                padding: 0;
                border-radius: 2px;
            }
            
            .form-error {
                animation: shake 0.3s ease-in-out;
            }
            
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); }
                75% { transform: translateX(5px); }
            }
            
            .search-empty,
            .search-error {
                padding: 1rem;
                text-align: center;
                color: var(--text-muted);
                font-size: 0.9rem;
            }
        `;
        document.head.appendChild(style);
    }
}

// Utility functions
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

export function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

export function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Initialize UI when DOM is ready
document.addEventListener('DOMContentLoaded', initUI);
