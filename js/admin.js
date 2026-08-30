// ========================================
// ADMIN DASHBOARD - ALL HANDLERS
// ========================================

let currentUser = null;
let allLaptops = [];
let currentQueryId = null;

// ========================================
// DOM READY
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin dashboard loaded');
    
    // Check session
    checkSession();
    
    // Login form
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        loginUser();
    });
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', function() {
        logoutUser();
    });
    
    // Sidebar navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const section = this.dataset.section;
            showSection(section);
        });
    });
    
    // Add laptop form
    document.getElementById('addLaptopForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addLaptop();
    });
    
    // Edit laptop form
    document.getElementById('editLaptopForm').addEventListener('submit', function(e) {
        e.preventDefault();
        updateLaptop();
    });
});

// ========================================
// SESSION CHECK
// ========================================

async function checkSession() {
    try {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error) throw error;
        
        if (session) {
            currentUser = session.user;
            showDashboard(session.user);
        } else {
            showLogin();
        }
    } catch (error) {
        console.error('Session error:', error);
        showLogin();
    }
}

// ========================================
// AUTHENTICATION
// ========================================

async function loginUser() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginBtn');
    const errorEl = document.getElementById('loginError');
    const successEl = document.getElementById('loginSuccess');
    
    errorEl.style.display = 'none';
    successEl.style.display = 'none';
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
    
    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });
        
        if (error) throw error;
        
        successEl.textContent = '✅ Login successful! Redirecting...';
        successEl.style.display = 'block';
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
        btn.disabled = false;
        
        currentUser = data.user;
        showDashboard(data.user);
        
    } catch (error) {
        errorEl.textContent = '❌ ' + error.message;
        errorEl.style.display = 'block';
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
        btn.disabled = false;
    }
}

async function logoutUser() {
    try {
        await supabaseClient.auth.signOut();
        showLogin();
    } catch (error) {
        alert('Error logging out: ' + error.message);
    }
}

function showLogin() {
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('dashboardContainer').style.display = 'none';
}

function showDashboard(user) {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('dashboardContainer').style.display = 'block';
    document.getElementById('adminEmail').textContent = user.email;
    currentUser = user;
    
    loadDashboardStats();
    loadLaptops();
    loadQueries();
}

// ========================================
// NAVIGATION
// ========================================

function showSection(section) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.section === section) {
            item.classList.add('active');
        }
    });
    
    document.querySelectorAll('.section').forEach(s => {
        s.classList.remove('active');
    });
    const target = document.getElementById('section-' + section);
    if (target) {
        target.classList.add('active');
    }
}

function showAddSection() {
    showSection('add');
}

// ========================================
// DASHBOARD STATS
// ========================================

async function loadDashboardStats() {
    try {
        // Count laptops
        const { count: totalCount, error: laptopError } = await supabaseClient
            .from('laptops')
            .select('*', { count: 'exact', head: true });
        
        if (!laptopError) {
            document.getElementById('totalLaptops').textContent = totalCount || 0;
        }
        
        // Count featured
        const { count: featuredCount } = await supabaseClient
            .from('laptops')
            .select('*', { count: 'exact', head: true })
            .eq('featured', true);
        
        if (!laptopError) {
            document.getElementById('featuredLaptops').textContent = featuredCount || 0;
        }
        
        // Count available
        const { count: availableCount } = await supabaseClient
            .from('laptops')
            .select('*', { count: 'exact', head: true })
            .eq('available', true);
        
        if (!laptopError) {
            document.getElementById('availableLaptops').textContent = availableCount || 0;
        }
        
        // Count queries
        const { count: queryCount } = await supabaseClient
            .from('queries')
            .select('*', { count: 'exact', head: true });
        
        document.getElementById('totalQueries').textContent = queryCount || 0;
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// ========================================
// LAPTOP MANAGEMENT
// ========================================

async function loadLaptops() {
    const container = document.getElementById('laptopsTableContainer');
    
    container.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading laptops...</p>
        </div>
    `;
    
    try {
        const { data: laptops, error } = await supabaseClient
            .from('laptops')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!laptops || laptops.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-laptop"></i>
                    <p>No laptops added yet.</p>
                    <small>Click "Add Laptop" to get started.</small>
                </div>
            `;
            return;
        }
        
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Featured</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        allLaptops = laptops;
        laptops.forEach(laptop => {
            const price = laptop.price ? Number(laptop.price).toLocaleString() : '0';
            const available = laptop.available !== false;
            
            html += `
                <tr>
                    <td>
                        <div class="laptop-thumb">
                            ${laptop.image_url ? `<img src="${laptop.image_url}" alt="${laptop.name}">` : '<i class="fas fa-laptop"></i>'}
                        </div>
                    </td>
                    <td><strong>${laptop.name || 'Unnamed'}</strong></td>
                    <td>Rs. ${price}</td>
                    <td>
                        <span class="badge ${available ? 'badge-success' : 'badge-danger'}">
                            ${available ? '✅ Available' : '❌ Out of Stock'}
                        </span>
                    </td>
                    <td>
                        <span class="badge ${laptop.featured ? 'badge-warning' : 'badge-info'}">
                            ${laptop.featured ? '⭐ Featured' : 'Standard'}
                        </span>
                    </td>
                    <td>
                        <div class="actions">
                            <button class="edit-btn" onclick="showEditModal('${laptop.id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="delete-btn" onclick="deleteLaptop('${laptop.id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
        loadDashboardStats();
        
    } catch (error) {
        console.error('Error loading laptops:', error);
        container.innerHTML = `
            <div class="empty-state error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading laptops: ${error.message}</p>
            </div>
        `;
    }
}

// ========================================
// ADD LAPTOP
// ========================================

async function addLaptop() {
    const btn = document.getElementById('addBtn');
    
    const name = document.getElementById('addName').value.trim();
    const price = parseFloat(document.getElementById('addPrice').value);
    const description = document.getElementById('addDescription').value.trim();
    const available = document.getElementById('addAvailable').value === 'true';
    const featured = document.getElementById('addFeatured').value === 'true';
    const imageUrl = document.getElementById('addImageUrl').value.trim();
    
    if (!name || !price || !description) {
        alert('Please fill in all required fields.');
        return;
    }
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
    
    try {
        const { data, error } = await supabaseClient
            .from('laptops')
            .insert([{
                name: name,
                price: price,
                description: description,
                available: available,
                featured: featured,
                image_url: imageUrl || ''
            }])
            .select();
        
        if (error) throw error;
        
        alert('✅ Laptop added successfully!');
        document.getElementById('addLaptopForm').reset();
        btn.innerHTML = '<i class="fas fa-save"></i> Add Laptop';
        btn.disabled = false;
        showSection('laptops');
        
    } catch (error) {
        alert('❌ Error adding laptop: ' + error.message);
        btn.innerHTML = '<i class="fas fa-save"></i> Add Laptop';
        btn.disabled = false;
    }
}

// ========================================
// EDIT LAPTOP
// ========================================

function showEditModal(id) {
    const laptop = allLaptops.find(l => l.id === id);
    if (!laptop) return;
    
    document.getElementById('editId').value = id;
    document.getElementById('editName').value = laptop.name || '';
    document.getElementById('editPrice').value = laptop.price || '';
    document.getElementById('editDescription').value = laptop.description || '';
    document.getElementById('editImageUrl').value = laptop.image_url || '';
    document.getElementById('editAvailable').value = laptop.available !== false ? 'true' : 'false';
    document.getElementById('editFeatured').value = laptop.featured ? 'true' : 'false';
    
    document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

async function updateLaptop() {
    const id = document.getElementById('editId').value;
    const btn = document.querySelector('#editLaptopForm button[type="submit"]');
    
    const data = {
        name: document.getElementById('editName').value.trim(),
        price: parseFloat(document.getElementById('editPrice').value),
        description: document.getElementById('editDescription').value.trim(),
        available: document.getElementById('editAvailable').value === 'true',
        featured: document.getElementById('editFeatured').value === 'true'
    };
    
    const imageUrl = document.getElementById('editImageUrl').value.trim();
    if (imageUrl) {
        data.image_url = imageUrl;
    }
    
    if (!data.name || !data.price || !data.description) {
        alert('Please fill in all required fields.');
        return;
    }
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    try {
        const { error } = await supabaseClient
            .from('laptops')
            .update(data)
            .eq('id', id);
        
        if (error) throw error;
        
        alert('✅ Laptop updated successfully!');
        closeEditModal();
        btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
        btn.disabled = false;
        
    } catch (error) {
        alert('❌ Error updating laptop: ' + error.message);
        btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
        btn.disabled = false;
    }
}

// ========================================
// DELETE LAPTOP
// ========================================

async function deleteLaptop(id) {
    const laptop = allLaptops.find(l => l.id === id);
    if (!laptop) return;
    
    if (confirm(`Are you sure you want to delete "${laptop.name}"? This action cannot be undone.`)) {
        try {
            const { error } = await supabaseClient
                .from('laptops')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
            
            alert('✅ Laptop deleted successfully!');
            
        } catch (error) {
            alert('❌ Error deleting laptop: ' + error.message);
        }
    }
}

// ========================================
// CUSTOMER QUERIES
// ========================================

async function loadQueries() {
    const container = document.getElementById('queriesTableContainer');
    
    container.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading queries...</p>
        </div>
    `;
    
    try {
        const { data: queries, error } = await supabaseClient
            .from('queries')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!queries || queries.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-envelope"></i>
                    <p>No customer queries yet.</p>
                </div>
            `;
            return;
        }
        
        let html = `
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Subject</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        queries.forEach(query => {
            const date = query.created_at ? new Date(query.created_at).toLocaleDateString() : 'N/A';
            const status = query.status || 'new';
            
            let statusBadge = '';
            let statusLabel = '';
            if (status === 'new') { 
                statusBadge = 'badge-warning'; 
                statusLabel = '🟡 NEW'; 
            } else if (status === 'read') { 
                statusBadge = 'badge-info'; 
                statusLabel = '🔵 READ'; 
            } else if (status === 'replied') { 
                statusBadge = 'badge-success'; 
                statusLabel = '✅ REPLIED'; 
            } else { 
                statusBadge = 'badge-danger'; 
                statusLabel = '❌ CLOSED'; 
            }
            
            html += `
                <tr>
                    <td><strong>${query.name || 'Unknown'}</strong></td>
                    <td>${query.email || 'N/A'}</td>
                    <td>${query.subject || 'No subject'}</td>
                    <td>
                        <span class="badge ${statusBadge}">${statusLabel}</span>
                    </td>
                    <td>${date}</td>
                    <td>
                        <div class="actions">
                            <button class="edit-btn" onclick="showQueryDetail('${query.id}')">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="delete-btn" onclick="deleteQuery('${query.id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading queries:', error);
        container.innerHTML = `
            <div class="empty-state error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading queries: ${error.message}</p>
            </div>
        `;
    }
}

// ========================================
// QUERY DETAIL MODAL
// ========================================

async function showQueryDetail(id) {
    try {
        const { data: query, error } = await supabaseClient
            .from('queries')
            .select('*')
            .eq('id', id)
            .single();
        
        if (error) throw error;
        
        document.getElementById('queryDetailName').textContent = query.name || 'Unknown';
        document.getElementById('queryDetailEmail').textContent = query.email || 'N/A';
        document.getElementById('queryDetailSubject').textContent = query.subject || 'No subject';
        document.getElementById('queryDetailMessage').textContent = query.message || 'No message';
        
        const status = query.status || 'new';
        let statusHtml = '';
        if (status === 'new') { 
            statusHtml = '<span class="badge badge-warning">🟡 NEW</span>'; 
        } else if (status === 'read') { 
            statusHtml = '<span class="badge badge-info">🔵 READ</span>'; 
        } else if (status === 'replied') { 
            statusHtml = '<span class="badge badge-success">✅ REPLIED</span>'; 
        } else { 
            statusHtml = '<span class="badge badge-danger">❌ CLOSED</span>'; 
        }
        document.getElementById('queryDetailStatus').innerHTML = statusHtml;
        
        const date = query.created_at ? new Date(query.created_at).toLocaleString() : 'N/A';
        document.getElementById('queryDetailDate').textContent = '📅 ' + date;
        
        const readBtn = document.getElementById('queryModalReadBtn');
        if (status === 'new') {
            readBtn.style.display = 'inline-block';
            readBtn.innerHTML = '<i class="fas fa-check"></i> Mark as Read';
        } else {
            readBtn.style.display = 'none';
        }
        
        currentQueryId = id;
        document.getElementById('queryModal').classList.add('active');
        
    } catch (error) {
        alert('Error loading query: ' + error.message);
    }
}

function closeQueryModal() {
    document.getElementById('queryModal').classList.remove('active');
    currentQueryId = null;
}

async function markQueryReadFromModal() {
    if (!currentQueryId) return;
    
    try {
        const { error } = await supabaseClient
            .from('queries')
            .update({ status: 'read' })
            .eq('id', currentQueryId);
        
        if (error) throw error;
        
        alert('✅ Query marked as read!');
        closeQueryModal();
        
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function deleteQuery(id) {
    if (confirm('Are you sure you want to delete this query?')) {
        try {
            const { error } = await supabaseClient
                .from('queries')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
            
            alert('✅ Query deleted successfully!');
            
        } catch (error) {
            alert('❌ Error: ' + error.message);
        }
    }
}