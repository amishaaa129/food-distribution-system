let currentEditId = null;

async function loadUsers() {
    try {
        const result = await getUsers();
        const users = result.data;
        const tbody = document.getElementById('usersTable');
        tbody.innerHTML = users.map(user => `
            <tr><td>${user.user_id}</td><td>${user.username}</td><td>${user.full_name}</td>
            <td>${user.email}</td><td><span class="role-badge ${user.role}">${user.role}</span></td>
            <td>${user.phone || '-'}</td><td><span class="status ${user.is_active ? 'active' : 'inactive'}">${user.is_active ? 'Active' : 'Inactive'}</span></td>
            <td><button onclick="editUser(${user.user_id})" class="btn-edit">Edit</button>
            <button onclick="deleteUser(${user.user_id})" class="btn-delete">Delete</button></td></tr>
        `).join('');
    } catch (error) { console.error(error); }
}

function showAddModal() { currentEditId = null; document.getElementById('modalTitle').textContent = 'Add User'; document.getElementById('userForm').reset(); document.getElementById('userId').value = ''; document.getElementById('password').required = true; document.getElementById('userModal').style.display = 'flex'; }

async function editUser(id) { currentEditId = id; const result = await getUsers(); const user = result.data.find(u => u.user_id === id); if (user) { document.getElementById('modalTitle').textContent = 'Edit User'; document.getElementById('userId').value = user.user_id; document.getElementById('username').value = user.username; document.getElementById('fullName').value = user.full_name; document.getElementById('email').value = user.email; document.getElementById('role').value = user.role; document.getElementById('phone').value = user.phone || ''; document.getElementById('password').required = false; document.getElementById('userModal').style.display = 'flex'; } }

async function deleteUser(id) { if (confirm('Delete this user?')) { await deleteUser(id); loadUsers(); } }

document.getElementById('userForm').addEventListener('submit', async (e) => { e.preventDefault(); const userData = { username: document.getElementById('username').value, full_name: document.getElementById('fullName').value, email: document.getElementById('email').value, role: document.getElementById('role').value, phone: document.getElementById('phone').value }; if (document.getElementById('password').value) userData.password = document.getElementById('password').value; if (currentEditId) { await updateUser(currentEditId, userData); } else { await createUser(userData); } hideModal(); loadUsers(); });

function hideModal() { document.getElementById('userModal').style.display = 'none'; }
document.addEventListener('DOMContentLoaded', loadUsers);