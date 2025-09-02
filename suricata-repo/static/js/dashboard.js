// Dashboard JavaScript - Cybersecurity Portal
// Real-time updates and interactive features

// Global variables
let updateInterval;
let toastContainer;
let isRealTimeEnabled = true;

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    initializeTheme();
    setupToastContainer();
    startRealTimeUpdates();
    updateLastUpdateTime();
});

// Initialize dashboard components
function initializeDashboard() {
    console.log('🔒 Suricata Security Portal initialized');
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize tooltips
    initializeTooltips();
    
    // Check system status
    checkSystemStatus();
}

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    updateThemeButtons(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    updateThemeButtons(theme);
}

function updateThemeButtons(currentTheme) {
    const lightBtn = document.getElementById('lightTheme');
    const darkBtn = document.getElementById('darkTheme');
    
    if (lightBtn && darkBtn) {
        lightBtn.classList.toggle('active', currentTheme === 'light');
        darkBtn.classList.toggle('active', currentTheme === 'dark');
    }
}

// Auto theme based on system preference (optional)
function detectSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
    } else {
        setTheme('light');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Auto-update toggle
    const autoRefreshCheckbox = document.getElementById('autoRefresh');
    if (autoRefreshCheckbox) {
        autoRefreshCheckbox.addEventListener('change', toggleRealTimeUpdates);
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Window visibility change
    document.addEventListener('visibilitychange', handleVisibilityChange);
}

// Initialize Bootstrap tooltips
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[title]'));
    tooltipTriggerList.map(function(tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Setup toast notification container
function setupToastContainer() {
    if (!document.getElementById('toastContainer')) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.className = 'position-fixed bottom-0 end-0 p-3';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    } else {
        toastContainer = document.getElementById('toastContainer');
    }
}

// Show toast notification
function showToast(message, type = 'info', duration = 4000) {
    const toastId = 'toast_' + Date.now();
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-triangle',
        warning: 'fas fa-exclamation-circle',
        info: 'fas fa-info-circle'
    };
    
    const colorMap = {
        success: 'text-bg-success',
        error: 'text-bg-danger',
        warning: 'text-bg-warning',
        info: 'text-bg-info'
    };
    
    const toastHTML = `
        <div id="${toastId}" class="toast ${colorMap[type] || colorMap.info}" role="alert">
            <div class="toast-header">
                <i class="${iconMap[type] || iconMap.info} me-2"></i>
                <strong class="me-auto">Security Portal</strong>
                <small class="text-muted">${new Date().toLocaleTimeString()}</small>
                <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    
    const toastElement = document.getElementById(toastId);
    const bsToast = new bootstrap.Toast(toastElement, { delay: duration });
    bsToast.show();
    
    // Remove toast element after it's hidden
    toastElement.addEventListener('hidden.bs.toast', function() {
        toastElement.remove();
    });
}

// Real-time updates
function startRealTimeUpdates() {
    if (!isRealTimeEnabled) return;
    
    updateInterval = setInterval(() => {
        updateSystemStatus();
        updateLastUpdateTime();
    }, 30000); // Update every 30 seconds
    
    console.log('🔄 Real-time updates started');
}

function stopRealTimeUpdates() {
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
        console.log('⏸️ Real-time updates stopped');
    }
}

function toggleRealTimeUpdates() {
    isRealTimeEnabled = !isRealTimeEnabled;
    
    if (isRealTimeEnabled) {
        startRealTimeUpdates();
        showToast('Real-time updates enabled', 'success');
    } else {
        stopRealTimeUpdates();
        showToast('Real-time updates disabled', 'warning');
    }
}

// Update system status indicators
function updateSystemStatus() {
    fetch('/api/status')
        .then(response => response.json())
        .then(data => {
            updateStatusIndicators(data);
        })
        .catch(error => {
            console.error('Failed to update system status:', error);
            updateStatusIndicator('error');
        });
}

function updateStatusIndicators(data) {
    const statusIndicator = document.getElementById('status-indicator');
    const footerStatus = document.getElementById('footer-status');
    
    if (data.status === 'running') {
        if (statusIndicator) {
            statusIndicator.className = 'badge bg-success me-2';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i> Online';
        }
        if (footerStatus) {
            footerStatus.className = 'text-success';
            footerStatus.textContent = 'Active';
        }
    } else {
        if (statusIndicator) {
            statusIndicator.className = 'badge bg-danger me-2';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i> Offline';
        }
        if (footerStatus) {
            footerStatus.className = 'text-danger';
            footerStatus.textContent = 'Error';
        }
    }
}

function updateStatusIndicator(status) {
    const statusIndicator = document.getElementById('status-indicator');
    if (!statusIndicator) return;
    
    switch (status) {
        case 'online':
            statusIndicator.className = 'badge bg-success me-2';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i> Online';
            break;
        case 'error':
            statusIndicator.className = 'badge bg-danger me-2';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i> Error';
            break;
        default:
            statusIndicator.className = 'badge bg-warning me-2';
            statusIndicator.innerHTML = '<i class="fas fa-circle"></i> Unknown';
    }
}

// Update last update time
function updateLastUpdateTime() {
    const updateTimeElement = document.getElementById('update-time');
    if (updateTimeElement) {
        updateTimeElement.textContent = new Date().toLocaleTimeString();
    }
}

// System status check
function checkSystemStatus() {
    fetch('/api/status')
        .then(response => response.json())
        .then(data => {
            console.log('✅ System status:', data);
            updateStatusIndicators(data);
        })
        .catch(error => {
            console.error('❌ System status check failed:', error);
            updateStatusIndicator('error');
        });
}

// Keyboard shortcuts
function handleKeyboardShortcuts(event) {
    // Ctrl/Cmd + R: Refresh
    if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
        event.preventDefault();
        location.reload();
        return;
    }
    
    // Ctrl/Cmd + Shift + S: Quick scan
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'S') {
        event.preventDefault();
        if (typeof scanNetwork === 'function') {
            scanNetwork();
        }
        return;
    }
    
    // Escape: Close modals
    if (event.key === 'Escape') {
        const modals = document.querySelectorAll('.modal.show');
        modals.forEach(modal => {
            const bsModal = bootstrap.Modal.getInstance(modal);
            if (bsModal) bsModal.hide();
        });
    }
}

// Handle page visibility changes
function handleVisibilityChange() {
    if (document.hidden) {
        // Page is hidden, reduce update frequency
        stopRealTimeUpdates();
    } else {
        // Page is visible again, resume normal updates
        if (isRealTimeEnabled) {
            startRealTimeUpdates();
            updateSystemStatus();
        }
    }
}

// Utility functions
function formatTimestamp(timestamp) {
    if (!timestamp) return 'N/A';
    
    const date = new Date(timestamp);
    return date.toLocaleString();
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getSeverityClass(severity) {
    if (severity <= 2) return 'text-danger';
    if (severity === 3) return 'text-warning';
    return 'text-info';
}

function getSeverityIcon(severity) {
    if (severity <= 2) return 'fas fa-exclamation-triangle';
    if (severity === 3) return 'fas fa-exclamation';
    return 'fas fa-info';
}

// Chart utilities
function createStatusChart(canvas, percentage, color) {
    if (!canvas) return;
    
    new Chart(canvas, {
        type: 'doughnut',
        data: {
            datasets: [{
                data: [percentage, 100 - percentage],
                backgroundColor: [color, '#333'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            cutout: '75%'
        }
    });
}

// API helper functions
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(endpoint, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

// Export functions for use in other scripts
window.dashboard = {
    showToast,
    updateSystemStatus,
    toggleRealTimeUpdates,
    formatTimestamp,
    formatBytes,
    getSeverityClass,
    getSeverityIcon,
    createStatusChart,
    apiCall
};

// Global utility functions
window.showToast = showToast;
window.updateLastUpdate = updateLastUpdateTime;
window.formatTimestamp = formatTimestamp;
window.formatBytes = formatBytes;

console.log('🚀 Dashboard utilities loaded');
