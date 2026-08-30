// ========================================
// MAIN APPLICATION - ALL HANDLERS
// WITH SUPABASE REALTIME SUPPORT
// ========================================

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    console.log('ALL HANDLERS website loaded');
    
    // Initialize navigation toggle
    initNavigation();
    
    // Initialize FAQ accordion
    initFaq();
    
    // Load laptops from Supabase with Realtime
    loadLaptops();
});

// ========================================
// NAVIGATION
// ========================================
function initNavigation() {
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
        });
        
        // Close menu on link click (mobile)
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', function() {
                navMenu.classList.remove('active');
            });
        });
        
        // Close menu on outside click
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.navbar')) {
                navMenu.classList.remove('active');
            }
        });
    }
}

// ========================================
// FAQ ACCORDION
// ========================================
function initFaq() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', function() {
            const faqItem = this.parentElement;
            const isActive = faqItem.classList.contains('active');
            
            // Close all other FAQs
            document.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
            });
            
            // Toggle current FAQ
            if (!isActive) {
                faqItem.classList.add('active');
            }
        });
    });
}

// ========================================
// LOAD LAPTOPS WITH REALTIME
// ========================================

let laptopsChannel = null; // Store channel reference for cleanup

async function loadLaptops() {
    const grid = document.getElementById('laptopsGrid');
    
    if (!grid) return;
    
    // Check if Supabase is available
    if (typeof supabaseClient === 'undefined') {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-database"></i>
                <p>Supabase not configured. Please set up Supabase to load laptops.</p>
                <small>Make sure supabase-config.js has your credentials.</small>
            </div>
        `;
        return;
    }
    
    // Remove existing channel if any
    if (laptopsChannel) {
        await supabaseClient.removeChannel(laptopsChannel);
    }
    
    // Set up Realtime subscription
    laptopsChannel = supabaseClient
        .channel('laptops-changes')
        .on(
            'postgres_changes',
            {
                event: '*', // Listen to all events: INSERT, UPDATE, DELETE
                schema: 'public',
                table: 'laptops'
            },
            (payload) => {
                console.log('🔄 Realtime update received:', payload.eventType, payload.new || payload.old);
                // Refresh the laptops list when any change happens
                loadLaptopsData(grid);
            }
        )
        .subscribe((status) => {
            console.log('📡 Realtime subscription status:', status);
        });
    
    // Initial load
    await loadLaptopsData(grid);
}

// ========================================
// LOAD LAPTOPS DATA FROM SUPABASE
// ========================================

async function loadLaptopsData(grid) {
    if (!grid) {
        grid = document.getElementById('laptopsGrid');
        if (!grid) return;
    }
    
    try {
        // Get laptops from Supabase
        const { data: laptops, error } = await supabaseClient
            .from('laptops')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!laptops || laptops.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-laptop"></i>
                    <p>No laptops available yet. Check back soon!</p>
                    <small>Our collection is being updated regularly.</small>
                </div>
            `;
            // Dispatch event for stats
            const event = new CustomEvent('laptopsLoaded', { detail: 0 });
            document.dispatchEvent(event);
            return;
        }
        
        let html = '';
        laptops.forEach(laptop => {
            // Format price with commas
            const price = laptop.price ? Number(laptop.price).toLocaleString() : '0';
            
            // Determine badge
            let badgeHtml = '';
            if (laptop.featured) {
                badgeHtml = `<span class="laptop-badge featured">⭐ Featured</span>`;
            } else if (laptop.available === false) {
                badgeHtml = `<span class="laptop-badge unavailable">❌ Out of Stock</span>`;
            } else {
                badgeHtml = `<span class="laptop-badge new">🆕 New</span>`;
            }
            
            html += `
                <div class="laptop-card">
                    <div class="laptop-image">
                        ${laptop.image_url ? 
                            `<img src="${laptop.image_url}" alt="${laptop.name || 'Laptop'}" loading="lazy">` :
                            `<div class="laptop-icon"><i class="fas fa-laptop"></i></div>`
                        }
                        ${badgeHtml}
                    </div>
                    <div class="laptop-info">
                        <h3>${laptop.name || 'Unnamed Laptop'}</h3>
                        <p class="laptop-description">${laptop.description || 'No description available'}</p>
                        <div class="laptop-price">Rs. ${price}</div>
                        <div class="laptop-status ${laptop.available !== false ? 'available' : 'unavailable'}">
                            ${laptop.available !== false ? '✅ In Stock' : '❌ Out of Stock'}
                        </div>
                        <button class="btn-view-details" data-id="${laptop.id}">
                            View Details <i class="fas fa-arrow-right"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        grid.innerHTML = html;
        
        // Dispatch event for stats with count
        const event = new CustomEvent('laptopsLoaded', { detail: laptops.length });
        document.dispatchEvent(event);
        
        // Add event listeners to View Details buttons
        document.querySelectorAll('.btn-view-details').forEach(button => {
            button.addEventListener('click', function() {
                const laptopId = this.dataset.id;
                window.location.href = `laptop.html?id=${laptopId}`;
            });
        });
        
    } catch (error) {
        console.error('Error loading laptops:', error);
        grid.innerHTML = `
            <div class="empty-state error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Failed to load laptops.</p>
                <small>${error.message}</small>
            </div>
        `;
    }
}

// ========================================
// OPTIONAL: Manual Refresh Function
// ========================================

// You can call this from the browser console to manually refresh
function refreshLaptops() {
    const grid = document.getElementById('laptopsGrid');
    if (grid) {
        loadLaptopsData(grid);
        console.log('🔄 Manual refresh triggered');
    }
}

// ========================================
// CLEANUP ON PAGE UNLOAD
// ========================================

window.addEventListener('beforeunload', function() {
    if (laptopsChannel) {
        supabaseClient.removeChannel(laptopsChannel);
        console.log('🧹 Cleaned up Realtime subscription');
    }
});