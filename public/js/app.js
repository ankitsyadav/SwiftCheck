// Toast Notification System
class ToastNotification {
    constructor() {
        this.container = document.getElementById('toast-container');
    }

    show(message, type = 'info', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        
        let icon = 'fas fa-info-circle';
        if (type === 'success') icon = 'fas fa-check-circle';
        if (type === 'error') icon = 'fas fa-exclamation-circle';

        toast.innerHTML = `
            <i class="toast-icon ${icon}"></i>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        this.container.appendChild(toast);

        if (duration > 0) {
            setTimeout(() => {
                toast.style.animation = 'slideInRight 0.4s ease reverse';
                setTimeout(() => toast.remove(), 400);
            }, duration);
        }
    }

    success(message) { this.show(message, 'success'); }
    error(message) { this.show(message, 'error'); }
    info(message) { this.show(message, 'info'); }
}

const toast = new ToastNotification();
let checksChart = null;

async function fetchJson(url, opts = {}) {
    try {
        const res = await fetch(url, opts);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (error) {
        toast.error(`Error: ${error.message}`);
        throw error;
    }
}

async function loadUrls() {
    try {
        const urls = await fetchJson('/api/urls');
        const list = document.getElementById('url-list');
        
        if (!urls || urls.length === 0) {
            list.innerHTML = '<div class="empty-state"><i class="fas fa-plus-circle"></i><p>No URLs yet</p></div>';
            return;
        }

        list.innerHTML = urls.map(u => `
            <div class="url-item">
                <div class="url-item-content">
                    <div class="url-text"><i class="fas fa-globe"></i> ${u.url}</div>
                    <div class="url-id">ID: ${u.id}</div>
                </div>
                <button onclick="deleteUrl('${u.id}')" title="Delete"><i class="fas fa-trash-alt"></i></button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading URLs:', error);
    }
}

async function deleteUrl(id) {
    if (!confirm('Delete this URL?')) return;
    try {
        await fetch(`/api/urls/${id}`, { method: 'DELETE' });
        toast.success('URL deleted!');
        loadUrls();
    } catch (error) {
        toast.error('Failed to delete URL');
    }
}

document.getElementById('add-btn').addEventListener('click', async () => {
    const input = document.getElementById('url-input');
    const url = input.value.trim();
    if (!url) {
        toast.error('Enter a valid URL');
        return;
    }

    try {
        const btn = document.getElementById('add-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Adding...';

        await fetchJson('/api/urls', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });

        toast.success('URL added!');
        input.value = '';
        await loadUrls();
    } catch (error) {
        toast.error('Failed to add URL');
    } finally {
        const btn = document.getElementById('add-btn');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-plus"></i> Add';
    }
});

function renderTimeline(checks) {
    const timeline = document.getElementById('checks-timeline');
    if (!checks || checks.length === 0) {
        timeline.innerHTML = '<div class="empty-state" style="padding: 30px 20px;"><i class="fas fa-history"></i><p>No check history</p></div>';
        return;
    }

    timeline.innerHTML = checks.slice(-15).reverse().map(check => {
        const status = check.ok ? 'success' : 'error';
        const icon = check.ok ? '✓' : '✗';
        const statusText = check.ok ? 'UP' : 'DOWN';
        const time = new Date(check.ts).toLocaleTimeString();
        
        return `
            <div class="timeline-item ${status}">
                <div class="timeline-dot">${icon}</div>
                <div class="timeline-content">
                    <div class="timeline-url">${check.url}</div>
                    <div class="timeline-details">
                        <span><strong>${statusText}</strong></span>
                        <span>Code: ${check.status || 'N/A'}</span>
                        <span>${check.time}ms</span>
                        <span>${time}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function updateChart(checks) {
    const ctx = document.getElementById('checks-chart');
    if (!ctx) return;

    if (!checks || checks.length === 0) {
        if (checksChart) checksChart.destroy();
        checksChart = null;
        return;
    }

    const hourlyData = {};
    checks.forEach(check => {
        const hour = new Date(check.ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        if (!hourlyData[hour]) hourlyData[hour] = { total: 0, success: 0 };
        hourlyData[hour].total++;
        if (check.ok) hourlyData[hour].success++;
    });

    const labels = Object.keys(hourlyData).slice(-12);
    const data = labels.map(label => Math.round((hourlyData[label].success / hourlyData[label].total) * 100));

    if (checksChart) checksChart.destroy();

    checksChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Uptime %',
                data: data,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#667eea',
                pointBorderColor: 'white',
                pointBorderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: true, labels: { font: { family: "'Poppins', sans-serif", size: 12 }, color: '#667eea' } } },
            scales: {
                y: { beginAtZero: true, max: 100, ticks: { color: '#999', callback: function(v) { return v + '%'; } } },
                x: { ticks: { color: '#999', maxRotation: 45, minRotation: 0 } }
            }
        }
    });
}

document.getElementById('run-checks').addEventListener('click', async () => {
    try {
        const btn = document.getElementById('run-checks');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Running...';
        const checks = await fetchJson('/api/checks/run', { method: 'POST' });
        renderTimeline(checks);
        updateChart(checks);
        toast.success('Checks completed!');
    } catch (error) {
        toast.error('Failed to run checks');
    } finally {
        const btn = document.getElementById('run-checks');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-play"></i> Run Checks';
    }
});

async function loadChecks() {
    try {
        const checks = await fetchJson('/api/checks');
        renderTimeline(checks);
        updateChart(checks);
    } catch (error) {
        console.error('Error:', error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadUrls();
    loadChecks();
    toast.info('SwiftCheck ready!');
});

setInterval(loadChecks, 15000);
