// Application State
let feedData = null;
let selectedUpdate = null;
let currentFilter = 'all';
let searchQuery = '';
let currentTemplate = 'announcement';

// DOM Elements
const feedContainer = document.getElementById('feed-container');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const filterChipsContainer = document.getElementById('filter-chips');
const syncText = document.getElementById('sync-text');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const themeToggle = document.getElementById('theme-toggle');
const toastContainer = document.getElementById('toast-container');

// Composer DOM Elements
const composerEmpty = document.getElementById('composer-empty');
const composerActive = document.getElementById('composer-active');
const previewType = document.getElementById('composer-preview-type');
const previewDate = document.getElementById('composer-preview-date');
const previewText = document.getElementById('composer-preview-text');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountText = document.getElementById('char-count');
const charProgressBar = document.getElementById('char-progress-bar');
const deselectBtn = document.getElementById('deselect-btn');
const copyTweetBtn = document.getElementById('copy-tweet-btn');
const tweetBtn = document.getElementById('tweet-btn');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchFeed();
    setupEventListeners();
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    } else {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
}

function toggleTheme() {
    if (document.body.classList.contains('dark-theme')) {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        localStorage.setItem('theme', 'light');
        showToast('Switched to Light Mode', 'info');
    } else {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        localStorage.setItem('theme', 'dark');
        showToast('Switched to Dark Mode', 'info');
    }
}

// Fetch Feed API
async function fetchFeed(forceRefresh = false) {
    // Show loading spinner
    refreshIcon.classList.add('spin');
    refreshBtn.disabled = true;
    
    // Show shimmer loaders if we don't have data already
    if (!feedData) {
        showShimmers();
    }
    
    const url = forceRefresh ? '/api/feed?refresh=true' : '/api/feed';
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.error) {
            showToast(data.error, 'error');
            renderError(data.error);
        } else {
            feedData = data;
            syncText.textContent = `Last Synced: ${data.last_updated.split(' ')[1]}`;
            if (forceRefresh) {
                showToast('Release notes successfully refreshed!', 'success');
            }
            renderFeed();
        }
    } catch (error) {
        console.error('Error fetching feed:', error);
        showToast('Failed to fetch release notes from server.', 'error');
        renderError('Failed to fetch release notes from server.');
    } finally {
        refreshIcon.classList.remove('spin');
        refreshBtn.disabled = false;
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
    
    // Refresh button
    refreshBtn.addEventListener('click', () => fetchFeed(true));
    
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        renderFeed();
    });
    
    // Clear search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        renderFeed();
    });
    
    // Filter chips
    filterChipsContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        
        // Remove active from all chips
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        
        // Add active to selected chip
        chip.classList.add('active');
        currentFilter = chip.getAttribute('data-type');
        renderFeed();
    });
    
    // Deselect selected update in composer
    deselectBtn.addEventListener('click', deselectUpdate);
    
    // Template selection tabs
    document.querySelectorAll('.btn-template').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.btn-template').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentTemplate = e.currentTarget.getAttribute('data-template');
            updateComposerTweetText();
        });
    });
    
    // Manual edit of Tweet textarea
    tweetTextarea.addEventListener('input', () => {
        updateCharacterCounter();
    });
    
    // Copy Tweet text
    copyTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        navigator.clipboard.writeText(text).then(() => {
            showToast('Tweet copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Copy failed:', err);
            showToast('Failed to copy text.', 'error');
        });
    });
    
    // Share on X/Twitter (Web Intent)
    tweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (calculateTwitterLength(text) > 280) {
            showToast('Tweet exceeds the 280 character limit!', 'error');
            return;
        }
        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://x.com/intent/tweet?text=${encodedText}`;
        window.open(twitterUrl, '_blank', 'width=600,height=400');
    });
}

// Show shimmer loaders
function showShimmers() {
    feedContainer.innerHTML = `
        <div class="shimmer-container">
            <div class="shimmer-card"></div>
            <div class="shimmer-card"></div>
            <div class="shimmer-card"></div>
        </div>
    `;
}

// Render error state
function renderError(message) {
    feedContainer.innerHTML = `
        <div class="no-results">
            <i class="fas fa-exclamation-triangle" style="color: var(--color-deprecation);"></i>
            <h3>An error occurred</h3>
            <p>${message}</p>
            <button class="btn btn-secondary" onclick="fetchFeed(true)" style="margin-top: 1rem;">
                <i class="fas fa-sync-alt"></i> Try Again
            </button>
        </div>
    `;
}

// Render feed entries & updates
function renderFeed() {
    if (!feedData || !feedData.entries) return;
    
    let html = '';
    let matchesCount = 0;
    
    // Counters for chips
    let totalFeatures = 0;
    let totalChanges = 0;
    let totalDeprecations = 0;
    let totalResolved = 0;
    let totalGeneral = 0;
    let totalAll = 0;

    // Filter and count updates
    const filteredEntries = feedData.entries.map(entry => {
        const matchingUpdates = entry.updates.filter(update => {
            // Count matching categories for each item (ignoring search for chip totals, except if we want dynamic totals)
            // Let's count them dynamically based on SEARCH only, so they match what's visible!
            const matchesSearch = !searchQuery || 
                update.text.toLowerCase().includes(searchQuery) || 
                update.type.toLowerCase().includes(searchQuery) ||
                update.date.toLowerCase().includes(searchQuery);
                
            if (matchesSearch) {
                if (update.type === 'Feature') totalFeatures++;
                else if (update.type === 'Change') totalChanges++;
                else if (update.type === 'Deprecation') totalDeprecations++;
                else if (update.type === 'Resolved') totalResolved++;
                else totalGeneral++;
                totalAll++;
            }
            
            const matchesFilter = currentFilter === 'all' || update.type === currentFilter;
            return matchesSearch && matchesFilter;
        });
        
        return {
            ...entry,
            updates: matchingUpdates
        };
    }).filter(entry => entry.updates.length > 0);
    
    // Update chip counts UI
    document.getElementById('count-all').textContent = totalAll;
    document.getElementById('count-feature').textContent = totalFeatures;
    document.getElementById('count-change').textContent = totalChanges;
    document.getElementById('count-deprecation').textContent = totalDeprecations;
    document.getElementById('count-resolved').textContent = totalResolved;
    document.getElementById('count-general').textContent = totalGeneral;

    if (filteredEntries.length === 0) {
        feedContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search-minus"></i>
                <h3>No updates found</h3>
                <p>Try refining your search keywords or switching filters.</p>
            </div>
        `;
        return;
    }
    
    filteredEntries.forEach(entry => {
        html += `<div class="day-group">
            <h2 class="day-header">${entry.date}</h2>`;
            
        entry.updates.forEach(update => {
            matchesCount++;
            const isSelected = selectedUpdate && selectedUpdate.id === update.id;
            const cardClass = isSelected ? 'update-card selected' : 'update-card';
            const lowercaseType = update.type.toLowerCase();
            
            html += `
                <div class="${cardClass}" data-id="${update.id}" onclick="selectUpdate('${update.id}')">
                    <div class="card-top">
                        <div class="card-meta">
                            <span class="pill ${lowercaseType}">${update.type}</span>
                            <span class="card-date">${update.date}</span>
                        </div>
                        <div class="selection-indicator">
                            <i class="fas fa-check"></i>
                        </div>
                    </div>
                    <div class="card-body">
                        ${update.html}
                    </div>
                    <div class="card-actions" onclick="event.stopPropagation()">
                        <button class="btn-text" onclick="copyCardLink('${update.link}')">
                            <i class="far fa-link"></i> Copy Link
                        </button>
                        <button class="btn-text" onclick="selectUpdate('${update.id}')">
                            <i class="fab fa-x-twitter"></i> ${isSelected ? 'Deselect Tweet' : 'Draft Tweet'}
                        </button>
                    </div>
                </div>
            `;
        });
        
        html += `</div>`;
    });
    
    feedContainer.innerHTML = html;
}

// Select an update card to tweet
function selectUpdate(id) {
    if (!feedData) return;
    
    // Find update in state
    let foundUpdate = null;
    for (const entry of feedData.entries) {
        foundUpdate = entry.updates.find(u => u.id === id);
        if (foundUpdate) break;
    }
    
    if (!foundUpdate) return;
    
    // Toggle selection
    if (selectedUpdate && selectedUpdate.id === id) {
        deselectUpdate();
        return;
    }
    
    selectedUpdate = foundUpdate;
    
    // Update selected class in UI
    document.querySelectorAll('.update-card').forEach(card => {
        if (card.getAttribute('data-id') === id) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
    });
    
    // Populate composer
    previewType.className = `pill ${selectedUpdate.type.toLowerCase()}`;
    previewType.textContent = selectedUpdate.type;
    previewDate.textContent = selectedUpdate.date;
    previewText.textContent = selectedUpdate.text;
    
    // Open composer UI
    composerEmpty.style.display = 'none';
    composerActive.style.display = 'flex';
    
    // Compose the tweet
    updateComposerTweetText();
    showToast(`Selected update from ${selectedUpdate.date}`, 'info');
}

// Deselect selected update
function deselectUpdate() {
    selectedUpdate = null;
    document.querySelectorAll('.update-card').forEach(card => card.classList.remove('selected'));
    
    composerActive.style.display = 'none';
    composerEmpty.style.display = 'flex';
}

// Generate the Tweet text based on active template and selected note
function updateComposerTweetText() {
    if (!selectedUpdate) return;
    
    const date = selectedUpdate.date;
    const type = selectedUpdate.type;
    const link = selectedUpdate.link;
    const rawText = selectedUpdate.text;
    
    // Custom clean text for summary
    let summary = rawText
        .replace(/\s+/g, ' ') // Collapse whitespaces
        .trim();
        
    // Generate text based on style template
    let tweetText = '';
    
    if (currentTemplate === 'announcement') {
        // Announcement Style (More expressive, hashtags at end)
        const greeting = `🚀 BigQuery Update: [${type.toUpperCase()}]\n\n`;
        const footer = `\n\nRead more details here:\n👉 ${link}\n\n#BigQuery #GoogleCloud #GCP`;
        
        // Calculate max summary length
        // Greeting is ~26 chars. Footer is ~23 (link) + 55 chars = ~78 chars. Total wrapper ~104 chars.
        // We have 280 - 104 = 176 characters for summary.
        const maxSummaryLen = 170;
        let cleanSummary = summary;
        if (summary.length > maxSummaryLen) {
            cleanSummary = summary.substring(0, maxSummaryLen) + '...';
        }
        
        tweetText = `${greeting}${cleanSummary}${footer}`;
        
    } else if (currentTemplate === 'concise') {
        // Concise Style (Productive, technical)
        const prefix = `💡 BigQuery Update (${date}): `;
        const suffix = `\n\n🔗 Details: ${link} #BigQuery`;
        
        const maxSummaryLen = 190;
        let cleanSummary = summary;
        if (summary.length > maxSummaryLen) {
            cleanSummary = summary.substring(0, maxSummaryLen) + '...';
        }
        
        tweetText = `${prefix}${cleanSummary}${suffix}`;
        
    } else if (currentTemplate === 'minimal') {
        // Minimal Style (Short summary, link first)
        const prefix = `🔧 BigQuery [${type}]: `;
        const maxSummaryLen = 220;
        let cleanSummary = summary;
        if (summary.length > maxSummaryLen) {
            cleanSummary = summary.substring(0, maxSummaryLen) + '...';
        }
        
        tweetText = `${prefix}${cleanSummary}\n${link}`;
    }
    
    tweetTextarea.value = tweetText;
    updateCharacterCounter();
}

// Twitter Length Calculator (URLs count as 23 characters)
function calculateTwitterLength(text) {
    if (!text) return 0;
    
    // Regular expression to match URLs
    const urlRegex = /https?:\/\/[^\s]+/g;
    
    // Replace all URLs with a 23-character dummy string
    const textWithShortUrls = text.replace(urlRegex, '12345678901234567890123');
    
    return textWithShortUrls.length;
}

// Update Character Counter UI
function updateCharacterCounter() {
    const text = tweetTextarea.value;
    const count = calculateTwitterLength(text);
    const remaining = 280 - count;
    
    charCountText.textContent = remaining;
    
    // Update circular progress bar
    const progressPercent = Math.min((count / 280) * 100, 100);
    const strokeDashArray = `${progressPercent}, 100`;
    charProgressBar.setAttribute('stroke-dasharray', strokeDashArray);
    
    // Add Warning Classes
    charCountText.classList.remove('warning', 'error');
    charProgressBar.setAttribute('stroke', 'var(--primary)');
    
    if (remaining < 0) {
        charCountText.classList.add('error');
        charProgressBar.setAttribute('stroke', 'var(--color-deprecation)');
    } else if (remaining <= 20) {
        charCountText.classList.add('warning');
        charProgressBar.setAttribute('stroke', 'var(--color-change)');
    }
}

// Copy release note URL to clipboard
function copyCardLink(link) {
    navigator.clipboard.writeText(link).then(() => {
        showToast('Link copied to clipboard!', 'success');
    }).catch(err => {
        showToast('Failed to copy link.', 'error');
    });
}

// Toast Notifications System
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    else if (type === 'info') icon = 'fa-info-circle';
    
    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
        <button class="toast-close"><i class="fas fa-times"></i></button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto dismiss after 4 seconds
    const dismissTimeout = setTimeout(() => {
        dismissToast(toast);
    }, 4000);
    
    // Close button click listener
    toast.querySelector('.toast-close').addEventListener('click', () => {
        clearTimeout(dismissTimeout);
        dismissToast(toast);
    });
}

function dismissToast(toast) {
    toast.classList.add('toast-out');
    toast.addEventListener('animationend', () => {
        toast.remove();
    });
}
