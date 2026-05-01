const API_BASE_URL = 'http://localhost:5000/api';

async function apiCall(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'API call failed');
    }
    return response.json();
}

// Donor APIs
async function getDonors() { return apiCall('/donors'); }
async function createDonor(data) { return apiCall('/donors', { method: 'POST', body: JSON.stringify(data) }); }
async function updateDonor(id, data) { return apiCall(`/donors/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
async function deleteDonor(id) { return apiCall(`/donors/${id}`, { method: 'DELETE' }); }
async function getDonorRank(id) { return apiCall(`/donors/${id}/rank`); }

// NGO APIs
async function getNGOs() { return apiCall('/ngos'); }
async function createNGO(data) { return apiCall('/ngos', { method: 'POST', body: JSON.stringify(data) }); }
async function updateNGO(id, data) { return apiCall(`/ngos/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
async function deleteNGO(id) { return apiCall(`/ngos/${id}`, { method: 'DELETE' }); }

// Food APIs
async function getFood() { return apiCall('/food'); }
async function getAvailableFood() { return apiCall('/food/available'); }
async function createFood(data) { return apiCall('/food', { method: 'POST', body: JSON.stringify(data) }); }
async function updateFood(id, data) { return apiCall(`/food/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
async function deleteFood(id) { return apiCall(`/food/${id}`, { method: 'DELETE' }); }
async function updateFoodQuantity(id, quantity) { return apiCall(`/food/${id}/update-quantity`, { method: 'PUT', body: JSON.stringify({ quantity_to_subtract: quantity }) }); }
async function deleteExpiredFood() { return apiCall('/food/delete-expired', { method: 'DELETE' }); }

// Beneficiary APIs
async function getBeneficiaries() { return apiCall('/beneficiaries'); }
async function createBeneficiary(data) { return apiCall('/beneficiaries', { method: 'POST', body: JSON.stringify(data) }); }
async function updateBeneficiary(id, data) { return apiCall(`/beneficiaries/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
async function deleteBeneficiary(id) { return apiCall(`/beneficiaries/${id}`, { method: 'DELETE' }); }

// Distribution APIs
async function getDistributions() { return apiCall('/distributions'); }
// In frontend/js/api.js - make sure this function exists
async function createDistribution(data) {
    return apiCall('/distributions', { 
        method: 'POST', 
        body: JSON.stringify(data) 
    });
}
async function addDistributionWithProcedure(data) { return apiCall('/distributions/add-with-procedure', { method: 'POST', body: JSON.stringify(data) }); }

// Report APIs
async function getNgoDistributionReport() { return apiCall('/reports/ngo-distribution'); }
async function getDonorContributionReport() { return apiCall('/reports/donor-contribution'); }
async function getAreaSummary(area = null) { return apiCall(`/reports/area-summary${area ? `?area=${area}` : ''}`); }
async function generateWasteReport(weekStart = null) { return apiCall('/reports/generate-waste', { method: 'POST', body: JSON.stringify({ week_start: weekStart }) }); }
async function getTotalDistributedFunction() { return apiCall('/reports/total-distributed'); }

// User APIs
async function getUsers() { return apiCall('/users'); }
async function createUser(data) { return apiCall('/users', { method: 'POST', body: JSON.stringify(data) }); }
async function updateUser(id, data) { return apiCall(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }); }
async function deleteUser(id) { return apiCall(`/users/${id}`, { method: 'DELETE' }); }

// Dashboard Stats
async function getDashboardStats() {
    const response = await fetch('http://localhost:5000/api/dashboard/stats');
    return response.json();
}