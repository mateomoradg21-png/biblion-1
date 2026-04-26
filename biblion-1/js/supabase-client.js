import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Supabase configuration
const SUPABASE_URL = 'https://dfuwfyqhlxnskxrgcvrc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmdXdmeXFobHhuc2t4cmdjdnJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1NTMwODUsImV4cCI6MjA5MjEyOTA4NX0.VmBqx2pdPJa4UUYuzw6Lf01nh7uzFFHVKJ-CC2Hkfok';

// Create Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Utility functions for common operations
export const supabaseUtils = {
    // Auth helpers
    async getCurrentUser() {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error;
        return user;
    },

    async getCurrentSession() {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        return session;
    },

    async getUserProfile(userId) {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        
        if (error) throw error;
        return data;
    },

    async updateUserProfile(userId, updates) {
        const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    // Content helpers
    async getContentItems(filters = {}) {
        let query = supabase
            .from('content_items')
            .select(`
                *,
                categories(name, type),
                profiles(full_name),
                favorites(user_id)
            `);

        // Apply filters
        if (filters.module) {
            query = query.eq('module', filters.module);
        }
        
        if (filters.category_id) {
            query = query.eq('category_id', filters.category_id);
        }
        
        if (filters.year) {
            query = query.eq('year', filters.year);
        }
        
        if (filters.subject) {
            query = query.ilike('subject', `%${filters.subject}%`);
        }
        
        if (filters.status) {
            query = query.eq('status', filters.status);
        }
        
        if (filters.author_id) {
            query = query.eq('author_id', filters.author_id);
        }
        
        if (filters.search) {
            query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,tags.cs.{${filters.search}}`);
        }
        
        if (filters.is_featured !== undefined) {
            query = query.eq('is_featured', filters.is_featured);
        }

        // Ordering
        query = query.order('created_at', { ascending: false });

        const { data, error } = await query;
        if (error) throw error;
        return data;
    },

    async getContentItem(id) {
        const { data, error } = await supabase
            .from('content_items')
            .select(`
                *,
                categories(name, type),
                profiles(full_name)
            `)
            .eq('id', id)
            .single();
        
        if (error) throw error;
        return data;
    },

    async createContentItem(item) {
        const { data, error } = await supabase
            .from('content_items')
            .insert(item)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    async updateContentItem(id, updates) {
        const { data, error } = await supabase
            .from('content_items')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    async deleteContentItem(id) {
        const { error } = await supabase
            .from('content_items')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        return true;
    },

    // Categories helpers
    async getCategories(type = null) {
        let query = supabase
            .from('categories')
            .select('*')
            .order('name');
        
        if (type) {
            query = query.eq('type', type);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return data;
    },

    // Favorites helpers
    async getFavorites(userId) {
        const { data, error } = await supabase
            .from('favorites')
            .select(`
                *,
                content_items(
                    *,
                    categories(name, type),
                    profiles(full_name)
                )
            `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data;
    },

    async toggleFavorite(userId, itemId) {
        // Check if already favorited
        const { data: existing } = await supabase
            .from('favorites')
            .select('*')
            .eq('user_id', userId)
            .eq('item_id', itemId)
            .single();
        
        if (existing) {
            // Remove favorite
            const { error } = await supabase
                .from('favorites')
                .delete()
                .eq('user_id', userId)
                .eq('item_id', itemId);
            
            if (error) throw error;
            return false;
        } else {
            // Add favorite
            const { error } = await supabase
                .from('favorites')
                .insert({ user_id: userId, item_id: itemId });
            
            if (error) throw error;
            return true;
        }
    },

    async isFavorited(userId, itemId) {
        const { data, error } = await supabase
            .from('favorites')
            .select('*')
            .eq('user_id', userId)
            .eq('item_id', itemId)
            .single();
        
        if (error && error.code === 'PGRST116') {
            return false; // No rows found
        }
        if (error) throw error;
        return !!data;
    },

    // Notifications helpers
    async getNotifications(userId, unreadOnly = false) {
        let query = supabase
            .from('notifications')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        
        if (unreadOnly) {
            query = query.eq('read', false);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return data;
    },

    async markNotificationAsRead(notificationId) {
        const { error } = await supabase
            .from('notifications')
            .update({ read: true })
            .eq('id', notificationId);
        
        if (error) throw error;
        return true;
    },

    async markAllNotificationsAsRead(userId) {
        const { error } = await supabase
            .from('notifications')
            .update({ read: true })
            .eq('user_id', userId)
            .eq('read', false);
        
        if (error) throw error;
        return true;
    },

    async createNotification(notification) {
        const { data, error } = await supabase
            .from('notifications')
            .insert(notification)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    async getUnreadNotificationsCount(userId) {
        const { count, error } = await supabase
            .from('notifications')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('read', false);
        
        if (error) throw error;
        return count || 0;
    },

    // Moderation helpers
    async getPendingContent() {
        const { data, error } = await supabase
            .from('content_items')
            .select(`
                *,
                categories(name, type),
                profiles(full_name)
            `)
            .eq('status', 'pendiente')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data;
    },

    async moderateContent(itemId, moderatorId, action, reason = null) {
        // Update content status
        const { data: content, error: contentError } = await supabase
            .from('content_items')
            .update({ 
                status: action === 'aprobado' ? 'aprobado' : 'rechazado',
                updated_at: new Date().toISOString()
            })
            .eq('id', itemId)
            .select()
            .single();
        
        if (contentError) throw contentError;

        // Create moderation log entry
        const { error: logError } = await supabase
            .from('moderation_log')
            .insert({
                item_id: itemId,
                moderator_id: moderatorId,
                action: action,
                reason: reason
            });
        
        if (logError) throw logError;

        // Create notification for content author
        const { error: notifError } = await supabase
            .from('notifications')
            .insert({
                user_id: content.author_id,
                title: `Contenido ${action === 'aprobado' ? 'aprobado' : 'rechazado'}`,
                message: `Tu contenido "${content.title}" ha sido ${action === 'aprobado' ? 'aprobado' : 'rechazado'}${reason ? ` por la siguiente razón: ${reason}` : ''}.`
            });
        
        if (notifError) throw notifError;

        return content;
    },

    // Admin helpers
    async getAllUsers() {
        const { data, error } = await supabase
            .from('profiles')
            .select(`
                *,
                auth.users(email, created_at)
            `)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data;
    },

    async updateUserRole(userId, role) {
        const { data, error } = await supabase
            .from('profiles')
            .update({ role })
            .eq('id', userId)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    },

    async getStats() {
        const [
            { count: totalUsers },
            { count: totalContent },
            { count: pendingContent },
            { count: repositorioContent },
            { count: conocimientoContent },
            { count: bibliotecaContent }
        ] = await Promise.all([
            supabase.from('profiles').select('*', { count: 'exact', head: true }),
            supabase.from('content_items').select('*', { count: 'exact', head: true }),
            supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('status', 'pendiente'),
            supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('module', 'repositorio'),
            supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('module', 'conocimiento'),
            supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('module', 'biblioteca')
        ]);

        return {
            totalUsers: totalUsers || 0,
            totalContent: totalContent || 0,
            pendingContent: pendingContent || 0,
            repositorioContent: repositorioContent || 0,
            conocimientoContent: conocimientoContent || 0,
            bibliotecaContent: bibliotecaContent || 0
        };
    },

    // Storage helpers
    async uploadFile(bucket, file, path) {
        const { data, error } = await supabase.storage
            .from(bucket)
            .upload(path, file);
        
        if (error) throw error;
        return data;
    },

    async getPublicUrl(bucket, path) {
        const { data } = supabase.storage
            .from(bucket)
            .getPublicUrl(path);
        
        return data.publicUrl;
    },

    async deleteFile(bucket, path) {
        const { error } = await supabase.storage
            .from(bucket)
            .remove([path]);
        
        if (error) throw error;
        return true;
    }
};

// Error handling helper
export function handleSupabaseError(error) {
    console.error('Supabase error:', error);
    
    if (error.code === 'PGRST116') {
        return 'No se encontró el registro solicitado.';
    }
    
    if (error.code === 'PGRST301') {
        return 'No tienes permisos para realizar esta acción.';
    }
    
    if (error.code === '23505') {
        return 'Este registro ya existe.';
    }
    
    if (error.message.includes('JWT')) {
        return 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.';
    }
    
    return error.message || 'Ocurrió un error inesperado.';
}

// Export default for convenience
export default supabase;
