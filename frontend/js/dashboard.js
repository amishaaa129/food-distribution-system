// Dashboard JavaScript with all PDF-required queries

document.addEventListener('DOMContentLoaded', function() {
    loadDashboard();
    setInterval(loadDashboard, 30000);
});

async function loadDashboard() {
    try {
        const stats = await getDashboardStats();
        
        if (stats.success) {
            const data = stats.data;
            
            // Update stat cards
            updateStatCards(data.counts, data.totalDistributed);
            
            // Display JOIN results (PDF requirement)
            displayJoinResults(data.joinQueryResults);
            
            // Display Subquery results (PDF requirement)
            displaySubqueryResults(data.subqueryResults);
            
            // Display GROUP BY results (PDF requirement)
            displayGroupByResults(data.groupByResults);
            
            // Display HAVING results (PDF requirement)
            displayHavingResults(data.havingResults);
            
            // Display Function result
            document.getElementById('functionResult').innerHTML = `
                <div class="function-result">
                    <i class="fas fa-database"></i>
                    <span>Total Food Distributed: <strong>${data.totalDistributedFunction || 0} kg</strong></span>
                    <small>(via Total_Food_Distributed() function)</small>
                </div>
            `;
            
            // Display NGO Report
            displayNGOReport(data.ngoReport);
            
            // Display Donor Report with Ranks
            displayDonorReport(data.donorReport);
            
            // Display recent distributions
            displayRecentDistributions(data.recentDistributions);
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showError('Failed to load dashboard data');
    }
}

function updateStatCards(counts, totalDistributed) {
    document.getElementById('totalDonors').textContent = counts.total_donors || 0;
    document.getElementById('totalNGOs').textContent = counts.total_ngos || 0;
    document.getElementById('totalBeneficiaries').textContent = counts.total_beneficiaries || 0;
    document.getElementById('totalFoodAvailable').textContent = counts.total_food_available || 0;
    document.getElementById('totalDistributed').textContent = totalDistributed.total_distributed || 0;
}

function displayJoinResults(results) {
    const tbody = document.getElementById('joinResults');
    if (!tbody) return;
    
    if (!results || results.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">No data found</td></tr>';
        return;
    }
    
    tbody.innerHTML = results.map(row => `
        <tr>
            <td>${escapeHtml(row.donor_name)}</td>
            <td>${escapeHtml(row.ngo_name)}</td>
            <td>${escapeHtml(row.food_type)}</td>
            <td>${row.quantity_distributed} kg</td>
        </tr>
    `).join('');
}

function displaySubqueryResults(results) {
    const container = document.getElementById('subqueryResults');
    if (!container) return;
    
    if (!results || results.length === 0) {
        container.innerHTML = '<p>No food items distributed above 15 units</p>';
        return;
    }
    
    container.innerHTML = results.map(row => `
        <span class="food-badge"><i class="fas fa-utensils"></i> ${escapeHtml(row.food_type)}</span>
    `).join('');
}

function displayGroupByResults(results) {
    const tbody = document.getElementById('groupByResults');
    if (!tbody) return;
    
    tbody.innerHTML = (results || []).map(row => `
        <tr><td>NGO #${row.ngo_id}</td><td>${row.total_distributions} distributions</td></tr>
    `).join('');
}

function displayHavingResults(results) {
    const container = document.getElementById('havingResults');
    if (!container) return;
    
    if (!results || results.length === 0) {
        container.innerHTML = '<p>No NGOs with more than 3 distributions</p>';
        return;
    }
    
    container.innerHTML = results.map(row => `
        <div class="having-item">
            <i class="fas fa-hand-holding-heart"></i>
            <strong>${row.ngo_name || 'NGO #' + row.ngo_id}</strong>
            <span>has</span>
            <span class="badge">${row.count}</span>
            <span>distributions</span>
        </div>
    `).join('');
}

function displayNGOReport(results) {
    const tbody = document.getElementById('ngoReport');
    if (!tbody) return;
    
    tbody.innerHTML = (results || []).map(row => `
        <tr>
            <td>${escapeHtml(row.ngo_name)}</td>
            <td>${escapeHtml(row.location)}</td>
            <td>${row.total_distributions || 0}</td>
            <td>${row.total_food || 0} kg</td>
        </tr>
    `).join('');
}

function displayDonorReport(results) {
    const tbody = document.getElementById('donorReport');
    if (!tbody) return;
    
    tbody.innerHTML = (results || []).map(row => `
        <tr>
            <td>${escapeHtml(row.donor_name)}</td>
            <td>${escapeHtml(row.donor_type)}</td>
            <td>${row.total_donations || 0}</td>
            <td>${row.total_food_donated || 0} kg</td>
            <td>${row.food_distributed || 0} kg</td>
            <td><span class="rank-badge ${(row.donor_rank || '').toLowerCase()}">${row.donor_rank || 'New'}</span></td>
        </tr>
    `).join('');
}

function displayRecentDistributions(distributions) {
    const tbody = document.getElementById('recentDistributions');
    if (!tbody) return;
    
    tbody.innerHTML = (distributions || []).map(dist => `
        <tr>
            <td>#${dist.distribution_id}</td>
            <td>${new Date(dist.distribution_date).toLocaleDateString()}</td>
            <td>${escapeHtml(dist.donor_name)}</td>
            <td>${escapeHtml(dist.ngo_name)}</td>
            <td>${escapeHtml(dist.food_type)}</td>
            <td>${dist.quantity_distributed} kg</td>
        </tr>
    `).join('');
}

function showSuccess(message) {
    showToast(message, 'success');
}

function showError(message) {
    showToast(message, 'error');
}

function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i><span>${message}</span>`;
    toast.style.cssText = `position:fixed;bottom:20px;right:20px;background:${type === 'success' ? '#27ae60' : '#e74c3c'};color:white;padding:12px 20px;border-radius:8px;z-index:10000;animation:slideIn 0.3s ease;`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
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

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    .food-badge { background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 5px 12px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px; margin: 5px; }
    .having-item { background: #f8f9fa; padding: 10px; margin: 5px 0; border-radius: 8px; border-left: 4px solid #667eea; }
    .function-result { background: linear-gradient(135deg, #667eea15, #764ba215); padding: 15px; border-radius: 10px; display: flex; align-items: center; gap: 15px; }
    .rank-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .rank-badge.platinum { background: #e5e4e2; color: #333; }
    .rank-badge.gold { background: #ffd700; color: #333; }
    .rank-badge.silver { background: #c0c0c0; color: #333; }
    .rank-badge.bronze { background: #cd7f32; color: white; }
`;
document.head.appendChild(style);