import { supabaseUtils } from './supabase-client.js';
import { SearchManager } from './ui.js';
import { navigateToModule } from './router.js';

// Search state
let searchManager;

// Initialize search functionality
export function initSearch() {
    const searchInput = document.getElementById('globalSearch');
    const searchResults = document.getElementById('searchResults');
    
    if (!searchInput || !searchResults) return;
    
    // Create search manager
    searchManager = new SearchManager(searchInput, searchResults, {
        minQueryLength: 3,
        debounceMs: 300,
        onSearch: performSearch
    });
    
    // Handle result clicks
    searchResults.addEventListener('click', (e) => {
        const resultItem = e.target.closest('.search-result-item');
        if (resultItem) {
            handleResultClick(resultItem);
        }
    });
}

// Perform search
async function performSearch(query) {
    try {
        const results = await supabaseUtils.getContentItems({
            search: query,
            status: 'aprobado'
        });
        
        return results.map(item => ({
            id: item.id,
            title: item.title,
            description: item.description || '',
            module: item.module,
            category: item.categories?.name || 'Sin categoría',
            created_at: item.created_at
        }));
        
    } catch (error) {
        console.error('Search error:', error);
        throw error;
    }
}

// Handle search result click
function handleResultClick(resultItem) {
    const itemId = resultItem.dataset.id;
    const module = resultItem.dataset.module;
    
    // Hide search results
    searchManager.hideResults();
    
    // Clear search input
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.value = '';
    }
    
    // Navigate to the module
    navigateToModule(module);
    
    // After navigation, highlight the item
    setTimeout(() => {
        highlightContentItem(itemId);
    }, 500);
}

// Highlight content item
function highlightContentItem(itemId) {
    const card = document.querySelector(`.card[data-id="${itemId}"]`);
    if (card) {
        // Scroll to card
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Add highlight effect
        card.classList.add('highlighted');
        
        // Remove highlight after 3 seconds
        setTimeout(() => {
            card.classList.remove('highlighted');
        }, 3000);
    }
}

// Add highlight styles
if (!document.querySelector('#search-highlight-styles')) {
    const style = document.createElement('style');
    style.id = 'search-highlight-styles';
    style.textContent = `
        .card.highlighted {
            border-color: var(--accent-primary) !important;
            box-shadow: 0 0 0 3px rgba(108, 99, 255, 0.3) !important;
            transform: translateY(-4px) !important;
        }
        
        .card.highlighted::after {
            content: '';
            position: absolute;
            top: -2px;
            left: -2px;
            right: -2px;
            bottom: -2px;
            border: 2px solid var(--accent-primary);
            border-radius: var(--radius-lg);
            animation: pulse 1.5s ease-in-out;
            pointer-events: none;
        }
        
        @keyframes pulse {
            0% {
                opacity: 1;
                transform: scale(1);
            }
            50% {
                opacity: 0.5;
                transform: scale(1.02);
            }
            100% {
                opacity: 0;
                transform: scale(1);
            }
        }
        
        .sort-select {
            background-color: var(--bg-tertiary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            color: var(--text-primary);
            padding: 0.5rem 1rem;
            font-size: 0.9rem;
            cursor: pointer;
        }
        
        .content-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 2rem;
            padding: 1rem 0;
            border-bottom: 1px solid var(--border-color);
        }
        
        .content-stats {
            color: var(--text-secondary);
            font-size: 0.9rem;
        }
        
        .content-actions {
            display: flex;
            align-items: center;
            gap: 1rem;
        }
    `;
    document.head.appendChild(style);
}

// Export search manager for other modules
export { searchManager };
