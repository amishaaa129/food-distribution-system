let currentEditId = null;
let showOnlyAvailable = true;

async function loadFood() {
    try {
        const response = await fetch('http://localhost:5000/api/food');
        const result = await response.json();
        let foodItems = result.data;
        
        // Filter only available items if showOnlyAvailable is true
        if (showOnlyAvailable) {
            foodItems = foodItems.filter(item => item.status === 'Available' && item.quantity > 0);
        }
        
        const tbody = document.getElementById('foodTable');
        
        if (!tbody) {
            console.error('foodTable element not found');
            return;
        }
        
        if (foodItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No food items found</td></tr>';
            return;
        }
        
        tbody.innerHTML = foodItems.map(food => `
            <tr>
                <td>${food.food_id}</td>
                <td>${escapeHtml(food.food_type)}</td>
                <td>${food.quantity} kg</td>
                <td>${new Date(food.expiry_date).toLocaleDateString()}</td>
                <td>${escapeHtml(food.donor_name || 'N/A')}</td>
                <td>${escapeHtml(food.storage_location || '-')}</td>
                <td><span class="status ${food.status}">${food.status}</span></td>
                <td>
                    <button onclick="editFood(${food.food_id})" class="btn-edit">Edit</button>
                    <button onclick="deleteFoodHandler(${food.food_id})" class="btn-delete">Delete</button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading food:', error);
        const tbody = document.getElementById('foodTable');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: red;">Error loading food items</td></tr>';
        }
    }
}

async function loadDonorsForSelect() {
    try {
        const response = await fetch('http://localhost:5000/api/donors');
        const result = await response.json();
        const donors = result.data.filter(d => d.status === 'Active');
        const select = document.getElementById('foodDonorId');
        if (select) {
            select.innerHTML = '<option value="">Select Donor</option>' + 
                donors.map(donor => `<option value="${donor.donor_id}">${escapeHtml(donor.donor_name)}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading donors:', error);
    }
}

function showAvailableOnly() {
    showOnlyAvailable = true;
    loadFood();
}

function showAllFood() {
    showOnlyAvailable = false;
    loadFood();
}

function showAddModal() {
    console.log('showAddModal called');
    currentEditId = null;
    
    // Reset form
    const form = document.getElementById('foodForm');
    if (form) {
        form.reset();
    }
    
    const idField = document.getElementById('foodId');
    if (idField) {
        idField.value = '';
    }
    
    const modalTitle = document.getElementById('modalTitle');
    if (modalTitle) {
        modalTitle.textContent = 'Add Food Item';
    }
    
    // Load donors for select dropdown
    loadDonorsForSelect();
    
    // Show modal
    const modal = document.getElementById('foodModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function editFood(id) {
    console.log('editFood called for id:', id);
    currentEditId = id;
    
    fetch(`http://localhost:5000/api/food/${id}`)
        .then(res => res.json())
        .then(result => {
            const food = result.data;
            if (food) {
                document.getElementById('modalTitle').textContent = 'Edit Food Item';
                document.getElementById('foodId').value = food.food_id;
                document.getElementById('foodType').value = food.food_type;
                document.getElementById('foodQuantity').value = food.quantity;
                document.getElementById('foodExpiry').value = food.expiry_date.split('T')[0];
                document.getElementById('foodStorage').value = food.storage_location || '';
                loadDonorsForSelect().then(() => {
                    document.getElementById('foodDonorId').value = food.donor_id || '';
                });
                document.getElementById('foodModal').style.display = 'flex';
            }
        })
        .catch(error => {
            console.error('Error fetching food item:', error);
            alert('Error loading food item details');
        });
}

async function deleteFoodHandler(id) {
    if (confirm('Are you sure you want to delete this food item?')) {
        try {
            const response = await fetch(`http://localhost:5000/api/food/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            
            if (result.success) {
                alert(result.message);
                loadFood();
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            alert('Error deleting food item: ' + error.message);
        }
    }
}

// Handle form submission
const foodForm = document.getElementById('foodForm');
if (foodForm) {
    foodForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log('Form submitted');
        
        // Get form values - only use elements that exist
        const foodData = {
            food_type: document.getElementById('foodType').value,
            quantity: parseInt(document.getElementById('foodQuantity').value),
            expiry_date: document.getElementById('foodExpiry').value,
            donor_id: document.getElementById('foodDonorId') ? (document.getElementById('foodDonorId').value ? parseInt(document.getElementById('foodDonorId').value) : null) : null,
            storage_location: document.getElementById('foodStorage') ? document.getElementById('foodStorage').value : ''
        };
        
        console.log('Food data being sent:', foodData);
        
        try {
            let response;
            if (currentEditId) {
                response = await fetch(`http://localhost:5000/api/food/${currentEditId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(foodData)
                });
            } else {
                response = await fetch('http://localhost:5000/api/food', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(foodData)
                });
            }
            
            const result = await response.json();
            
            if (result.success) {
                alert(currentEditId ? 'Food item updated successfully' : 'Food item added successfully');
                hideModal();
                loadFood();
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            console.error('Error saving food item:', error);
            alert('Error saving food item: ' + error.message);
        }
    });
}

function hideModal() {
    const modal = document.getElementById('foodModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('foodModal');
    if (event.target === modal) {
        hideModal();
    }
}

// Load food when page loads
document.addEventListener('DOMContentLoaded', loadFood);