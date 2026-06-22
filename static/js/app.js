// App State
let state = {
  entries: [],
  lastUpdated: null,
  source: 'none',
  filters: {
    search: '',
    type: 'all',
    time: 'all'
  },
  selectedUpdate: null
};

// DOM Elements
const refreshBtn = document.getElementById('refresh-btn');
const refreshSpinner = document.getElementById('refresh-spinner');
const statusText = document.getElementById('status-text');
const statusDot = document.getElementById('status-dot');
const statusContainer = document.getElementById('status-container');
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const typeFilters = document.getElementById('type-filters');
const timeRadioGroup = document.querySelectorAll('input[name="time-filter"]');

const exportCsvBtn = document.getElementById('export-csv-btn');

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const noResultsState = document.getElementById('no-results-state');
const releasesFeed = document.getElementById('releases-feed');
const retryBtn = document.getElementById('retry-btn');
const clearFiltersBtn = document.getElementById('clear-filters-btn');

// Dialog Elements
const tweetDialog = document.getElementById('tweet-dialog');
const closeDialogBtn = document.getElementById('close-dialog-btn');
const cancelDialogBtn = document.getElementById('cancel-dialog-btn');
const shareTweetBtn = document.getElementById('share-tweet-btn');
const tweetTextarea = document.getElementById('tweet-textarea');
const tweetCharCounter = document.getElementById('tweet-char-counter');
const modalUpdateBadge = document.getElementById('modal-update-badge');
const modalUpdateDate = document.getElementById('modal-update-date');
const modalUpdateSnippet = document.getElementById('modal-update-snippet');

// Toast Container
const toastContainer = document.getElementById('toast');

/* Toast Utilities */
function showToast(message, type = 'info', duration = 4000) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'warning') iconClass = 'fa-circle-exclamation';
  if (type === 'error') iconClass = 'fa-circle-xmark';
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass} toast-icon"></i>
    <span class="toast-message">${message}</span>
    <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
  `;
  
  toastContainer.appendChild(toast);
  
  // Close on button click
  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  });
  
  // Auto remove
  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }
  }, duration);
}

/* API Calls */
async function fetchReleases(refresh = false) {
  try {
    showLoading();
    
    // Toggle spin animation
    refreshSpinner.classList.add('spinning');
    refreshBtn.disabled = true;
    
    const url = `/api/releases?refresh=${refresh}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    if (data.status === 'error') {
      throw new Error(data.message || 'Failed to fetch release notes.');
    }
    
    state.entries = data.entries || [];
    state.lastUpdated = data.last_updated;
    state.source = data.source;
    
    updateStatusIndicator();
    renderFeed();
    
    if (refresh) {
      showToast('Successfully fetched latest release notes!', 'success');
    }
  } catch (error) {
    console.error('Error fetching release notes:', error);
    showError(error.message);
    showToast('Failed to load release notes. Displaying error details.', 'error');
  } finally {
    refreshSpinner.classList.remove('spinning');
    refreshBtn.disabled = false;
  }
}

/* Status Indicator Management */
function updateStatusIndicator() {
  if (state.source === 'cache') {
    statusDot.className = 'status-dot green';
    statusText.textContent = `Cached (Last checked: ${state.lastUpdated})`;
  } else if (state.source === 'network') {
    statusDot.className = 'status-dot green';
    statusText.textContent = `Live (Fetched: ${state.lastUpdated})`;
  } else if (state.source === 'stale_fallback') {
    statusDot.className = 'status-dot yellow';
    statusText.textContent = `Stale fallback (Offline / Failed reconnect)`;
  } else {
    statusDot.className = 'status-dot red';
    statusText.textContent = `Offline`;
  }
}

/* UI State Controls */
function showLoading() {
  loadingState.style.display = 'flex';
  errorState.style.display = 'none';
  noResultsState.style.display = 'none';
  releasesFeed.style.display = 'none';
}

function showError(msg) {
  loadingState.style.display = 'none';
  errorState.style.display = 'flex';
  noResultsState.style.display = 'none';
  releasesFeed.style.display = 'none';
  errorMessage.textContent = msg;
}

function showNoResults() {
  loadingState.style.display = 'none';
  errorState.style.display = 'none';
  noResultsState.style.display = 'flex';
  releasesFeed.style.display = 'none';
}

function showFeed() {
  loadingState.style.display = 'none';
  errorState.style.display = 'none';
  noResultsState.style.display = 'none';
  releasesFeed.style.display = 'flex';
}

/* Render Feed */
function renderFeed() {
  // Clear feed
  releasesFeed.innerHTML = '';
  
  const filteredEntries = getFilteredEntries();
  
  if (filteredEntries.length === 0) {
    showNoResults();
    return;
  }
  
  filteredEntries.forEach(entry => {
    const dayCard = document.createElement('section');
    dayCard.className = 'day-card';
    
    // Header for the release day
    const header = document.createElement('div');
    header.className = 'day-header';
    header.innerHTML = `
      <h2 class="day-title"><i class="fa-regular fa-calendar"></i> ${entry.date}</h2>
      <a href="${entry.link}" target="_blank" class="day-link" title="Open official release notes for this day">
        Docs <i class="fa-solid fa-arrow-up-right-from-square"></i>
      </a>
    `;
    dayCard.appendChild(header);
    
    const updatesList = document.createElement('div');
    updatesList.className = 'day-updates';
    
    entry.updates.forEach(update => {
      const typeClass = update.type.toLowerCase().replace(/\s+/g, '');
      const updateCard = document.createElement('div');
      updateCard.className = 'update-card';
      
      // Pass the specific update type color variable
      let typeColor = 'var(--color-general)';
      let badgeBg = 'rgba(107, 114, 128, 0.15)';
      if (typeClass === 'feature') { typeColor = 'var(--color-feature)'; badgeBg = 'rgba(16, 185, 129, 0.15)'; }
      else if (typeClass === 'announcement') { typeColor = 'var(--color-announcement)'; badgeBg = 'rgba(99, 102, 241, 0.15)'; }
      else if (typeClass === 'changed') { typeColor = 'var(--color-changed)'; badgeBg = 'rgba(245, 158, 11, 0.15)'; }
      else if (typeClass === 'deprecated') { typeColor = 'var(--color-deprecated)'; badgeBg = 'rgba(239, 68, 110, 0.15)'; }
      else if (typeClass === 'bugfix' || typeClass === 'fix') { typeColor = 'var(--color-bugfix)'; badgeBg = 'rgba(6, 182, 212, 0.15)'; }
      
      updateCard.style.setProperty('--accent-type', typeColor);
      updateCard.style.setProperty('--badge-bg', badgeBg);
      
      // Unique key for selection
      const updateKey = `${entry.id}::${update.type}::${update.content_text.slice(0, 30)}`;
      
      if (state.selectedUpdate && state.selectedUpdate.key === updateKey) {
        updateCard.classList.add('selected');
      }
      
      updateCard.innerHTML = `
        <div class="card-header">
          <div class="badge-and-meta">
            <span class="type-badge">${update.type}</span>
          </div>
          <div class="card-actions">
            <button class="action-icon-btn btn-copy-action" title="Copy to Clipboard" aria-label="Copy update text">
              <i class="fa-regular fa-copy"></i>
            </button>
            <button class="action-icon-btn btn-tweet-action" title="Tweet about this update" aria-label="Tweet update">
              <i class="fa-brands fa-x-twitter"></i>
            </button>
            <div class="selection-ring" title="Select update">
              <i class="fa-solid fa-check"></i>
            </div>
          </div>
        </div>
        <div class="card-body">
          ${update.content_html}
        </div>
      `;
      
      // Card selection click
      updateCard.addEventListener('click', (e) => {
        // If clicked on the copy button, handle copy
        const copyBtn = e.target.closest('.btn-copy-action');
        if (copyBtn) {
          e.stopPropagation();
          copyToClipboard(update.content_text, copyBtn);
          return;
        }

        // If clicked on the tweet button, handle tweet separate
        if (e.target.closest('.btn-tweet-action')) {
          e.stopPropagation();
          openTweetComposer(entry, update);
          return;
        }
        
        // Handle selection toggle
        const isSelected = updateCard.classList.contains('selected');
        
        // Remove selection from all cards
        document.querySelectorAll('.update-card').forEach(card => card.classList.remove('selected'));
        
        if (isSelected) {
          state.selectedUpdate = null;
        } else {
          updateCard.classList.add('selected');
          state.selectedUpdate = {
            key: updateKey,
            date: entry.date,
            link: entry.link,
            update: update
          };
          showToast(`Selected update from ${entry.date} (${update.type})`, 'info');
        }
      });
      
      updatesList.appendChild(updateCard);
    });
    
    dayCard.appendChild(updatesList);
    releasesFeed.appendChild(dayCard);
  });
  
  showFeed();
}

/* Filtering Logic */
function getFilteredEntries() {
  const query = state.filters.search.toLowerCase().trim();
  const typeFilter = state.filters.type;
  const timeFilter = state.filters.time;
  
  const now = new Date();
  
  // Filter individual updates within entries, and filter out empty entries
  return state.entries.map(entry => {
    // 1. Time range filter on entry
    if (timeFilter !== 'all') {
      const entryDate = new Date(entry.updated);
      const diffTime = Math.abs(now - entryDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > parseInt(timeFilter)) {
        return null;
      }
    }
    
    // 2. Filter updates inside the entry
    const filteredUpdates = entry.updates.filter(update => {
      // Type Filter
      if (typeFilter !== 'all') {
        const uType = update.type.toLowerCase().replace(/\s+/g, '');
        if (typeFilter === 'bugfix') {
          if (uType !== 'bugfix' && uType !== 'fix') return false;
        } else if (uType !== typeFilter) {
          return false;
        }
      }
      
      // Keyword Search
      if (query !== '') {
        const textToSearch = `${update.type} ${update.content_text}`.toLowerCase();
        if (!textToSearch.includes(query)) {
          return false;
        }
      }
      
      return true;
    });
    
    if (filteredUpdates.length === 0) {
      return null;
    }
    
    return {
      ...entry,
      updates: filteredUpdates
    };
  }).filter(entry => entry !== null);
}

/* Filter Controls Listeners */
searchInput.addEventListener('input', (e) => {
  const val = e.target.value;
  state.filters.search = val;
  
  if (val.length > 0) {
    searchClear.style.display = 'block';
  } else {
    searchClear.style.display = 'none';
  }
  
  renderFeed();
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  state.filters.search = '';
  searchClear.style.display = 'none';
  renderFeed();
});

typeFilters.addEventListener('click', (e) => {
  const pill = e.target.closest('.filter-pill');
  if (!pill) return;
  
  // Toggle active class
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  
  state.filters.type = pill.dataset.type;
  renderFeed();
});

timeRadioGroup.forEach(radio => {
  radio.addEventListener('change', (e) => {
    state.filters.time = e.target.value;
    renderFeed();
  });
});

clearFiltersBtn.addEventListener('click', resetFilters);

function resetFilters() {
  searchInput.value = '';
  searchClear.style.display = 'none';
  state.filters.search = '';
  
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  document.querySelector('.filter-pill[data-type="all"]').classList.add('active');
  state.filters.type = 'all';
  
  document.querySelector('input[name="time-filter"][value="all"]').checked = true;
  state.filters.time = 'all';
  
  renderFeed();
}

/* Tweet Dialog / Composer Management */
function openTweetComposer(entry, update) {
  modalUpdateBadge.textContent = update.type;
  
  // Set badge style in modal
  const typeClass = update.type.toLowerCase().replace(/\s+/g, '');
  modalUpdateBadge.className = `preview-badge type-${typeClass}`;
  
  modalUpdateDate.textContent = entry.date;
  modalUpdateSnippet.textContent = update.content_text;
  
  // Formulate Prefilled Text
  const tweetText = generatePrefilledTweet(entry, update);
  tweetTextarea.value = tweetText;
  
  // Initial character count
  updateCharCounter();
  
  // Open dialog
  tweetDialog.showModal();
}

function generatePrefilledTweet(entry, update) {
  // Format template
  const prefix = `BigQuery Release Notes: ${update.type} (${entry.date})\n\n`;
  const suffix = `\n\nLink: ${entry.link}\n#BigQuery #GoogleCloud`;
  
  const totalDecorationLength = prefix.length + suffix.length + 4; // quotes and spacing
  const maxSnippetLength = 280 - totalDecorationLength;
  
  let snippet = update.content_text;
  if (snippet.length > maxSnippetLength) {
    snippet = snippet.substring(0, maxSnippetLength - 3) + '...';
  }
  
  return `${prefix}"${snippet}"${suffix}`;
}

function updateCharCounter() {
  const currentLength = tweetTextarea.value.length;
  const remaining = 280 - currentLength;
  
  tweetCharCounter.textContent = `${remaining} characters remaining`;
  
  tweetCharCounter.classList.remove('warning', 'danger');
  shareTweetBtn.disabled = false;
  
  if (remaining < 0) {
    tweetCharCounter.classList.add('danger');
    tweetCharCounter.textContent = `Limit exceeded by ${Math.abs(remaining)} characters`;
    shareTweetBtn.disabled = true;
  } else if (remaining <= 20) {
    tweetCharCounter.classList.add('warning');
  }
}

// Textarea input event
tweetTextarea.addEventListener('input', updateCharCounter);

// Close modal event listeners
closeDialogBtn.addEventListener('click', () => tweetDialog.close());
cancelDialogBtn.addEventListener('click', () => tweetDialog.close());

// Close if click outside dialog content box (backdrop click)
tweetDialog.addEventListener('click', (e) => {
  const rect = tweetDialog.getBoundingClientRect();
  const isInDialog = (
    rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
    rect.left <= e.clientX && e.clientX <= rect.left + rect.width
  );
  if (!isInDialog) {
    tweetDialog.close();
  }
});

// Tweet Share trigger
shareTweetBtn.addEventListener('click', () => {
  const text = tweetTextarea.value;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  
  window.open(twitterUrl, '_blank', 'noopener,noreferrer');
  tweetDialog.close();
  showToast('Opened Twitter / X compose screen in a new tab!', 'success');
});

/* Clipboard Copy Utility Functions */
function copyToClipboard(text, buttonElement) {
  const icon = buttonElement.querySelector('i');
  
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(() => {
        handleCopySuccess(icon);
      })
      .catch(err => {
        console.error('Failed to copy text using clipboard API: ', err);
        fallbackCopyToClipboard(text, icon);
      });
  } else {
    fallbackCopyToClipboard(text, icon);
  }
}

function handleCopySuccess(icon) {
  showToast('Copied update to clipboard!', 'success');
  icon.className = 'fa-solid fa-check';
  setTimeout(() => {
    icon.className = 'fa-regular fa-copy';
  }, 1500);
}

function fallbackCopyToClipboard(text, icon) {
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.position = 'fixed';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    if (successful) {
      handleCopySuccess(icon);
    } else {
      showToast('Failed to copy to clipboard.', 'error');
    }
  } catch (err) {
    console.error('Fallback copy failed: ', err);
    showToast('Failed to copy to clipboard.', 'error');
  }
}

/* CSV Export Utility Functions */
function exportToCSV() {
  const filteredEntries = getFilteredEntries();
  if (filteredEntries.length === 0) {
    showToast('No release notes available to export.', 'warning');
    return;
  }
  
  const headers = ['Date', 'Type', 'Content', 'Link'];
  const rows = [];
  
  filteredEntries.forEach(entry => {
    entry.updates.forEach(update => {
      rows.push([
        entry.date,
        update.type,
        update.content_text,
        entry.link
      ]);
    });
  });
  
  const csvContent = [
    headers.map(h => escapeCSVField(h)).join(','),
    ...rows.map(row => row.map(field => escapeCSVField(field)).join(','))
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `bq_releases_export_${dateStr}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast(`Successfully exported ${rows.length} updates to CSV!`, 'success');
}

function escapeCSVField(val) {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

/* Reload & Retry & Export */
refreshBtn.addEventListener('click', () => fetchReleases(true));
retryBtn.addEventListener('click', () => fetchReleases(true));
exportCsvBtn.addEventListener('click', exportToCSV);

// Initialize application on load
window.addEventListener('DOMContentLoaded', () => {
  fetchReleases(false);
});
