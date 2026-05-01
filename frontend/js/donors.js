let currentEditId = null;

async function loadDonors() {
    try {
        const response = await fetch('http://localhost:5000/api/donors');
        const result = await response.json();
        // Filter only active donors
        const donors = result.data.filter(donor => donor.status === 'Active');
        
        const tbody = document.getElementById('donorsTable');
        
        if (donors.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8">No active donors found</td></tr>';
            return;
        }
        
        tbody.innerHTML = donors.map(donor => `
            <tr>
                <td>${donor.donor_id}</td>
                <td>${escapeHtml(donor.donor_name)}</td>
                <td>${escapeHtml(donor.donor_type)}</td>
                <td>${donor.contact_no}</td>
                <td>${escapeHtml(donor.address || '-')}</td>
                <td>${escapeHtml(donor.email || '-')}</td>
                <td><span class="status ${donor.status}">${donor.status}</span></td>
                <td>
                    <button onclick="editDonor(${donor.donor_id})" class="btn-edit">Edit</button>
                    <button onclick="deleteDonorHandler(${donor.donor_id})" class="btn-delete">Delete</button>
                 </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading donors:', error);
        document.getElementById('donorsTable').innerHTML = '<tr><td colspan="8">Error loading donors</td></tr>';
    }
}

function showAddModal() {
    currentEditId = null;
    document.getElementById('modalTitle').textContent = 'Add Donor';
    document.getElementById('donorForm').reset();
    document.getElementById('donorId').value = '';
    document.getElementById('donorModal').style.display = 'flex';
}

function editDonor(id) {
    currentEditId = id;
    // Fetch donor details and populate form
    getDonors().then(result => {
        const donor = result.data.find(d => d.donor_id === id);
        if (donor) {
            document.getElementById('modalTitle').textContent = 'Edit Donor';
            document.getElementById('donorId').value = donor.donor_id;
            document.getElementById('donorName').value = donor.donor_name;
            document.getElementById('donorType').value = donor.donor_type;
            document.getElementById('donorContact').value = donor.contact_no;
            document.getElementById('donorAddress').value = donor.address || '';
            document.getElementById('donorEmail').value = donor.email || '';
            document.getElementById('donorModal').style.display = 'flex';
        }
    });
}

// Renamed this function to avoid conflict with API function
async function deleteDonorHandler(id) {
    if (confirm('Are you sure you want to delete this donor?')) {
        try {
            // Call the API delete function (from api.js)
            await deleteDonor(id);  // This now calls the API function
            alert('Donor deleted successfully');
            loadDonors();
        } catch (error) {
            alert('Error deleting donor: ' + error.message);
        }
    }
}

document.getElementById('donorForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const donorData = {
        donor_name: document.getElementById('donorName').value,
        donor_type: document.getElementById('donorType').value,
        contact_no: document.getElementById('donorContact').value,
        address: document.getElementById('donorAddress').value,
        email: document.getElementById('donorEmail').value
    };
    
    try {
        if (currentEditId) {
            await updateDonor(currentEditId, donorData);
            alert('Donor updated successfully');
        } else {
            await createDonor(donorData);
            alert('Donor added successfully');
        }
        hideModal();
        loadDonors();
    } catch (error) {
        alert('Error saving donor: ' + error.message);
    }
});

function hideModal() {
    document.getElementById('donorModal').style.display = 'none';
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

// Load donors on page load
document.addEventListener('DOMContentLoaded', loadDonors);