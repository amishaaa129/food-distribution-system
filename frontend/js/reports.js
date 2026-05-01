// frontend/js/reports.js

let ngoChart = null;

async function loadReports() {
    try {
        // Load Donor Contribution Report
        await loadDonorReport();
        
        // Load NGO Distribution Report
        await loadNGOReport();
        
        // Load Area Summary
        await loadAreaSummary();
        
        // Load Summary Stats
        await loadSummaryStats();
        
    } catch (error) {
        console.error('Error loading reports:', error);
        showError('Failed to load reports');
    }
}

async function loadDonorReport() {
    try {
        const response = await fetch('http://localhost:5000/api/reports/donor-contribution');
        const result = await response.json();
        
        const tbody = document.getElementById('donorReport');
        if (!tbody) return;
        
        if (result.success && result.data && result.data.length > 0) {
            tbody.innerHTML = result.data.map(row => {
                let rankClass = '';
                let rankIcon = '';
                let rankText = row.donor_rank || 'New';
                
                switch(rankText.toLowerCase()) {
                    case 'platinum':
                        rankClass = 'rank-platinum';
                        rankIcon = '⭐';
                        break;
                    case 'gold':
                        rankClass = 'rank-gold';
                        rankIcon = '🏆';
                        break;
                    case 'silver':
                        rankClass = 'rank-silver';
                        rankIcon = '🥈';
                        break;
                    case 'bronze':
                        rankClass = 'rank-bronze';
                        rankIcon = '🥉';
                        break;
                    default:
                        rankClass = 'rank-new';
                        rankIcon = '🆕';
                }
                
                return `
                    <tr>
                        <td>${escapeHtml(row.donor_name)}</td>
                        <td>${escapeHtml(row.donor_type)}</td>
                        <td>${row.total_donations || 0}</td>
                        <td>${row.total_food_donated || 0} kg</td>
                        <td>${row.food_distributed || 0} kg</td>
                        <td><span class="${rankClass}">${rankIcon} ${rankText}</span></td>
                    </tr>
                `;
            }).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="6">No donor data available</td></tr>';
        }
    } catch (error) {
        console.error('Error loading donor report:', error);
        document.getElementById('donorReport').innerHTML = '<tr><td colspan="6">Error loading donor report</td></tr>';
    }
}

async function loadNGOReport() {
    try {
        const response = await fetch('http://localhost:5000/api/reports/ngo-distribution');
        const result = await response.json();
        
        const tbody = document.getElementById('ngoReport');
        if (!tbody) return;
        
        if (result.success && result.data && result.data.length > 0) {
            tbody.innerHTML = result.data.map(row => `
                <tr>
                    <td>${escapeHtml(row.ngo_name)}</td>
                    <td>${escapeHtml(row.location)}</td>
                    <td>${row.total_distributions || 0}</td>
                    <td>${row.total_food || 0} kg</td>
                </tr>
            `).join('');
            
            // Create chart with NGO data
            createNGOChart(result.data);
        } else {
            tbody.innerHTML = '<tr><td colspan="4">No NGO data available</td></tr>';
        }
    } catch (error) {
        console.error('Error loading NGO report:', error);
        document.getElementById('ngoReport').innerHTML = '<tr><td colspan="4">Error loading NGO report</td></tr>';
    }
}

async function loadAreaSummary() {
    try {
        const response = await fetch('http://localhost:5000/api/reports/area-summary');
        const result = await response.json();
        
        const tbody = document.getElementById('areaSummary');
        if (!tbody) return;
        
        if (result.success && result.data && result.data.length > 0) {
            tbody.innerHTML = result.data.map(row => `
                <tr>
                    <td>${escapeHtml(row.area_name)}</td>
                    <td>${row.total_beneficiaries || 0}</td>
                    <td>${row.total_distributions || 0}</td>
                    <td>${row.total_quantity || 0} kg</td>
                    <td>${row.avg_quantity_per_person || 0} kg</td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="5">No area data available</td></tr>';
        }
    } catch (error) {
        console.error('Error loading area summary:', error);
        document.getElementById('areaSummary').innerHTML = '<tr><td colspan="5">Error loading area summary</td></tr>';
    }
}

async function loadSummaryStats() {
    try {
        // Get total food distributed
        const foodResponse = await fetch('http://localhost:5000/api/reports/total-distributed');
        const foodResult = await foodResponse.json();
        if (foodResult.success) {
            document.getElementById('totalFoodDistributed').textContent = foodResult.total || 0;
        }
        
        // Get total distributions count
        const distResponse = await fetch('http://localhost:5000/api/distributions');
        const distResult = await distResponse.json();
        if (distResult.success) {
            document.getElementById('totalDistributions').textContent = distResult.data?.length || 0;
        }
        
        // Get total beneficiaries
        const benResponse = await fetch('http://localhost:5000/api/beneficiaries');
        const benResult = await benResponse.json();
        if (benResult.success) {
            document.getElementById('totalBeneficiaries').textContent = benResult.data?.length || 0;
        }
        
        // Get active NGOs
        const ngoResponse = await fetch('http://localhost:5000/api/ngos');
        const ngoResult = await ngoResponse.json();
        if (ngoResult.success) {
            const activeNGOs = ngoResult.data.filter(n => n.status === 'Active');
            document.getElementById('totalNGOs').textContent = activeNGOs.length || 0;
        }
        
    } catch (error) {
        console.error('Error loading summary stats:', error);
    }
}

function createNGOChart(ngoData) {
    const ctx = document.getElementById('ngoChart');
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (ngoChart) {
        ngoChart.destroy();
    }
    
    const labels = ngoData.map(n => n.ngo_name.length > 15 ? n.ngo_name.substring(0, 12) + '...' : n.ngo_name);
    const foodData = ngoData.map(n => n.total_food || 0);
    const distData = ngoData.map(n => n.total_distributions || 0);
    
    ngoChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Food Distributed (kg)',
                    data: foodData,
                    backgroundColor: 'rgba(102, 126, 234, 0.7)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 1,
                    borderRadius: 5
                },
                {
                    label: 'Number of Distributions',
                    data: distData,
                    backgroundColor: 'rgba(118, 75, 162, 0.7)',
                    borderColor: 'rgba(118, 75, 162, 1)',
                    borderWidth: 1,
                    borderRadius: 5,
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                title: {
                    display: true,
                    text: 'NGO Performance Overview',
                    font: { size: 14, weight: 'bold' }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            let value = context.raw;
                            return `${label}: ${value} ${context.datasetIndex === 0 ? 'kg' : 'distributions'}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Food Distributed (kg)',
                        color: '#667eea'
                    }
                },
                y1: {
                    position: 'right',
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Distributions',
                        color: '#764ba2'
                    },
                    grid: {
                        drawOnChartArea: false
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'NGOs'
                    },
                    ticks: {
                        rotate: 45,
                        autoSkip: true
                    }
                }
            }
        }
    });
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

function showError(message) {
    console.error(message);
}

// Load reports when page loads
document.addEventListener('DOMContentLoaded', loadReports);