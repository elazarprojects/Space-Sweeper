const scanBtn = document.getElementById('scanBtn');
const btnText = scanBtn.querySelector('.btn-text');
const spinner = scanBtn.querySelector('.spinner');
const statsPanel = document.getElementById('statsPanel');
const foldersCountEl = document.getElementById('foldersCount');
const totalSizeEl = document.getElementById('totalSize');
const foldersList = document.getElementById('foldersList');
const resultsHeader = document.getElementById('resultsHeader');
const selectAllCheckbox = document.getElementById('selectAll');
const actionFooter = document.getElementById('actionFooter');
const selectedCountEl = document.getElementById('selectedCount');
const totalSelectableCountEl = document.getElementById('totalSelectableCount');
const deleteBtn = document.getElementById('deleteBtn');

let foldersData = new Map();
let eventSource = null;
let totalFreedSpace = 0;

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function updateStats() {
    foldersCountEl.textContent = foldersData.size;

    // Update total selection counts
    totalSelectableCountEl.textContent = foldersData.size;
    let selected = 0;

    document.querySelectorAll('.folder-card input[type="checkbox"]').forEach(cb => {
        if (cb.checked) selected++;
    });

    selectedCountEl.textContent = selected;
    deleteBtn.disabled = selected === 0;
}

function createFolderCard(data) {
    const card = document.createElement('div');
    card.className = 'folder-card';
    card.id = `card-${data.id}`;

    card.innerHTML = `
        <label class="custom-checkbox">
            <input type="checkbox" value="${data.id}" checked>
            <span class="checkmark"></span>
        </label>
        <div class="folder-icon">📦</div>
        <div class="folder-info">
            <h3>
                <span>${data.name}</span>
                <span class="folder-size calculating" id="size-${data.id}">Calculating...</span>
            </h3>
            <div class="folder-path" title="${data.path}">${data.path}</div>
        </div>
    `;

    // Make the whole card clickable except the actual checkbox native input
    card.addEventListener('click', (e) => {
        if (e.target.tagName !== 'INPUT') {
            const cb = card.querySelector('input');
            cb.checked = !cb.checked;
            cb.dispatchEvent(new Event('change'));
        }
    });

    const checkbox = card.querySelector('input');
    checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
            selectAllCheckbox.checked = false;
        }
        updateStats();
    });

    card.classList.add('selected'); // Default checked
    return card;
}

scanBtn.addEventListener('click', () => {
    // UI Reset
    foldersData.clear();
    foldersList.innerHTML = '';
    totalFreedSpace = 0;
    totalSizeEl.textContent = '0 MB';
    statsPanel.classList.remove('hidden');
    resultsHeader.classList.remove('hidden');
    actionFooter.classList.remove('hidden');
    selectAllCheckbox.checked = true;

    btnText.textContent = 'Scanning all drives... Background process running!';
    spinner.classList.remove('hidden');
    scanBtn.disabled = true;

    if (eventSource) eventSource.close();
    eventSource = new EventSource(`/api/scan`);

    eventSource.onmessage = (e) => {
        const data = JSON.parse(e.data);

        if (data.type === 'start') {
            // Started
        } else if (data.type === 'found') {
            foldersData.set(data.id, data);
            const card = createFolderCard(data);
            foldersList.appendChild(card);
            updateStats();
        } else if (data.type === 'size') {
            const folder = foldersData.get(data.id);
            if (folder) {
                folder.size = data.size;
                const sizeEl = document.getElementById(`size-${data.id}`);
                sizeEl.textContent = formatBytes(data.size);
                sizeEl.classList.remove('calculating');

                totalFreedSpace += data.size;
                totalSizeEl.textContent = formatBytes(totalFreedSpace);
            }
        } else if (data.type === 'done') {
            btnText.textContent = 'Scan Complete!';
            spinner.classList.add('hidden');
            eventSource.close();
        }
    };

    eventSource.onerror = () => {
        btnText.textContent = 'Scan Entire Computer Now';
        spinner.classList.add('hidden');
        scanBtn.disabled = false;
        eventSource.close();
    };
});

selectAllCheckbox.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.folder-card').forEach(card => {
        const cb = card.querySelector('input[type="checkbox"]');
        cb.checked = isChecked;
        isChecked ? card.classList.add('selected') : card.classList.remove('selected');
    });
    updateStats();
});

deleteBtn.addEventListener('click', async () => {
    const pathsToDelete = [];
    document.querySelectorAll('.folder-card input:checked').forEach(cb => {
        const folder = foldersData.get(cb.value);
        if (folder) pathsToDelete.push(folder.path);
    });

    if (pathsToDelete.length === 0) return;

    if (!confirm(`Are you absolutely sure you want to permanently delete these ${pathsToDelete.length} folders?`)) return;

    deleteBtn.innerText = 'Cleaning up files now...';
    deleteBtn.disabled = true;

    try {
        const res = await fetch('/api/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paths: pathsToDelete })
        });
        const result = await res.json();

        result.results.forEach(r => {
            if (r.status === 'success') {
                const entry = Array.from(foldersData.entries()).find(([k, v]) => v.path === r.path);
                if (entry) {
                    const card = document.getElementById(`card-${entry[0]}`);
                    if (card) {
                        card.style.transform = 'scale(0.8)';
                        card.style.opacity = '0';
                        setTimeout(() => card.remove(), 300);
                    }
                    foldersData.delete(entry[0]);
                }
            }
        });

        alert('Cleanup completed successfully!');
        updateStats();

    } catch (error) {
        alert('An error occurred during cleanup.');
    } finally {
        deleteBtn.innerText = 'Clean Selected Folders';
        deleteBtn.disabled = false;
    }
});
