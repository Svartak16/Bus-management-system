// ============================================
// script.js - Frontend JavaScript
// ============================================

// API Base URL - Change this to your server URL in production
const API_BASE = 'http://localhost:3000';

// ============================================
// Utility Functions
// ============================================

// Show alert message
function showAlert(containerId, message, type = 'error') {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.className = `alert alert-${type} show`;
    el.innerHTML = `<span>${type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '❌'}</span> ${message}`;
    setTimeout(() => el.classList.remove('show'), 5000);
}

// Get auth token from localStorage
function getToken() {
    return localStorage.getItem('busms_token');
}

// Get current user
function getUser() {
    const u = localStorage.getItem('busms_user');
    return u ? JSON.parse(u) : null;
}

// Check if user is logged in
function isLoggedIn() {
    return !!getToken();
}

// Check if user is admin
function isAdmin() {
    const user = getUser();
    return user && user.role === 'admin';
}

// Logout function
function logout() {
    localStorage.removeItem('busms_token');
    localStorage.removeItem('busms_user');
    window.location.href = 'index.html';
}

// API fetch helper with auth
async function apiFetch(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers
    };
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });
    return response.json();
}

// Format time to 12hr format
function formatTime(time) {
    if (!time) return '-';
    const [h, m] = time.split(':');
    const hr = parseInt(h);
    const ampm = hr >= 12 ? 'PM' : 'AM';
    const hr12 = hr % 12 || 12;
    return `${hr12}:${m} ${ampm}`;
}

// Format date
function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ============================================
// Navigation Setup
// ============================================
function setupNav() {
    const user = getUser();
    const navLinks = document.getElementById('navLinks');
    const userGreeting = document.getElementById('userGreeting');

    if (!navLinks) return;

    // Update greeting
    if (userGreeting && user) {
        userGreeting.textContent = `Hi, ${user.name.split(' ')[0]}!`;
        userGreeting.style.display = 'block';
    }

    // Show/hide admin link
    const adminLink = document.getElementById('adminNavLink');
    if (adminLink) adminLink.style.display = isAdmin() ? '' : 'none';

    // Show/hide auth links
    const loginLinks = document.querySelectorAll('.show-logged-out');
    const logoutLinks = document.querySelectorAll('.show-logged-in');
    loginLinks.forEach(el => el.style.display = isLoggedIn() ? 'none' : '');
    logoutLinks.forEach(el => el.style.display = isLoggedIn() ? '' : 'none');

    // Hamburger menu
    const hamburger = document.getElementById('hamburger');
    if (hamburger) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('open');
        });
    }
}

// ============================================
// HOME PAGE
// ============================================
async function initHomePage() {
    setupNav();

    // Animate stats counter
    document.querySelectorAll('.count-up').forEach(el => {
        const target = parseInt(el.dataset.target);
        let current = 0;
        const step = target / 50;
        const timer = setInterval(() => {
            current = Math.min(current + step, target);
            el.textContent = Math.floor(current) + (el.dataset.suffix || '');
            if (current >= target) clearInterval(timer);
        }, 30);
    });

    // Search form
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const source = document.getElementById('searchSource').value;
            const destination = document.getElementById('searchDest').value;
            window.location.href = `buses.html?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}`;
        });
    }

    // Load featured buses
    await loadFeaturedBuses();
}

async function loadFeaturedBuses() {
    const container = document.getElementById('featuredBuses');
    if (!container) return;

    try {
        const data = await apiFetch('/buses');
        if (data.success && data.buses.length > 0) {
            const buses = data.buses.slice(0, 3);
            container.innerHTML = buses.map(bus => renderBusCard(bus, true)).join('');
        }
    } catch (e) {
        console.error('Error loading buses:', e);
    }
}

// ============================================
// BUSES PAGE
// ============================================
async function initBusesPage() {
    setupNav();

    // Get URL params for pre-filled search
    const params = new URLSearchParams(window.location.search);
    const source = params.get('source') || '';
    const destination = params.get('destination') || '';

    if (source) document.getElementById('filterSource').value = source;
    if (destination) document.getElementById('filterDest').value = destination;

    // Load buses
    await loadBuses(source, destination);

    // Search filter
    document.getElementById('filterForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const s = document.getElementById('filterSource').value;
        const d = document.getElementById('filterDest').value;
        await loadBuses(s, d);
    });

    // Clear filters
    document.getElementById('clearFilter')?.addEventListener('click', async () => {
        document.getElementById('filterSource').value = '';
        document.getElementById('filterDest').value = '';
        await loadBuses('', '');
    });
}

async function loadBuses(source = '', destination = '') {
    const container = document.getElementById('busesContainer');
    if (!container) return;

    container.innerHTML = '<div class="spinner"></div>';

    try {
        let url = '/buses';
        const params = [];
        if (source) params.push(`source=${encodeURIComponent(source)}`);
        if (destination) params.push(`destination=${encodeURIComponent(destination)}`);
        if (params.length) url += '?' + params.join('&');

        const data = await apiFetch(url);

        if (!data.success) throw new Error(data.message);

        // Update count
        const countEl = document.getElementById('busCount');
        if (countEl) countEl.textContent = `${data.buses.length} bus${data.buses.length !== 1 ? 'es' : ''} found`;

        if (data.buses.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1">
                    <div class="empty-icon">🔍</div>
                    <h3>No buses found</h3>
                    <p>Try different source or destination</p>
                    <button class="btn btn-primary" onclick="document.getElementById('clearFilter').click()">Clear Filters</button>
                </div>`;
            return;
        }

        container.innerHTML = data.buses.map(bus => renderBusCard(bus)).join('');

    } catch (error) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1">
                <div class="empty-icon">⚠️</div>
                <h3>Error loading buses</h3>
                <p>${error.message}</p>
            </div>`;
    }
}

// Render a bus card
function renderBusCard(bus, isPreview = false) {
    const badgeClass = bus.bus_type === 'Sleeper' ? 'sleeper' :
        bus.bus_type === 'Non-AC' ? 'non-ac' :
        bus.bus_type === 'Semi-Sleeper' ? 'semi' : '';

    return `
    <div class="bus-card">
        <div class="bus-card-header">
            <div>
                <div class="bus-name">${bus.bus_name}</div>
                <div class="bus-number">${bus.bus_number}</div>
            </div>
            <span class="bus-badge ${badgeClass}">${bus.bus_type}</span>
        </div>
        <div class="bus-route">
            <div class="route-city">${bus.source}</div>
            <div class="route-arrow">
                <div class="route-time">${formatTime(bus.departure_time)} → ${formatTime(bus.arrival_time)}</div>
                <div class="route-line"></div>
            </div>
            <div class="route-city">${bus.destination}</div>
        </div>
        <div class="bus-meta">
            <div class="meta-item">
                <span class="meta-label">Price</span>
                <span class="meta-value price-value">₹${bus.price}</span>
            </div>
            <div class="meta-item">
                <span class="meta-label">Seats Left</span>
                <span class="meta-value seats-value">${bus.seats_available}</span>
            </div>
        </div>
        ${!isPreview ? `
        <button class="btn btn-primary btn-full" onclick="bookBus(${bus.id})">
            🎫 Book Now
        </button>` : `
        <a href="buses.html" class="btn btn-secondary btn-full">View All</a>`}
    </div>`;
}

function bookBus(busId) {
    if (!isLoggedIn()) {
        alert('Please login to book a ticket!');
        window.location.href = 'login.html';
        return;
    }
    window.location.href = `booking.html?busId=${busId}`;
}

// ============================================
// BOOKING PAGE
// ============================================
async function initBookingPage() {
    setupNav();

    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const busId = params.get('busId');
    if (!busId) {
        window.location.href = 'buses.html';
        return;
    }

    // Load bus details
    const data = await apiFetch(`/buses/${busId}`);
    if (!data.success) {
        window.location.href = 'buses.html';
        return;
    }

    const bus = data.bus;
    renderBusSummary(bus);

    // Set today as min travel date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('travelDate').min = today;
    document.getElementById('travelDate').value = today;

    // Pre-fill passenger name from user profile
    const user = getUser();
    if (user) document.getElementById('passengerName').value = user.name;

    // Handle form submit
    document.getElementById('bookingForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitBooking(busId, bus);
    });
}

function renderBusSummary(bus) {
    const container = document.getElementById('busSummary');
    if (!container) return;

    container.innerHTML = `
        <div class="summary-row">
            <span class="summary-label">Bus Name</span>
            <span class="summary-value">${bus.bus_name}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">Type</span>
            <span class="summary-value">${bus.bus_type}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">Route</span>
            <span class="summary-value">${bus.source} → ${bus.destination}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">Departure</span>
            <span class="summary-value">${formatTime(bus.departure_time)}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">Seats Available</span>
            <span class="summary-value" style="color:var(--accent)">${bus.seats_available}</span>
        </div>
        <div class="summary-row">
            <span class="summary-label">Fare</span>
            <span class="summary-value summary-total">₹${bus.price}</span>
        </div>
    `;

    document.getElementById('totalAmount').textContent = `₹${bus.price}`;
}

async function submitBooking(busId, bus) {
    const btn = document.getElementById('bookBtn');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    const formData = {
        bus_id: busId,
        passenger_name: document.getElementById('passengerName').value,
        passenger_age: parseInt(document.getElementById('passengerAge').value),
        passenger_gender: document.getElementById('passengerGender').value,
        travel_date: document.getElementById('travelDate').value
    };

    try {
        const data = await apiFetch('/book', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        if (data.success) {
            showAlert('bookingAlert', `🎉 Booking confirmed! Seat: ${data.booking.seat_number}`, 'success');
            document.getElementById('bookingForm').reset();
            setTimeout(() => window.location.href = 'mybookings.html', 2000);
        } else {
            showAlert('bookingAlert', data.message || 'Booking failed');
            btn.disabled = false;
            btn.textContent = '🎫 Confirm Booking';
        }
    } catch (e) {
        showAlert('bookingAlert', 'Server error. Please try again.');
        btn.disabled = false;
        btn.textContent = '🎫 Confirm Booking';
    }
}

// ============================================
// MY BOOKINGS PAGE
// ============================================
async function initMyBookingsPage() {
    setupNav();

    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    await loadMyBookings();
}

async function loadMyBookings() {
    const container = document.getElementById('bookingsContainer');
    if (!container) return;

    container.innerHTML = '<div class="spinner"></div>';

    try {
        const data = await apiFetch('/mybookings');

        if (!data.success) throw new Error(data.message);

        if (data.bookings.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🎫</div>
                    <h3>No bookings yet</h3>
                    <p>Book your first ticket and start traveling!</p>
                    <a href="buses.html" class="btn btn-primary">Browse Buses</a>
                </div>`;
            return;
        }

        container.innerHTML = data.bookings.map(b => `
            <div class="booking-item">
                <div class="booking-item-header">
                    <span class="booking-id">Booking #${b.id}</span>
                    <span class="status-badge status-${b.status}">${b.status}</span>
                </div>
                <div class="booking-details">
                    <div class="detail-item">
                        <div class="detail-label">Bus</div>
                        <div class="detail-value">${b.bus_name}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Route</div>
                        <div class="detail-value">${b.source} → ${b.destination}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Passenger</div>
                        <div class="detail-value">${b.passenger_name}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Seat</div>
                        <div class="detail-value" style="color:var(--accent)">${b.seat_number}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Travel Date</div>
                        <div class="detail-value">${formatDate(b.travel_date)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Departure</div>
                        <div class="detail-value">${formatTime(b.departure_time)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Amount</div>
                        <div class="detail-value" style="color:var(--success)">₹${b.total_amount}</div>
                    </div>
                    ${b.status === 'confirmed' ? `
                    <div class="detail-item" style="align-self:end">
                        <button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.id})">
                            ✕ Cancel
                        </button>
                    </div>` : ''}
                </div>
            </div>
        `).join('');

    } catch (error) {
        container.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error loading bookings</h3><p>${error.message}</p></div>`;
    }
}

async function cancelBooking(bookingId) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    try {
        const data = await apiFetch(`/cancel/${bookingId}`, { method: 'PUT' });
        if (data.success) {
            alert('Booking cancelled successfully!');
            await loadMyBookings();
        } else {
            alert(data.message || 'Failed to cancel booking');
        }
    } catch (e) {
        alert('Server error. Please try again.');
    }
}

// ============================================
// LOGIN PAGE
// ============================================
function initLoginPage() {
    if (isLoggedIn()) {
        window.location.href = isAdmin() ? 'admin.html' : 'index.html';
        return;
    }

    document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('loginBtn');
        btn.disabled = true;
        btn.textContent = 'Logging in...';

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        try {
            const data = await apiFetch('/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            if (data.success) {
                localStorage.setItem('busms_token', data.token);
                localStorage.setItem('busms_user', JSON.stringify(data.user));
                showAlert('loginAlert', 'Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = data.user.role === 'admin' ? 'admin.html' : 'index.html';
                }, 1000);
            } else {
                showAlert('loginAlert', data.message || 'Login failed');
                btn.disabled = false;
                btn.textContent = 'Login';
            }
        } catch (e) {
            showAlert('loginAlert', 'Server error. Please try again.');
            btn.disabled = false;
            btn.textContent = 'Login';
        }
    });
}

// ============================================
// REGISTER PAGE
// ============================================
function initRegisterPage() {
    if (isLoggedIn()) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('registerBtn');
        btn.disabled = true;
        btn.textContent = 'Creating account...';

        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (password !== confirmPassword) {
            showAlert('registerAlert', 'Passwords do not match');
            btn.disabled = false;
            btn.textContent = 'Create Account';
            return;
        }

        try {
            const data = await apiFetch('/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, password })
            });

            if (data.success) {
                showAlert('registerAlert', 'Account created! Redirecting to login...', 'success');
                setTimeout(() => window.location.href = 'login.html', 1500);
            } else {
                showAlert('registerAlert', data.message || 'Registration failed');
                btn.disabled = false;
                btn.textContent = 'Create Account';
            }
        } catch (e) {
            showAlert('registerAlert', 'Server error. Please try again.');
            btn.disabled = false;
            btn.textContent = 'Create Account';
        }
    });
}

// ============================================
// ADMIN PAGE
// ============================================
async function initAdminPage() {
    setupNav();

    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = 'login.html';
        return;
    }

    // Sidebar navigation
    document.querySelectorAll('.sidebar-nav a[data-section]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            showAdminSection(section);
            document.querySelectorAll('.sidebar-nav a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // Load default section
    await showAdminSection('dashboard');
    await loadAdminBuses();
    await loadAdminBookings();

    // Add bus form
    document.getElementById('addBusForm')?.addEventListener('submit', handleAddBus);
}

function showAdminSection(name) {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.getElementById(`section-${name}`)?.classList.add('active');
}

async function loadAdminDashboard() {
    try {
        const [busData, bookingData] = await Promise.all([
            apiFetch('/buses/all'),
            apiFetch('/allbookings')
        ]);

        if (busData.success) document.getElementById('totalBuses').textContent = busData.buses.length;
        if (bookingData.success) {
            document.getElementById('totalBookings').textContent = bookingData.bookings.length;
            const revenue = bookingData.bookings
                .filter(b => b.status === 'confirmed')
                .reduce((sum, b) => sum + parseFloat(b.total_amount), 0);
            document.getElementById('totalRevenue').textContent = `₹${revenue.toFixed(0)}`;
        }
    } catch (e) { console.error(e); }
}

async function loadAdminBuses() {
    const tbody = document.getElementById('adminBusesTable');
    if (!tbody) return;

    try {
        const data = await apiFetch('/buses/all');
        if (!data.success) return;

        tbody.innerHTML = data.buses.map(bus => `
            <tr>
                <td>#${bus.id}</td>
                <td>${bus.bus_name}</td>
                <td style="font-family:monospace;font-size:0.8rem">${bus.bus_number}</td>
                <td>${bus.source} → ${bus.destination}</td>
                <td>${formatTime(bus.departure_time)}</td>
                <td>₹${bus.price}</td>
                <td><span style="color:var(--accent)">${bus.seats_available}/${bus.total_seats}</span></td>
                <td>${bus.bus_type}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editBus(${bus.id})">✏️ Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteBus(${bus.id}, '${bus.bus_name}')">🗑️ Del</button>
                </td>
            </tr>
        `).join('');

        // Also update dashboard stats
        document.getElementById('totalBuses').textContent = data.buses.length;
    } catch (e) { console.error(e); }
}

async function loadAdminBookings() {
    const tbody = document.getElementById('adminBookingsTable');
    if (!tbody) return;

    try {
        const data = await apiFetch('/allbookings');
        if (!data.success) return;

        tbody.innerHTML = data.bookings.map(b => `
            <tr>
                <td>#${b.id}</td>
                <td>${b.user_name}<br><small style="color:var(--text-muted)">${b.user_email}</small></td>
                <td>${b.bus_name}</td>
                <td>${b.source} → ${b.destination}</td>
                <td>${b.passenger_name}</td>
                <td style="color:var(--accent)">${b.seat_number}</td>
                <td>${formatDate(b.travel_date)}</td>
                <td style="color:var(--success)">₹${b.total_amount}</td>
                <td><span class="status-badge status-${b.status}">${b.status}</span></td>
            </tr>
        `).join('');

        const confirmed = data.bookings.filter(b => b.status === 'confirmed');
        const revenue = confirmed.reduce((s, b) => s + parseFloat(b.total_amount), 0);
        document.getElementById('totalBookings').textContent = data.bookings.length;
        document.getElementById('totalRevenue').textContent = `₹${revenue.toFixed(0)}`;
    } catch (e) { console.error(e); }
}

async function handleAddBus(e) {
    e.preventDefault();
    const btn = document.getElementById('addBusBtn');
    btn.disabled = true;
    btn.textContent = 'Adding...';

    const formData = {
        bus_name: document.getElementById('busName').value,
        bus_number: document.getElementById('busNumber').value,
        source: document.getElementById('busSource').value,
        destination: document.getElementById('busDest').value,
        departure_time: document.getElementById('busDeparture').value,
        arrival_time: document.getElementById('busArrival').value,
        price: parseFloat(document.getElementById('busPrice').value),
        seats_available: parseInt(document.getElementById('busSeats').value),
        total_seats: parseInt(document.getElementById('busSeats').value),
        bus_type: document.getElementById('busType').value
    };

    try {
        const data = await apiFetch('/buses/addBus', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        if (data.success) {
            showAlert('addBusAlert', 'Bus added successfully!', 'success');
            document.getElementById('addBusForm').reset();
            await loadAdminBuses();
        } else {
            showAlert('addBusAlert', data.message || 'Failed to add bus');
        }
    } catch (e) {
        showAlert('addBusAlert', 'Server error. Please try again.');
    } finally {
        btn.disabled = false;
        btn.textContent = '➕ Add Bus';
    }
}

async function editBus(busId) {
    const data = await apiFetch(`/buses/${busId}`);
    if (!data.success) return;

    const bus = data.bus;
    const modal = document.getElementById('editBusModal');

    // Fill form
    document.getElementById('editBusId').value = bus.id;
    document.getElementById('editBusName').value = bus.bus_name;
    document.getElementById('editBusNumber').value = bus.bus_number;
    document.getElementById('editBusSource').value = bus.source;
    document.getElementById('editBusDest').value = bus.destination;
    document.getElementById('editBusDeparture').value = bus.departure_time;
    document.getElementById('editBusArrival').value = bus.arrival_time;
    document.getElementById('editBusPrice').value = bus.price;
    document.getElementById('editBusSeats').value = bus.seats_available;
    document.getElementById('editTotalSeats').value = bus.total_seats;
    document.getElementById('editBusType').value = bus.bus_type;

    modal.classList.add('show');
}

function closeEditModal() {
    document.getElementById('editBusModal').classList.remove('show');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('editBusForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('editBusId').value;
        const btn = document.getElementById('editBusBtn');
        btn.disabled = true;
        btn.textContent = 'Updating...';

        const formData = {
            bus_name: document.getElementById('editBusName').value,
            bus_number: document.getElementById('editBusNumber').value,
            source: document.getElementById('editBusSource').value,
            destination: document.getElementById('editBusDest').value,
            departure_time: document.getElementById('editBusDeparture').value,
            arrival_time: document.getElementById('editBusArrival').value,
            price: parseFloat(document.getElementById('editBusPrice').value),
            seats_available: parseInt(document.getElementById('editBusSeats').value),
            total_seats: parseInt(document.getElementById('editTotalSeats').value),
            bus_type: document.getElementById('editBusType').value
        };

        try {
            const data = await apiFetch(`/buses/updateBus/${id}`, {
                method: 'PUT',
                body: JSON.stringify(formData)
            });

            if (data.success) {
                closeEditModal();
                await loadAdminBuses();
                alert('Bus updated successfully!');
            } else {
                alert(data.message || 'Update failed');
            }
        } catch (e) {
            alert('Server error. Please try again.');
        } finally {
            btn.disabled = false;
            btn.textContent = '💾 Update Bus';
        }
    });
});

async function deleteBus(busId, busName) {
    if (!confirm(`Delete bus "${busName}"? This cannot be undone.`)) return;

    try {
        const data = await apiFetch(`/buses/deleteBus/${busId}`, { method: 'DELETE' });
        if (data.success) {
            await loadAdminBuses();
            alert('Bus deleted successfully!');
        } else {
            alert(data.message || 'Delete failed');
        }
    } catch (e) {
        alert('Server error. Please try again.');
    }
}

// ============================================
// Auto-initialize based on page
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const page = window.location.pathname.split('/').pop() || 'index.html';

    if (page === '' || page === 'index.html') initHomePage();
    else if (page === 'buses.html') initBusesPage();
    else if (page === 'booking.html') initBookingPage();
    else if (page === 'mybookings.html') initMyBookingsPage();
    else if (page === 'login.html') initLoginPage();
    else if (page === 'register.html') initRegisterPage();
    else if (page === 'admin.html') initAdminPage();
});