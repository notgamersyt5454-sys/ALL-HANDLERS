// ========================================
// MAIN APPLICATION - ALL HANDLERS
// ========================================

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    console.log('ALL HANDLERS website loaded');
    
    // Initialize navigation toggle
    initNavigation();
    
    // Initialize FAQ accordion
    initFaq();
    
    // Load laptops from Firebase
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
// LAPTOP MANAGEMENT
// ========================================
function loadLaptops() {
    const grid = document.getElementById('laptopsGrid');
    
    if (!grid) return;
    
    // Check if Firebase is available
    if (typeof firebase === 'undefined' || !firebase.firestore) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-database"></i>
                <p>Firebase not configured. Please set up Firebase to load laptops.</p>
                <small>Make sure firebase-config.js has your API keys.</small>
            </div>
        `;
        return;
    }
    
    // Get laptops from Firestore
    const db = firebase.firestore();
    
    db.collection('laptops')
        .orderBy('createdAt', 'desc')
        .get()
        .then(snapshot => {
            if (snapshot.empty) {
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
            snapshot.forEach(doc => {
                const laptop = doc.data();
                const id = doc.id;
                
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
                            ${laptop.imageUrl ? 
                                `<img src="${laptop.imageUrl}" alt="${laptop.name || 'Laptop'}" loading="lazy">` :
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
                            <button class="btn-view-details" data-id="${id}">
                                View Details <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
            
            grid.innerHTML = html;
            
            // Dispatch event for stats with count
            const event = new CustomEvent('laptopsLoaded', { detail: snapshot.size });
            document.dispatchEvent(event);
            
            // Add event listeners to View Details buttons
            document.querySelectorAll('.btn-view-details').forEach(button => {
                button.addEventListener('click', function() {
                    const laptopId = this.dataset.id;
                    window.location.href = `laptop.html?id=${laptopId}`;
                });
            });
        })
        .catch(error => {
            console.error('Error loading laptops:', error);
            grid.innerHTML = `
                <div class="empty-state error">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>Failed to load laptops.</p>
                    <small>${error.message}</small>
                </div>
            `;
        });
}