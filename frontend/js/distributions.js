// frontend/js/distributions.js

async function loadDistributions() {
    try {
        const response = await fetch('http://localhost:5000/api/distributions');
        const result = await response.json();
        
        console.log('Distributions response:', result);
        
        const distributions = result.data;
        const tbody = document.getElementById('distributionTable');
        
        if (!tbody) return;
        
        if (!distributions || distributions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No distributions found</td></tr>';
            return;
        }
        
        tbody.innerHTML = distributions.map(dist => `
            <tr>
                <td>${dist.distribution_id}</td>
                <td>${new Date(dist.distribution_date).toLocaleDateString()}</td>
                <td>${escapeHtml(dist.donor_name || 'N/A')}</td>
                <td>${escapeHtml(dist.ngo_name || 'N/A')}</td>
                <td>${escapeHtml(dist.food_type || 'N/A')}</td>
                <td>${escapeHtml(dist.beneficiary_name || 'N/A')}</td>
                <td>${dist.quantity_distributed} kg</td>
                <td><span class="status-badge ${dist.distribution_status}">${dist.distribution_status || 'Completed'}</span></td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading distributions:', error);
        const tbody = document.getElementById('distributionTable');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: red;">Error loading distributions</td></tr>';
        }
    }
}

async function loadDropdowns() {
    try {
        // Load donors
        const donorsResponse = await fetch('http://localhost:5000/api/donors');
        const donorsResult = await donorsResponse.json();
        const donors = donorsResult.data.filter(d => d.status === 'Active');
        const donorSelect = document.getElementById('distDonorId');
        if (donorSelect) {
            donorSelect.innerHTML = '<option value="">Select Donor</option>' + 
                donors.map(d => `<option value="${d.donor_id}">${escapeHtml(d.donor_name)}</option>`).join('');
        }
        
        // Load NGOs
        const ngosResponse = await fetch('http://localhost:5000/api/ngos');
        const ngosResult = await ngosResponse.json();
        const ngos = ngosResult.data.filter(n => n.status === 'Active');
        const ngoSelect = document.getElementById('distNGOId');
        if (ngoSelect) {
            ngoSelect.innerHTML = '<option value="">Select NGO</option>' + 
                ngos.map(n => `<option value="${n.ngo_id}">${escapeHtml(n.ngo_name)}</option>`).join('');
        }
        
        // Load available food
        const foodResponse = await fetch('http://localhost:5000/api/food/available');
        const foodResult = await foodResponse.json();
        const foodItems = foodResult.data;
        const foodSelect = document.getElementById('distFoodId');
        if (foodSelect) {
            foodSelect.innerHTML = '<option value="">Select Food</option>' + 
                foodItems.map(f => `<option value="${f.food_id}">${escapeHtml(f.food_type)} (${f.quantity} kg available, expires ${new Date(f.expiry_date).toLocaleDateString()})</option>`).join('');
        }
        
        // Load beneficiaries
        const beneficiariesResponse = await fetch('http://localhost:5000/api/beneficiaries');
        const beneficiariesResult = await beneficiariesResponse.json();
        const beneficiaries = beneficiariesResult.data;
        const benSelect = document.getElementById('distBeneficiaryId');
        if (benSelect) {
            benSelect.innerHTML = '<option value="">Select Beneficiary</option>' + 
                beneficiaries.map(b => `<option value="${b.beneficiary_id}">${escapeHtml(b.name)} (${escapeHtml(b.area)})</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading dropdowns:', error);
    }
}

function showAddModal() {
    document.getElementById('distributionForm').reset();
    loadDropdowns();
    document.getElementById('distributionModal').style.display = 'flex';
}

function hideModal() {
    document.getElementById('distributionModal').style.display = 'none';
}

// Handle form submission
const distributionForm = document.getElementById('distributionForm');
if (distributionForm) {
    distributionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const donorId = document.getElementById('distDonorId').value;
        const ngoId = document.getElementById('distNGOId').value;
        const foodId = document.getElementById('distFoodId').value;
        const beneficiaryId = document.getElementById('distBeneficiaryId').value;
        const quantity = document.getElementById('distQuantity').value;
        const notes = document.getElementById('distNotes').value;
        
        if (!donorId || !ngoId || !foodId || !beneficiaryId || !quantity) {
            alert('Please fill all required fields');
            return;
        }
        
        const distributionData = {
            donor_id: parseInt(donorId),
            ngo_id: parseInt(ngoId),
            food_id: parseInt(foodId),
            beneficiary_id: parseInt(beneficiaryId),
            quantity_distributed: parseInt(quantity),
            notes: notes || ''
        };
        
        // Show loading state on button
        const submitBtn = document.querySelector('#distributionForm .btn-submit');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        submitBtn.disabled = true;
        
        try {
            const response = await fetch('http://localhost:5000/api/distributions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(distributionData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert('Food distributed successfully!');
                hideModal();
                loadDistributions();
                // Refresh dashboard stats if on dashboard page
                if (typeof loadDashboard === 'function') {
                    loadDashboard();
                }
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            console.error('Error creating distribution:', error);
            alert('Error distributing food: ' + error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Helper function to escape HTML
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
    const modal = document.getElementById('distributionModal');
    if (event.target === modal) {
        hideModal();
    }
}

// Load distributions when page loads
document.addEventListener('DOMContentLoaded', loadDistributions);