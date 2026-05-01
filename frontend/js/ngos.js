let currentEditId = null;

async function loadNGOs() {
    try {
        const response = await fetch('http://localhost:5000/api/ngos');
        const result = await response.json();
        // Filter only active NGOs
        const ngos = result.data.filter(ngo => ngo.status === 'Active');
        
        const tbody = document.getElementById('ngosTable');
        
        if (ngos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8">No active NGOs found</td></tr>';
            return;
        }
        
        tbody.innerHTML = ngos.map(ngo => `
            <tr>
                <td>${ngo.ngo_id}</td>
                <td>${escapeHtml(ngo.ngo_name)}</td>
                <td>${escapeHtml(ngo.location)}</td>
                <td>${ngo.contact_no}</td>
                <td>${escapeHtml(ngo.email || '-')}</td>
                <td>${escapeHtml(ngo.registration_number || '-')}</td>
                <td><span class="status ${ngo.status}">${ngo.status}</span></td>
                <td>
                    <button onclick="editNGO(${ngo.ngo_id})" class="btn-edit">Edit</button>
                    <button onclick="deleteNGOHandler(${ngo.ngo_id})" class="btn-delete">Delete</button>
                 </td>
             </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading NGOs:', error);
        document.getElementById('ngosTable').innerHTML = '<tr><td colspan="8">Error loading NGOs</td></tr>';
    }
}

function showAddModal() {
    currentEditId = null;
    document.getElementById('modalTitle').textContent = 'Add NGO';
    document.getElementById('ngoForm').reset();
    document.getElementById('ngoId').value = '';
    document.getElementById('ngoModal').style.display = 'flex';
}

function editNGO(id) {
    currentEditId = id;
    fetch(`http://localhost:5000/api/ngos/${id}`)
        .then(res => res.json())
        .then(result => {
            const ngo = result.data;
            if (ngo) {
                document.getElementById('modalTitle').textContent = 'Edit NGO';
                document.getElementById('ngoId').value = ngo.ngo_id;
                document.getElementById('ngoName').value = ngo.ngo_name;
                document.getElementById('ngoLocation').value = ngo.location;
                document.getElementById('ngoContact').value = ngo.contact_no;
                document.getElementById('ngoEmail').value = ngo.email || '';
                document.getElementById('ngoRegNumber').value = ngo.registration_number || '';
                document.getElementById('ngoModal').style.display = 'flex';
            }
        });
}

async function deleteNGOHandler(id) {
    if (confirm('Are you sure you want to delete this NGO?')) {
        try {
            const response = await fetch(`http://localhost:5000/api/ngos/${id}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            
            if (result.success) {
                alert(result.message);
                loadNGOs(); // Refresh the list
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            alert('Error deleting NGO: ' + error.message);
        }
    }
}

document.getElementById('ngoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const ngoData = {
        ngo_name: document.getElementById('ngoName').value,
        location: document.getElementById('ngoLocation').value,
        contact_no: document.getElementById('ngoContact').value,
        email: document.getElementById('ngoEmail').value,
        registration_number: document.getElementById('ngoRegNumber').value
    };
    
    try {
        if (currentEditId) {
            const response = await fetch(`http://localhost:5000/api/ngos/${currentEditId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ngoData)
            });
            const result = await response.json();
            if (result.success) {
                alert('NGO updated successfully');
            } else {
                alert('Error: ' + result.error);
            }
        } else {
            const response = await fetch('http://localhost:5000/api/ngos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ngoData)
            });
            const result = await response.json();
            if (result.success) {
                alert('NGO added successfully');
            } else {
                alert('Error: ' + result.error);
            }
        }
        hideModal();
        loadNGOs();
    } catch (error) {
        alert('Error saving NGO: ' + error.message);
    }
});

function hideModal() {
    document.getElementById('ngoModal').style.display = 'none';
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

document.addEventListener('DOMContentLoaded', loadNGOs);