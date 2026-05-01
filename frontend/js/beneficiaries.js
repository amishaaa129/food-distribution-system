let currentEditId = null;

async function loadBeneficiaries() {
    try {
        const response = await fetch('http://localhost:5000/api/beneficiaries');
        const result = await response.json();
        const beneficiaries = result.data;
        
        const tbody = document.getElementById('beneficiariesTable');
        
        if (!tbody) return;
        
        if (beneficiaries.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8">No beneficiaries found</td></tr>';
            return;
        }
        
        tbody.innerHTML = beneficiaries.map(ben => `
            <tr>
                <td>${ben.beneficiary_id}</td>
                <td>${escapeHtml(ben.name)}</td>
                <td>${escapeHtml(ben.area)}</td>
                <td>${ben.contact_no}</td>
                <td>${ben.age}</td>
                <td>${ben.family_size}</td>
                <td>${escapeHtml(ben.income_group)}</td>
                <td>
                    <button onclick="editBeneficiary(${ben.beneficiary_id})" class="btn-edit">Edit</button>
                    <button onclick="deleteBeneficiaryHandler(${ben.beneficiary_id})" class="btn-delete">Delete</button>
                 </td>
             </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading beneficiaries:', error);
        document.getElementById('beneficiariesTable').innerHTML = '<tr><td colspan="8">Error loading beneficiaries</td></tr>';
    }
}

function showAddModal() {
    currentEditId = null;
    document.getElementById('modalTitle').textContent = 'Add Beneficiary';
    document.getElementById('beneficiaryForm').reset();
    document.getElementById('beneficiaryId').value = '';
    document.getElementById('beneficiaryFamilySize').value = '1';
    document.getElementById('beneficiaryModal').style.display = 'flex';
}

function editBeneficiary(id) {
    currentEditId = id;
    fetch(`http://localhost:5000/api/beneficiaries/${id}`)
        .then(res => res.json())
        .then(result => {
            const ben = result.data;
            if (ben) {
                document.getElementById('modalTitle').textContent = 'Edit Beneficiary';
                document.getElementById('beneficiaryId').value = ben.beneficiary_id;
                document.getElementById('beneficiaryName').value = ben.name;
                document.getElementById('beneficiaryArea').value = ben.area;
                document.getElementById('beneficiaryContact').value = ben.contact_no;
                document.getElementById('beneficiaryAge').value = ben.age;
                document.getElementById('beneficiaryFamilySize').value = ben.family_size;
                document.getElementById('beneficiaryIncomeGroup').value = ben.income_group;
                document.getElementById('beneficiaryModal').style.display = 'flex';
            }
        })
        .catch(error => {
            console.error('Error fetching beneficiary:', error);
            alert('Error loading beneficiary details');
        });
}

async function deleteBeneficiaryHandler(id) {
    if (confirm('Are you sure you want to delete this beneficiary? This action cannot be undone if they have no distribution records.')) {
        try {
            const response = await fetch(`http://localhost:5000/api/beneficiaries/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            
            if (result.success) {
                alert(result.message);
                loadBeneficiaries();
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            alert('Error deleting beneficiary: ' + error.message);
        }
    }
}

document.getElementById('beneficiaryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const beneficiaryData = {
        name: document.getElementById('beneficiaryName').value,
        area: document.getElementById('beneficiaryArea').value,
        contact_no: document.getElementById('beneficiaryContact').value,
        age: parseInt(document.getElementById('beneficiaryAge').value),
        family_size: parseInt(document.getElementById('beneficiaryFamilySize').value),
        income_group: document.getElementById('beneficiaryIncomeGroup').value
    };
    
    try {
        let response;
        if (currentEditId) {
            response = await fetch(`http://localhost:5000/api/beneficiaries/${currentEditId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(beneficiaryData)
            });
        } else {
            response = await fetch('http://localhost:5000/api/beneficiaries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(beneficiaryData)
            });
        }
        
        const result = await response.json();
        
        if (result.success) {
            alert(currentEditId ? 'Beneficiary updated successfully' : 'Beneficiary added successfully');
            hideModal();
            loadBeneficiaries();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        console.error('Error saving beneficiary:', error);
        alert('Error saving beneficiary: ' + error.message);
    }
});

function hideModal() {
    document.getElementById('beneficiaryModal').style.display = 'none';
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
    const modal = document.getElementById('beneficiaryModal');
    if (event.target === modal) {
        hideModal();
    }
}

document.addEventListener('DOMContentLoaded', loadBeneficiaries);