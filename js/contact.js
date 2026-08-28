// ========================================
// CONTACT PAGE - ALL HANDLERS
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('Contact page loaded');
    
    const form = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');
    const successDiv = document.getElementById('formSuccess');
    
    // Real-time validation on input
    document.getElementById('contactName').addEventListener('input', function() {
        validateField('name');
    });
    
    document.getElementById('contactEmail').addEventListener('input', function() {
        validateField('email');
    });
    
    document.getElementById('contactSubject').addEventListener('change', function() {
        validateField('subject');
    });
    
    document.getElementById('contactMessage').addEventListener('input', function() {
        validateField('message');
    });
    
    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // Validate all fields
        const isValid = validateAllFields();
        
        if (isValid) {
            submitForm();
        }
    });
    
    // ========================================
    // VALIDATION FUNCTIONS
    // ========================================
    
    function validateField(field) {
        let isValid = true;
        let value = '';
        
        switch(field) {
            case 'name':
                value = document.getElementById('contactName').value.trim();
                isValid = value.length >= 2;
                toggleError('nameGroup', !isValid);
                break;
                
            case 'email':
                value = document.getElementById('contactEmail').value.trim();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                isValid = emailRegex.test(value);
                toggleError('emailGroup', !isValid);
                break;
                
            case 'subject':
                value = document.getElementById('contactSubject').value;
                isValid = value !== '';
                toggleError('subjectGroup', !isValid);
                break;
                
            case 'message':
                value = document.getElementById('contactMessage').value.trim();
                isValid = value.length >= 10;
                toggleError('messageGroup', !isValid);
                break;
        }
        
        return isValid;
    }
    
    function validateAllFields() {
        const isValidName = validateField('name');
        const isValidEmail = validateField('email');
        const isValidSubject = validateField('subject');
        const isValidMessage = validateField('message');
        
        return isValidName && isValidEmail && isValidSubject && isValidMessage;
    }
    
    function toggleError(elementId, show) {
        const element = document.getElementById(elementId);
        if (show) {
            element.classList.add('has-error');
        } else {
            element.classList.remove('has-error');
        }
    }
    
    // ========================================
    // SUBMIT FORM TO FIREBASE
    // ========================================
    
    function submitForm() {
        const name = document.getElementById('contactName').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const subject = document.getElementById('contactSubject').value;
        const message = document.getElementById('contactMessage').value.trim();
        
        // Disable button and show loading
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        
        // Prepare data for Firebase
        const queryData = {
            name: name,
            email: email,
            subject: subject,
            message: message,
            status: 'new',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // Send to Firestore
        const db = firebase.firestore();
        
        db.collection('queries').add(queryData)
            .then(function(docRef) {
                console.log('Query saved with ID:', docRef.id);
                
                // Show success message
                successDiv.style.display = 'block';
                form.reset();
                
                // Reset button
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
                
                // Remove error states
                document.querySelectorAll('.form-group').forEach(el => {
                    el.classList.remove('has-error');
                });
                
                // Scroll to success message
                successDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
                
                // Hide success after 10 seconds
                setTimeout(function() {
                    successDiv.style.display = 'none';
                }, 10000);
            })
            .catch(function(error) {
                console.error('Error saving query:', error);
                alert('❌ Error sending message: ' + error.message);
                
                // Reset button
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
            });
    }
});