const API_URL = 'http://localhost:5000/api';

let authToken = localStorage.getItem('authToken');
let currentUser = JSON.parse(localStorage.getItem('currentUser'));
let categories = [];
let chartInstances = {};

// Initialize app
window.addEventListener('DOMContentLoaded', () => {
    if (authToken && currentUser) {
        showMainApp();
        loadInitialData();
    } else {
        showAuthSection();
    }
});

// Auth functions
function switchAuthTab(tab) {
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    if (tab === 'login') {
        document.getElementById('login-form').classList.add('active');
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
    } else {
        document.getElementById('register-form').classList.add('active');
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const form = e.target;
    const email = form.querySelector('input[type="email"]').value;
    const password = form.querySelector('input[type="password"]').value;
    const errorEl = document.getElementById('login-error');

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            errorEl.textContent = data.message;
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        form.reset();
        errorEl.textContent = '';
        showMainApp();
        loadInitialData();
    } catch (error) {
        errorEl.textContent = 'An error occurred. Please try again.';
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const form = e.target;
    const inputs = form.querySelectorAll('input');
    const username = inputs[0].value;
    const email = inputs[1].value;
    const password = inputs[2].value;
    const confirmPassword = inputs[3].value;
    const errorEl = document.getElementById('register-error');

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, confirmPassword })
        });

        const data = await response.json();

        if (!response.ok) {
            errorEl.textContent = data.message;
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        form.reset();
        errorEl.textContent = '';
        showMainApp();
        loadInitialData();
    } catch (error) {
        errorEl.textContent = 'An error occurred. Please try again.';
    }
}

function handleLogout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    categories = [];
    showAuthSection();
    document.getElementById('login-form').reset();
    document.getElementById('register-form').reset();
}

// UI Navigation
function showAuthSection() {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('main-section').classList.add('hidden');
}

function showMainApp() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('main-section').classList.remove('hidden');
    const usernameEl = document.getElementById('username-display');
    if (usernameEl) {
        usernameEl.textContent = currentUser.username;
    }
    const avatarEl = document.getElementById('avatar-initial');
    if (avatarEl && currentUser?.username) {
        avatarEl.textContent = currentUser.username.charAt(0).toUpperCase();
    }
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
        tab.classList.add('hidden');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.remove('hidden');
        targetTab.classList.add('active');
    }

    const trigger = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
    if (trigger) {
        trigger.classList.add('active');
    }

    if (tabName === 'dashboard') {
        loadDashboard();
    } else if (tabName === 'expenses') {
        loadExpenses();
    } else if (tabName === 'categories') {
        loadCategories();
    } else if (tabName === 'budgets') {
        loadBudgets();
    } else if (tabName === 'reports') {
        loadReports();
    }
}

// Initial data loading
async function loadInitialData() {
    await loadCategories();
    await loadDashboard();
}

// API Helper
async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        }
    };

    if (body) options.body = JSON.stringify(body);

    const response = await fetch(`${API_URL}${endpoint}`, options);
    
    if (!response.ok && response.status === 401) {
        handleLogout();
        return null;
    }

    return response.json();
}

// Dashboard
async function loadDashboard() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const expenses = (await apiCall(`/expenses?startDate=${year}-${String(month).padStart(2, '0')}-01`)) || [];
    const monthlyTotal = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
    document.getElementById('current-month-total').textContent = `$${monthlyTotal.toFixed(2)}`;
    document.getElementById('current-month-count').textContent = expenses.length;

    const budgets = (await apiCall(`/budgets/progress/${month}/${year}`)) || [];
    const budgetStatusDiv = document.getElementById('budget-status');
    
    if (budgets.length === 0) {
        budgetStatusDiv.textContent = 'No budgets set';
    } else {
        let html = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">';
        budgets.forEach(budget => {
            const status = budget.percentage > 100 ? 'Over budget' : 'On track';
            const statusColor = budget.percentage > 100 ? '#e74c3c' : '#27ae60';
            html += `<div style="padding: 10px; background: ${budget.color}20; border-left: 4px solid ${budget.color}; border-radius: 4px;">
                <p style="margin: 0; font-weight: bold; font-size: 12px;">${budget.category_name}</p>
                <p style="margin: 5px 0 0 0; font-size: 11px;">$${budget.spent.toFixed(2)} / $${budget.limit_amount.toFixed(2)}</p>
                <p style="margin: 5px 0 0 0; font-size: 11px; color: ${statusColor};">${status}</p>
            </div>`;
        });
        html += '</div>';
        budgetStatusDiv.innerHTML = html;
    }

    // Load chart
    const summary = (await apiCall(`/reports/summary/${month}/${year}`)) || { byCategory: [] };
    loadCategoryChart(summary);
}

function loadCategoryChart(summary = { byCategory: [] }) {
    const ctx = document.getElementById('category-chart');
    if (!ctx) return;

    if (chartInstances.category) {
        chartInstances.category.destroy();
    }

    const labels = (summary.byCategory || []).map(item => item.name);
    const data = (summary.byCategory || []).map(item => item.total);
    const colors = ['#3498db', '#e74c3c', '#f39c12', '#27ae60', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];

    chartInstances.category = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, labels.length)
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// Categories
async function loadCategories() {
    categories = (await apiCall('/categories')) || [];

    updateCategorySelects();

    const categoriesList = document.getElementById('categories-list');
    if (!categoriesList) return;
    if (categories.length === 0) {
        categoriesList.innerHTML = '<p>No categories yet. Add one to get started!</p>';
        return;
    }

    let html = '';
    categories.forEach(cat => {
        html += `
            <div class="category-card" style="background-color: ${cat.color}">
                <div class="category-card-name">${cat.name}</div>
                <button onclick="editCategory(${cat.id})">Edit</button>
                <button onclick="deleteCategory(${cat.id})">Delete</button>
            </div>
        `;
    });
    categoriesList.innerHTML = html;
}

function updateCategorySelects() {
    const selects = ['expense-category', 'filter-category', 'budget-category', 'modal-expense-category'];
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;

        const currentValue = select.value;
        select.innerHTML = '<option value="">Select Category</option>';
        categories.forEach(cat => {
            select.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
        });
        if (currentValue) {
            select.value = currentValue;
        }
    });
}

async function handleAddCategory(e) {
    e.preventDefault();
    const form = e.target;
    const name = form.querySelector('#category-name').value.trim();
    const color = form.querySelector('#category-color').value;

    if (!name) {
        alert('Please enter a category name.');
        return;
    }

    try {
        const result = await apiCall('/categories', 'POST', { name, color });
        if (result) {
            form.reset();
            await loadCategories();
            await loadDashboard();
            alert('Category added successfully.');
        }
    } catch (error) {
        alert(error.message || 'Unable to add category.');
    }
}

async function editCategory(id) {
    const target = categories.find(c => c.id === id);
    if (!target) return;

    const newName = prompt('Enter new category name:', target.name);
    if (!newName) return;

    const newColor = prompt('Enter color (hex code, e.g., #3498db):', target.color);
    if (!newColor) return;

    const result = await apiCall(`/categories/${id}`, 'PUT', { name: newName.trim(), color: newColor });
    if (result) {
        await loadCategories();
        await loadDashboard();
    }
}

async function deleteCategory(id) {
    if (!confirm('Are you sure you want to delete this category?')) return;

    const result = await apiCall(`/categories/${id}`, 'DELETE');
    if (result) {
        await loadCategories();
        await loadDashboard();
    }
}

// Expenses
async function loadExpenses() {
    const startDate = document.getElementById('filter-start-date').value;
    const endDate = document.getElementById('filter-end-date').value;
    const categoryId = document.getElementById('filter-category').value;

    let endpoint = '/expenses';
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (categoryId) params.append('category_id', categoryId);

    if (params.toString()) endpoint += '?' + params.toString();

    const expenses = await apiCall(endpoint);

    const expensesList = document.getElementById('expenses-list');
    if (!expenses || expenses.length === 0) {
        expensesList.innerHTML = '<tr><td colspan="5">No expenses found</td></tr>';
        return;
    }

    let html = '';
    expenses.forEach(exp => {
        html += `
            <tr>
                <td>${exp.date}</td>
                <td>${exp.category_name}</td>
                <td>${exp.description}</td>
                <td>$${exp.amount.toFixed(2)}</td>
                <td>
                    <button class="btn-edit" onclick="editExpense(${exp.id})">Edit</button>
                    <button class="btn-delete" onclick="deleteExpense(${exp.id})">Delete</button>
                </td>
            </tr>
        `;
    });
    expensesList.innerHTML = html;
}

function openExpenseModal() {
    const modal = document.getElementById('expense-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.getElementById('modal-expense-date').value = new Date().toISOString().split('T')[0];
    syncExpenseCategorySelects();
}

function closeExpenseModal(event) {
    if (event && !event.target.classList.contains('modal')) return;
    document.getElementById('expense-modal').classList.add('hidden');
}

function syncExpenseCategorySelects() {
    const selects = ['expense-category', 'modal-expense-category'];
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        const currentValue = select.value;
        select.innerHTML = '<option value="">Select Category</option>';
        categories.forEach(cat => {
            select.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
        });
        if (currentValue) {
            select.value = currentValue;
        }
    });
}

async function handleAddExpense(e) {
    e.preventDefault();
    const form = e.target;
    const categoryField = form.id === 'modal-expense-form' ? '#modal-expense-category' : '#expense-category';
    const amountField = form.id === 'modal-expense-form' ? '#modal-expense-amount' : '#expense-amount';
    const dateField = form.id === 'modal-expense-form' ? '#modal-expense-date' : '#expense-date';
    const descriptionField = form.id === 'modal-expense-form' ? '#modal-expense-description' : '#expense-description';

    const category_id = form.querySelector(categoryField).value;
    const amount = form.querySelector(amountField).value;
    const date = form.querySelector(dateField).value;
    const description = form.querySelector(descriptionField).value;

    const result = await apiCall('/expenses', 'POST', {
        category_id: parseInt(category_id),
        amount: parseFloat(amount),
        date,
        description,
        is_recurring: 0
    });

    if (result) {
        form.reset();
        await loadExpenses();
        await loadDashboard();
        closeExpenseModal();
        if (document.getElementById('expense-category')) {
            document.getElementById('expense-category').value = '';
        }
    }
}

async function editExpense(id) {
    const expense = await apiCall(`/expenses/${id}`);
    if (!expense) return;

    const categoryId = prompt('Enter category ID:', expense.category_id);
    if (!categoryId) return;

    const amount = prompt('Enter amount:', expense.amount);
    if (!amount) return;

    const date = prompt('Enter date (YYYY-MM-DD):', expense.date);
    if (!date) return;

    const description = prompt('Enter description:', expense.description);

    const result = await apiCall(`/expenses/${id}`, 'PUT', {
        category_id: parseInt(categoryId),
        amount: parseFloat(amount),
        date,
        description
    });

    if (result) {
        await loadExpenses();
        await loadDashboard();
    }
}

async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) return;

    const result = await apiCall(`/expenses/${id}`, 'DELETE');
    if (result) {
        await loadExpenses();
        await loadDashboard();
    }
}

// Budgets
async function loadBudgets() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const monthInput = document.getElementById('budget-month');
    const yearInput = document.getElementById('budget-year');
    if (monthInput && !monthInput.value) monthInput.value = month;
    if (yearInput && !yearInput.value) yearInput.value = year;

    const budgets = (await apiCall(`/budgets/progress/${month}/${year}`)) || [];

    const budgetProgress = document.getElementById('budget-progress');
    if (!budgets.length) {
        budgetProgress.innerHTML = '<p>No budgets set for this month. Create one from the form above.</p>';
        return;
    }

    let html = '';
    budgets.forEach(budget => {
        const percentage = Math.min(budget.percentage, 100);
        const barClass = budget.percentage > 100 ? 'danger' : budget.percentage > 80 ? 'warning' : '';

        html += `
            <div class="budget-card">
                <div class="budget-header">
                    <h4>${budget.category_name}</h4>
                    <button onclick="deleteBudget(${budget.id})">Delete</button>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill ${barClass}" style="width: ${percentage}%">
                        ${Math.round(budget.percentage)}%
                    </div>
                </div>
                <div class="budget-stats">
                    <div>
                        <strong>Spent</strong><br>
                        $${budget.spent.toFixed(2)}
                    </div>
                    <div>
                        <strong>Limit</strong><br>
                        $${budget.limit_amount.toFixed(2)}
                    </div>
                    <div>
                        <strong>Remaining</strong><br>
                        $${Math.max(0, budget.remaining).toFixed(2)}
                    </div>
                </div>
            </div>
        `;
    });
    budgetProgress.innerHTML = html;
}

async function handleAddBudget(e) {
    e.preventDefault();
    const form = e.target;
    const category_id = form.querySelector('#budget-category').value;
    const limit_amount = form.querySelector('#budget-amount').value;
    const month = form.querySelector('#budget-month').value;
    const year = form.querySelector('#budget-year').value;

    if (!category_id || !limit_amount || !month || !year) {
        alert('Please fill out all budget fields.');
        return;
    }

    try {
        const result = await apiCall('/budgets', 'POST', {
            category_id: parseInt(category_id),
            limit_amount: parseFloat(limit_amount),
            month: parseInt(month),
            year: parseInt(year)
        });

        if (result) {
            form.reset();
            await loadBudgets();
            await loadDashboard();
            alert('Budget saved successfully.');
        }
    } catch (error) {
        alert(error.message || 'Unable to save budget.');
    }
}

async function deleteBudget(id) {
    if (!confirm('Are you sure you want to delete this budget?')) return;

    const result = await apiCall(`/budgets/${id}`, 'DELETE');
    if (result) {
        await loadBudgets();
        await loadDashboard();
    }
}

// Reports
async function loadReports() {
    const monthInput = document.getElementById('report-month');
    const yearInput = document.getElementById('report-year');

    if (!monthInput.value) {
        monthInput.value = new Date().getMonth() + 1;
    }
    if (!yearInput.value) {
        yearInput.value = new Date().getFullYear();
    }

    await loadMonthlyChart();
    await loadYearlyChart();
}

async function loadMonthlyChart() {
    const month = document.getElementById('report-month').value;
    const year = document.getElementById('report-year').value;

    if (!month || !year) {
        alert('Please select both month and year');
        return;
    }

    const summary = (await apiCall(`/reports/summary/${month}/${year}`)) || { byCategory: [] };

    const ctx = document.getElementById('monthly-chart');
    if (!ctx) return;

    if (chartInstances.monthly) {
        chartInstances.monthly.destroy();
    }

    const labels = (summary.byCategory || []).map(item => item.name);
    const data = (summary.byCategory || []).map(item => item.total);

    chartInstances.monthly = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Expenses',
                data: data,
                backgroundColor: '#3498db'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

async function loadYearlyChart() {
    const year = document.getElementById('report-year').value;

    if (!year) {
        alert('Please select year');
        return;
    }

    const summary = (await apiCall(`/reports/yearly/${year}`)) || { byMonth: [] };

    const ctx = document.getElementById('yearly-chart');
    if (!ctx) return;

    if (chartInstances.yearly) {
        chartInstances.yearly.destroy();
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const labels = (summary.byMonth || []).map(item => monthNames[parseInt(item.month) - 1]);
    const data = (summary.byMonth || []).map(item => item.total);

    chartInstances.yearly = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Expenses',
                data: data,
                borderColor: '#3498db',
                backgroundColor: '#3498db20',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: true }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

async function exportCSV() {
    const month = document.getElementById('report-month').value;
    const year = document.getElementById('report-year').value;

    if (!month || !year) {
        alert('Please select both month and year');
        return;
    }

    window.location.href = `${API_URL}/reports/export/csv/${month}/${year}`;
}

async function exportPDF() {
    const month = document.getElementById('report-month').value;
    const year = document.getElementById('report-year').value;

    if (!month || !year) {
        alert('Please select both month and year');
        return;
    }

    window.location.href = `${API_URL}/reports/export/pdf/${month}/${year}`;
}
