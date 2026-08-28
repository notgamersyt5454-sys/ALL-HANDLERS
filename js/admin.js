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
    
    firebase.auth().onAuthStateChanged(function(user) {
        console.log('Auth state changed:', user ? 'Logged in' : 'Logged out');
        if (user) {
            currentUser = user;
            showDashboard(user);
        } else {
            showLogin();
        }
    });
    
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        loginUser();
    });
    
    document.getElementById('logoutBtn').addEventListener('click', function() {
        logoutUser();
    });
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            const section = this.dataset.section;
            showSection(section);
        });
    });
    
    document.getElementById('addLaptopForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addLaptop();
    });
    
    document.getElementById('editLaptopForm').addEventListener('submit', function(e) {
        e.preventDefault();
        updateLaptop();
    });
});

// ========================================
// AUTHENTICATION
// ========================================

function loginUser() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginBtn');
    const errorEl = document.getElementById('loginError');
    const successEl = document.getElementById('loginSuccess');
    
    errorEl.style.display = 'none';
    successEl.style.display = 'none';
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
    
    firebase.auth().signInWithEmailAndPassword(email, password)
        .then(function() {
            successEl.textContent = '✅ Login successful! Redirecting...';
            successEl.style.display = 'block';
            btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
            btn.disabled = false;
        })
        .catch(function(error) {
            errorEl.textContent = '❌ ' + error.message;
            errorEl.style.display = 'block';
            btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
            btn.disabled = false;
        });
}

function logoutUser() {
    firebase.auth().signOut().then(function() {
        showLogin();
    }).catch(function(error) {
        alert('Error logging out: ' + error.message);
    });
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

function loadDashboardStats() {
    const db = firebase.firestore();
    
    db.collection('laptops').get().then(snapshot => {
        document.getElementById('totalLaptops').textContent = snapshot.size;
        
        let featured = 0;
        let available = 0;
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.featured) featured++;
            if (data.available !== false) available++;
        });
        
        document.getElementById('featuredLaptops').textContent = featured;
        document.getElementById('availableLaptops').textContent = available;
    }).catch(function(error) {
        console.error('Error loading stats:', error);
    });
    
    db.collection('queries').get().then(snapshot => {
        document.getElementById('totalQueries').textContent = snapshot.size;
    }).catch(function(error) {
        console.error('Error loading queries:', error);
    });
}

// ========================================
// LAPTOP MANAGEMENT
// ========================================

function loadLaptops() {
    const container = document.getElementById('laptopsTableContainer');
    const db = firebase.firestore();
    
    container.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading laptops...</p>
        </div>
    `;
    
    db.collection('laptops').orderBy('createdAt', 'desc').onSnapshot(function(snapshot) {
        console.log('Laptops loaded:', snapshot.size);
        
        if (snapshot.empty) {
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
        
        allLaptops = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            const id = doc.id;
            allLaptops.push({ id, ...data });
            
            const price = data.price ? Number(data.price).toLocaleString() : '0';
            const available = data.available !== false;
            
            html += `
                <tr>
                    <td>
                        <div class="laptop-thumb">
                            ${data.imageUrl ? `<img src="${data.imageUrl}" alt="${data.name}">` : '<i class="fas fa-laptop"></i>'}
                        </div>
                    </td>
                    <td><strong>${data.name || 'Unnamed'}</strong></td>
                    <td>Rs. ${price}</td>
                    <td>
                        <span class="badge ${available ? 'badge-success' : 'badge-danger'}">
                            ${available ? '✅ Available' : '❌ Out of Stock'}
                        </span>
                    </td>
                    <td>
                        <span class="badge ${data.featured ? 'badge-warning' : 'badge-info'}">
                            ${data.featured ? '⭐ Featured' : 'Standard'}
                        </span>
                    </td>
                    <td>
                        <div class="actions">
                            <button class="edit-btn" onclick="showEditModal('${id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="delete-btn" onclick="deleteLaptop('${id}')">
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
    }, function(error) {
        console.error('Error loading laptops:', error);
        container.innerHTML = `
            <div class="empty-state error">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading laptops: ${error.message}</p>
            </div>
        `;
    });
}

// ========================================
// ADD LAPTOP - URL Only
// ========================================

function addLaptop() {
    const db = firebase.firestore();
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
    
    const data = {
        name: name,
        price: price,
        description: description,
        available: available,
        featured: featured,
        imageUrl: imageUrl || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    db.collection('laptops').add(data)
        .then(function() {
            alert('✅ Laptop added successfully!');
            document.getElementById('addLaptopForm').reset();
            btn.innerHTML = '<i class="fas fa-save"></i> Add Laptop';
            btn.disabled = false;
            showSection('laptops');
        })
        .catch(function(error) {
            alert('❌ Error adding laptop: ' + error.message);
            btn.innerHTML = '<i class="fas fa-save"></i> Add Laptop';
            btn.disabled = false;
        });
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
    document.getElementById('editImageUrl').value = laptop.imageUrl || '';
    document.getElementById('editAvailable').value = laptop.available !== false ? 'true' : 'false';
    document.getElementById('editFeatured').value = laptop.featured ? 'true' : 'false';
    
    document.getElementById('editModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function updateLaptop() {
    const db = firebase.firestore();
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
        data.imageUrl = imageUrl;
    }
    
    if (!data.name || !data.price || !data.description) {
        alert('Please fill in all required fields.');
        return;
    }
    
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    db.collection('laptops').doc(id).update(data)
        .then(function() {
            alert('✅ Laptop updated successfully!');
            closeEditModal();
            btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
            btn.disabled = false;
        })
        .catch(function(error) {
            alert('❌ Error updating laptop: ' + error.message);
            btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
            btn.disabled = false;
        });
}

// ========================================
// DELETE LAPTOP
// ========================================

function deleteLaptop(id) {
    const laptop = allLaptops.find(l => l.id === id);
    if (!laptop) return;
    
    if (confirm(`Are you sure you want to delete "${laptop.name}"? This action cannot be undone.`)) {
        const db = firebase.firestore();
        
        db.collection('laptops').doc(id).delete()
            .then(function() {
                alert('✅ Laptop deleted successfully!');
            })
            .catch(function(error) {
                alert('❌ Error deleting laptop: ' + error.message);
            });
    }
}

// ========================================
// CUSTOMER QUERIES
// ========================================

function loadQueries() {
    const container = document.getElementById('queriesTableContainer');
    const db = firebase.firestore();
    
    container.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading queries...</p>
        </div>
    `;
    
    db.collection('queries').orderBy('createdAt', 'desc').onSnapshot(function(snapshot) {
        console.log('Queries loaded:', snapshot.size);
        
        if (snapshot.empty) {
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
        
        snapshot.forEach(doc => {
            const data = doc.data();
            const id = doc.id;
            
            const date = data.createdAt ? new Date(data.createdAt.toDate()).toLocaleDateString() : 'N/A';
            const status = data.status || 'new';
            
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
                    <td><strong>${data.name || 'Unknown'}</strong></td>
                    <td>${data.email || 'N/A'}</td>
                    <td>${data.subject || 'No subject'}</td>
                    <td>
                        <span class="badge ${statusBadge}">${statusLabel}</span>
                    </td>
                    <td>${date}</td>
                    <td>
                        <div class="actions">
                            <button class="edit-btn" onclick="showQueryDetail('${id}')">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button class="delete-btn" onclick="deleteQuery('${id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    });
}

function showQueryDetail(id) {
    const db = firebase.firestore();
    currentQueryId = id;
    
    db.collection('queries').doc(id).get().then(function(doc) {
        if (doc.exists) {
            const data = doc.data();
            
            document.getElementById('queryDetailName').textContent = data.name || 'Unknown';
            document.getElementById('queryDetailEmail').textContent = data.email || 'N/A';
            document.getElementById('queryDetailSubject').textContent = data.subject || 'No subject';
            document.getElementById('queryDetailMessage').textContent = data.message || 'No message';
            
            const status = data.status || 'new';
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
            
            const date = data.createdAt ? new Date(data.createdAt.toDate()).toLocaleString() : 'N/A';
            document.getElementById('queryDetailDate').textContent = '📅 ' + date;
            
            const readBtn = document.getElementById('queryModalReadBtn');
            if (status === 'new') {
                readBtn.style.display = 'inline-block';
                readBtn.innerHTML = '<i class="fas fa-check"></i> Mark as Read';
            } else {
                readBtn.style.display = 'none';
            }
            
            document.getElementById('queryModal').classList.add('active');
        }
    }).catch(function(error) {
        alert('Error loading query: ' + error.message);
    });
}

function closeQueryModal() {
    document.getElementById('queryModal').classList.remove('active');
    currentQueryId = null;
}

function markQueryReadFromModal() {
    if (!currentQueryId) return;
    
    const db = firebase.firestore();
    db.collection('queries').doc(currentQueryId).update({
        status: 'read'
    }).then(function() {
        alert('✅ Query marked as read!');
        closeQueryModal();
    }).catch(function(error) {
        alert('❌ Error: ' + error.message);
    });
}

function deleteQuery(id) {
    if (confirm('Are you sure you want to delete this query?')) {
        const db = firebase.firestore();
        db.collection('queries').doc(id).delete()
            .then(function() {
                alert('✅ Query deleted successfully!');
            })
            .catch(function(error) {
                alert('❌ Error: ' + error.message);
            });
    }
}