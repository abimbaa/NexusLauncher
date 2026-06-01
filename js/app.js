document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    let libraryData = [];
    let settings = { customFolders: [], sidebarGroups: [] };
    let currentTab = 'all'; 
    let searchQuery = '';
    let multiSelectMode = false;
    let selectedItems = new Set();
    let currentDetailsItem = null;

    // --- DOM Elements ---
    const gridEl = document.getElementById('library-grid');
    const navItems = document.querySelectorAll('.nav-item');
    const customGroupsContainer = document.getElementById('custom-groups-container');
    const tabTitleEl = document.getElementById('current-tab-title');
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');

    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            renderGrid();
        });
    }
    
    // Multi-select
    const btnMultiSelect = document.getElementById('btn-multi-select');
    const multiSelectToolbar = document.getElementById('multi-select-toolbar');
    const btnCancelMulti = document.getElementById('btn-cancel-multi');
    const selectionCountEl = document.getElementById('selection-count');
    const btnDeleteMulti = document.getElementById('btn-delete-multi');
    const btnAddFavMulti = document.getElementById('btn-add-favourites-multi');
    const btnMultiInstall = document.getElementById('btn-multi-install');
    const btnMultiUninstall = document.getElementById('btn-multi-uninstall');

    // Add Modal
    const btnAddActivity = document.getElementById('btn-add-activity');
    const addModal = document.getElementById('add-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const addForm = document.getElementById('add-form');
    const btnAddBrowseFile = document.getElementById('btn-add-browse-file');
    const btnAddBrowseFolder = document.getElementById('btn-add-browse-folder');
    const itemExecutable = document.getElementById('item-executable');

    // Edit Modal
    const btnEditItem = document.getElementById('btn-edit-item');
    const editModal = document.getElementById('edit-modal');
    const btnCloseEdit = document.getElementById('btn-close-edit');
    const editForm = document.getElementById('edit-form');
    const btnBrowseFile = document.getElementById('btn-browse-file');

    // Settings Modal
    const btnSettings = document.getElementById('btn-settings');
    const settingsModal = document.getElementById('settings-modal');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const btnScanSteam = document.getElementById('btn-scan-steam');
    const btnScanCustom = document.getElementById('btn-scan-custom');
    const btnAddFolder = document.getElementById('btn-add-folder');
    const btnBrowseFolder = document.getElementById('btn-browse-folder');
    const newFolderInput = document.getElementById('new-folder-input');
    const customFoldersList = document.getElementById('custom-folders-list');
    
    // Custom Group Add
    const btnAddGroup = document.getElementById('btn-add-group');

    // Minigames Modals
    const btnDecidePlay = document.getElementById('btn-decide-play');
    const decideModal = document.getElementById('decide-modal');
    const btnCloseDecide = document.getElementById('btn-close-decide');
    const btnStartRoulette = document.getElementById('btn-start-roulette');
    const btnStartKoth = document.getElementById('btn-start-koth');
    
    const rouletteModal = document.getElementById('roulette-modal');
    const btnCloseRoulette = document.getElementById('btn-close-roulette');
    const rouletteTrack = document.getElementById('roulette-track');
    const rouletteWinnerText = document.getElementById('roulette-winner-text');
    const btnPlayWinner = document.getElementById('btn-play-winner');

    const kothModal = document.getElementById('koth-modal');
    const btnCloseKoth = document.getElementById('btn-close-koth');
    const kothProgress = document.getElementById('koth-progress');
    const kothCardLeft = document.getElementById('koth-card-left');
    const kothCardRight = document.getElementById('koth-card-right');
    const kothImgLeft = document.getElementById('koth-img-left');
    const kothImgRight = document.getElementById('koth-img-right');
    const kothTitleLeft = document.getElementById('koth-title-left');
    const kothTitleRight = document.getElementById('koth-title-right');
    const kothWinnerContainer = document.getElementById('koth-winner-container');
    const btnPlayKothWinner = document.getElementById('btn-play-koth-winner');

    // Details Panel
    const detailsPanel = document.getElementById('details-panel');
    const btnCloseDetails = document.getElementById('btn-close-details');
    const detailsHero = document.getElementById('details-hero');
    const detailsTitle = document.getElementById('details-title');
    const detailsTags = document.getElementById('details-tags');
    const btnFavouriteItem = document.getElementById('btn-favourite-item');
    const btnDeleteItem = document.getElementById('btn-delete-item');
    const episodeTracker = document.getElementById('episode-tracker');
    const currentSeasonEl = document.getElementById('current-season');
    const btnIncreaseS = document.getElementById('btn-increase-s');
    const btnDecreaseS = document.getElementById('btn-decrease-s');
    const currentEpisodeEl = document.getElementById('current-episode');
    const btnIncreaseEp = document.getElementById('btn-increase-ep');
    const btnDecreaseEp = document.getElementById('btn-decrease-ep');
    const btnPlayItem = document.getElementById('btn-play-item');
    const btnToggleStatus = document.getElementById('btn-toggle-status');

    // Review Modal
    const reviewModal = document.getElementById('review-modal');
    const reviewTitle = document.getElementById('review-title');
    const reviewTags = document.getElementById('review-tags');
    const reviewImage = document.getElementById('review-image');
    const reviewProgress = document.getElementById('review-progress');
    const btnReviewSkip = document.getElementById('btn-review-skip');
    const btnReviewApprove = document.getElementById('btn-review-approve');

    let kothQueue = [];
    let kothCurrentWinner = null;
    let kothCurrentChallenger = null;
    let kothTotalMatches = 0;
    let kothCurrentMatch = 0;
    let finalWinnerId = null;

    let reviewQueue = [];
    let reviewTotal = 0;

    // --- Helpers ---
    function generatePlaceholder(text) {
        let cleanText = (text || "Unknown").substring(0, 20);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450">
            <rect width="100%" height="100%" fill="#1b2838"/>
            <text x="50%" y="50%" font-family="Arial, sans-serif" font-weight="bold" font-size="24" fill="#8f98a0" dominant-baseline="middle" text-anchor="middle">${cleanText}</text>
        </svg>`;
        return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    }

    // --- Custom Dialog System ---
    function showDialog(title, message, type = 'alert', defaultInputValue = '') {
        return new Promise((resolve) => {
            const dialog = document.getElementById('custom-dialog');
            const titleEl = document.getElementById('custom-dialog-title');
            const msgEl = document.getElementById('custom-dialog-message');
            const inputContainer = document.getElementById('custom-dialog-input-container');
            const inputEl = document.getElementById('custom-dialog-input');
            const btnCancel = document.getElementById('custom-dialog-cancel');
            const btnOk = document.getElementById('custom-dialog-ok');

            titleEl.textContent = title;
            msgEl.textContent = message;
            inputEl.value = defaultInputValue;

            if (type === 'alert') {
                inputContainer.classList.add('hidden');
                btnCancel.style.display = 'none';
            } else if (type === 'confirm') {
                inputContainer.classList.add('hidden');
                btnCancel.style.display = 'block';
            } else if (type === 'prompt') {
                inputContainer.classList.remove('hidden');
                btnCancel.style.display = 'block';
            }

            dialog.classList.remove('hidden');
            if (type === 'prompt') inputEl.focus();

            const cleanup = () => {
                btnOk.removeEventListener('click', onOk);
                btnCancel.removeEventListener('click', onCancel);
                dialog.classList.add('hidden');
            };

            const onOk = () => {
                cleanup();
                if (type === 'prompt') resolve(inputEl.value);
                else resolve(true);
            };
            const onCancel = () => {
                cleanup();
                if (type === 'prompt') resolve(null);
                else resolve(false);
            };

            btnOk.addEventListener('click', onOk);
            btnCancel.addEventListener('click', onCancel);
        });
    }

    window.addEventListener('beforeunload', () => {
        navigator.sendBeacon('/api/quit');
    });

    // --- Initialization ---
    async function init() {
        await loadSettings();
        await loadData();
        setupEventListeners();
        renderGrid();
    }

    async function loadSettings() {
        try {
            const res = await fetch('/api/settings');
            if (res.ok) {
                settings = await res.json();
                if(!settings.customFolders) settings.customFolders = [];
                if(!settings.sidebarGroups) settings.sidebarGroups = [];
                renderSettings();
                renderSidebarGroups();
            }
        } catch (e) {
            console.error("Failed to load settings", e);
        }
    }

    async function saveSettings() {
        try {
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            renderSettings();
            renderSidebarGroups();
        } catch (e) {
            console.error("Failed to save settings", e);
        }
    }

    async function loadData() {
        try {
            const res = await fetch('/api/library');
            if (res.ok) {
                libraryData = await res.json();
            }
        } catch (e) {
            console.error("Failed to load library", e);
        }
    }

    async function saveData() {
        try {
            await fetch('/api/library', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(libraryData)
            });
        } catch (e) {
            console.error("Failed to save library", e);
        }
    }

    // --- Rendering ---
    function renderSettings() {
        document.body.className = '';
        if (settings.theme && settings.theme !== 'default') {
            document.body.classList.add(`theme-${settings.theme}`);
        }
        const themeSelect = document.getElementById('theme-select');
        if (themeSelect) {
            themeSelect.value = settings.theme || 'default';
        }
        const closeOnLaunchToggle = document.getElementById('close-on-launch-toggle');
        if (closeOnLaunchToggle) {
            closeOnLaunchToggle.checked = settings.closeOnLaunch || false;
        }
        customFoldersList.innerHTML = '';
        settings.customFolders.forEach((folder, index) => {
            const li = document.createElement('li');
            li.style.marginBottom = "5px";
            li.style.display = "flex";
            li.style.justifyContent = "space-between";
            li.innerHTML = `
                <span>${folder}</span>
                <button class="btn-icon" style="width: 24px; height: 24px; font-size: 0.8rem; background: var(--danger)" onclick="removeFolder(${index})"><i class="fa-solid fa-trash"></i></button>
            `;
            customFoldersList.appendChild(li);
        });
    }

    function renderSidebarGroups() {
        customGroupsContainer.innerHTML = '';
        settings.sidebarGroups.forEach((group, index) => {
            const btn = document.createElement('button');
            btn.className = `nav-item ${currentTab === 'custom_'+group ? 'active' : ''}`;
            btn.innerHTML = `<i class="fa-solid fa-hashtag"></i> ${group} <i class="fa-solid fa-xmark" style="margin-left:auto; opacity:0.5;" onclick="event.stopPropagation(); window.removeSidebarGroup(${index})"></i>`;
            btn.addEventListener('click', () => {
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                btn.classList.add('active');
                currentTab = 'custom_' + group;
                tabTitleEl.textContent = group;
                closeDetails();
                exitMultiSelect();
                renderGrid();
            });
            customGroupsContainer.appendChild(btn);
        });
    }

    window.removeFolder = function(index) {
        settings.customFolders.splice(index, 1);
        saveSettings();
    };

    window.removeSidebarGroup = async function(index) {
        const confirmed = await showDialog("Remove Group", `Remove custom group '${settings.sidebarGroups[index]}'?`, "confirm");
        if(confirmed) {
            settings.sidebarGroups.splice(index, 1);
            if(currentTab.startsWith('custom_')) currentTab = 'all';
            saveSettings();
            renderGrid();
        }
    };

    function renderGrid() {
        gridEl.innerHTML = '';
        if(!libraryData) libraryData = [];
        
        let filtered = libraryData.filter(item => {
            if (currentTab === 'favourites' && !item.isFavourite) return false;
            if (currentTab.startsWith('custom_')) {
                const groupName = currentTab.replace('custom_', '').toLowerCase();
                if (!item.tags.some(t => t.toLowerCase() === groupName)) return false;
            } else if (currentTab !== 'all' && currentTab !== 'favourites' && item.type + 's' !== currentTab) {
                return false;
            }
            
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                if (query.startsWith('#')) {
                    const tagQuery = query.substring(1).trim();
                    if(tagQuery.length > 0) {
                        if (!item.tags.some(t => t.toLowerCase().includes(tagQuery))) return false;
                    }
                } else {
                    if (!item.title.toLowerCase().includes(query)) return false;
                }
            }
            return true;
        });

        const sortBy = document.getElementById('sort-select') ? document.getElementById('sort-select').value : 'alpha';
        filtered.sort((a, b) => {
            const aReady = (a.type === 'game' && a.isInstalled) || (a.type !== 'game' && !a.isInstalled);
            const bReady = (b.type === 'game' && b.isInstalled) || (b.type !== 'game' && !b.isInstalled);
            
            if (aReady && !bReady) return -1;
            if (!aReady && bReady) return 1;

            if (sortBy === 'lastPlayed') {
                return (b.lastPlayed || 0) - (a.lastPlayed || 0);
            } else if (sortBy === 'recent') {
                return (b.dateAdded || 0) - (a.dateAdded || 0);
            } else {
                return a.title.localeCompare(b.title);
            }
        });

        filtered.forEach(item => {
            const el = document.createElement('div');
            const isWatchedShow = item.type !== 'game' && item.isInstalled;
            el.className = `library-item ${multiSelectMode ? 'multi-mode' : ''} ${selectedItems.has(item.id) ? 'selected' : ''} ${!item.isInstalled && item.type === 'game' ? 'not-installed' : ''} ${isWatchedShow ? 'watched-show' : ''}`;
            const placeholder = generatePlaceholder(item.title);
            const actualSrc = item.image ? `/api/proxy-image?url=${encodeURIComponent(item.image)}` : placeholder;
            let fallbackSrc = placeholder;
            if (item.image && item.image.includes('library_600x900.jpg')) {
                fallbackSrc = `/api/proxy-image?url=${encodeURIComponent(item.image.replace('library_600x900.jpg', 'header.jpg'))}`;
            }

            el.innerHTML = `
                <div class="select-indicator"><i class="fa-solid fa-check"></i></div>
                <img src="${actualSrc}" onerror="if(this.src !== '${fallbackSrc}' && '${fallbackSrc}' !== '${placeholder}') { this.src='${fallbackSrc}'; } else { this.src='${placeholder}'; }" alt="${item.title}" class="item-image" loading="lazy">
                <div class="item-overlay">
                    <span class="item-type-tag">${item.type}</span>
                    <h3 class="item-title">${item.title}</h3>
                </div>
            `;
            
            el.addEventListener('click', (e) => {
                if (multiSelectMode) {
                    toggleSelection(item.id, el);
                } else {
                    openDetails(item);
                }
            });

            gridEl.appendChild(el);
        });
    }

    // --- Review Queue ---
    function startReviewQueue(foundItems) {
        if(!foundItems || foundItems.length === 0) {
            showDialog("Scan Complete", "No new activities found.", "alert");
            return;
        }
        reviewQueue = foundItems;
        reviewTotal = foundItems.length;
        showNextReview();
    }

    function showNextReview() {
        if(reviewQueue.length === 0) {
            reviewModal.classList.add('hidden');
            saveData(); 
            renderGrid();
            showDialog("Review Complete", "All new items have been processed.", "alert");
            return;
        }
        
        const currentReview = reviewQueue[0];
        reviewModal.classList.remove('hidden');
        reviewTitle.value = currentReview.title;
        reviewTags.value = currentReview.tags.join(', ');
        
        const placeholder = generatePlaceholder(currentReview.title);
        const actualSrc = currentReview.image ? `/api/proxy-image?url=${encodeURIComponent(currentReview.image)}` : placeholder;
        reviewImage.src = actualSrc;
        reviewImage.onerror = () => { reviewImage.src = placeholder; };
        
        reviewProgress.textContent = `${reviewTotal - reviewQueue.length + 1} / ${reviewTotal}`;
    }

    btnReviewSkip.addEventListener('click', () => {
        reviewQueue.shift();
        showNextReview();
    });

    btnReviewApprove.addEventListener('click', () => {
        const item = reviewQueue.shift();
        item.title = reviewTitle.value;
        item.tags = reviewTags.value.split(',').map(t => t.trim()).filter(t => t);
        libraryData.push(item);
        showNextReview();
    });

    // --- Interaction Logic ---
    function setupEventListeners() {
        navItems.forEach(nav => {
            nav.addEventListener('click', () => {
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                nav.classList.add('active');
                currentTab = nav.dataset.tab;
                tabTitleEl.textContent = nav.textContent.trim() + " Activities";
                if(currentTab === 'favourites') tabTitleEl.textContent = "Favourites";
                if(currentTab === 'all') tabTitleEl.textContent = "All Activities";
                
                closeDetails();
                exitMultiSelect();
                renderGrid();
            });
        });

        btnAddGroup.addEventListener('click', async () => {
            const groupName = await showDialog("New Group", "Enter the name of the new group:", "prompt");
            if(groupName && groupName.trim()) {
                settings.sidebarGroups.push(groupName.trim());
                saveSettings();
            }
        });

        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderGrid();
        });

        // Multi Select
        btnMultiSelect.addEventListener('click', () => {
            multiSelectMode = true;
            multiSelectToolbar.classList.remove('hidden');
            closeDetails();
            renderGrid();
        });

        btnCancelMulti.addEventListener('click', exitMultiSelect);
        
        btnDeleteMulti.addEventListener('click', async () => {
            if(selectedItems.size === 0) return;
            const confirmed = await showDialog("Delete Items", `Delete ${selectedItems.size} selected items?`, "confirm");
            if(confirmed) {
                libraryData = libraryData.filter(item => !selectedItems.has(item.id));
                await saveData();
                exitMultiSelect();
                renderGrid();
            }
        });

        btnAddFavMulti.addEventListener('click', async () => {
             if(selectedItems.size === 0) return;
             libraryData.forEach(item => {
                 if(selectedItems.has(item.id)) item.isFavourite = true;
             });
             await saveData();
             exitMultiSelect();
             renderGrid();
        });
        
        btnMultiInstall.addEventListener('click', async () => {
            if(selectedItems.size === 0) return;
            libraryData.forEach(item => {
                if(selectedItems.has(item.id)) {
                    item.forceInstalled = true;
                    item.isInstalled = true;
                }
            });
            await saveData();
            exitMultiSelect();
            renderGrid();
        });

        btnMultiUninstall.addEventListener('click', async () => {
            if(selectedItems.size === 0) return;
            libraryData.forEach(item => {
                if(selectedItems.has(item.id)) {
                    item.forceInstalled = false;
                    item.executable = "";
                    item.isInstalled = false;
                }
            });
            await saveData();
            exitMultiSelect();
            renderGrid();
        });

        btnDecidePlay.addEventListener('click', async () => {
            if(selectedItems.size < 2) {
                await showDialog("Not Enough Items", "Please select at least 2 items to play a minigame!", "alert");
                return;
            }
            decideModal.classList.remove('hidden');
        });

        btnCloseDecide.addEventListener('click', () => decideModal.classList.add('hidden'));

        btnStartRoulette.addEventListener('click', () => {
            decideModal.classList.add('hidden');
            startRoulette();
        });

        btnStartKoth.addEventListener('click', () => {
            decideModal.classList.add('hidden');
            startKoth();
        });

        // Add Modal
        btnAddActivity.addEventListener('click', () => addModal.classList.remove('hidden'));
        btnCloseModal.addEventListener('click', () => addModal.classList.add('hidden'));
        
        btnAddBrowseFile.addEventListener('click', async () => {
            const res = await fetch('/api/dialog/file');
            if(res.ok) {
                const data = await res.json();
                if(data.path) itemExecutable.value = data.path;
            }
        });

        btnAddBrowseFolder.addEventListener('click', async () => {
            const res = await fetch('/api/dialog/folder');
            if(res.ok) {
                const data = await res.json();
                if(data.path) itemExecutable.value = data.path;
            }
        });
        
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = e.target.querySelector('button[type="submit"]');
            if (submitBtn.disabled) return;
            submitBtn.disabled = true;
            const originalBtnHtml = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding...';

            const title = document.getElementById('item-title').value;
            const type = document.getElementById('item-type').value;
            let image = document.getElementById('item-image').value;

            if (!image) {
                try {
                    const res = await fetch(`/api/fetch-image?title=${encodeURIComponent(title)}&type=${type}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.url) image = data.url;
                    }
                } catch(err) {}
            }

            const tagsInput = document.getElementById('item-tags').value;
            let tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);
            if(tags.length === 0) {
                tags = [type.charAt(0).toUpperCase() + type.slice(1)];
            }

            const executable = itemExecutable.value.trim();

            const newItem = {
                id: Date.now().toString(),
                title: title,
                type: type,
                tags: tags,
                isFavourite: false,
                currentSeason: type === 'show' ? 1 : null,
                currentEpisode: type === 'show' ? 1 : null,
                image: image || "", 
                executable: executable,
                isInstalled: true,
                forceInstalled: false,
                lastPlayed: 0,
                dateAdded: Date.now()
            };
            libraryData.push(newItem);
            await saveData();
            addModal.classList.add('hidden');
            addForm.reset();
            submitBtn.innerHTML = originalBtnHtml;
            submitBtn.disabled = false;
            renderGrid();
        });

        // Edit Modal
        btnEditItem.addEventListener('click', () => {
            if(!currentDetailsItem) return;
            document.getElementById('edit-title').value = currentDetailsItem.title;
            document.getElementById('edit-type').value = currentDetailsItem.type;
            document.getElementById('edit-tags').value = (currentDetailsItem.tags || []).join(', ');
            document.getElementById('edit-executable').value = currentDetailsItem.executable || "";
            document.getElementById('edit-image').value = currentDetailsItem.image || "";
            document.getElementById('edit-is-installed').checked = currentDetailsItem.isInstalled;
            
            const isInstLabel = document.querySelector('label[for="edit-is-installed"]');
            const execLabel = document.getElementById('edit-executable-label');
            if(currentDetailsItem.type === 'game') {
                isInstLabel.textContent = "Game is Installed";
                if(execLabel) execLabel.textContent = "Executable Path";
            } else {
                isInstLabel.textContent = "Watched";
                if(execLabel) execLabel.textContent = "Link";
            }

            editModal.classList.remove('hidden');
        });

        document.getElementById('edit-type').addEventListener('change', (e) => {
            const isInstLabel = document.querySelector('label[for="edit-is-installed"]');
            const execLabel = document.getElementById('edit-executable-label');
            if(e.target.value === 'game') {
                isInstLabel.textContent = "Game is Installed";
                if(execLabel) execLabel.textContent = "Executable Path";
            } else {
                isInstLabel.textContent = "Watched";
                if(execLabel) execLabel.textContent = "Link";
            }
        });

        btnCloseEdit.addEventListener('click', () => editModal.classList.add('hidden'));
        
        btnBrowseFile.addEventListener('click', async () => {
            const res = await fetch('/api/dialog/file');
            if(res.ok) {
                const data = await res.json();
                if(data.path) document.getElementById('edit-executable').value = data.path;
            }
        });

        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if(!currentDetailsItem) return;
            
            const title = document.getElementById('edit-title').value;
            const type = document.getElementById('edit-type').value;
            let image = document.getElementById('edit-image').value.trim();
            
            if (image === "") {
                 try {
                    const res = await fetch(`/api/fetch-image?title=${encodeURIComponent(title)}&type=${type}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.url) image = data.url;
                    }
                } catch(err) {}
            }

            const tagsInput = document.getElementById('edit-tags').value;
            let tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);
            
            const isInstalled = document.getElementById('edit-is-installed').checked;
            currentDetailsItem.title = title;
            currentDetailsItem.type = type;
            currentDetailsItem.tags = tags;
            currentDetailsItem.executable = document.getElementById('edit-executable').value;
            currentDetailsItem.image = image;
            currentDetailsItem.isInstalled = isInstalled;
            currentDetailsItem.forceInstalled = isInstalled;
            
            const index = libraryData.findIndex(i => i.id === currentDetailsItem.id);
            if(index !== -1) libraryData[index] = currentDetailsItem;
            
            await saveData();
            await loadData();
            
            editModal.classList.add('hidden');
            
            const updatedItem = libraryData.find(i => i.id === currentDetailsItem.id);
            if(updatedItem) openDetails(updatedItem);
            renderGrid();
        });

        // Scan Modal
        const scanModal = document.getElementById('scan-modal');
        const btnOpenScan = document.getElementById('btn-open-scan');
        const btnCloseScan = document.getElementById('btn-close-scan');
        
        btnOpenScan.addEventListener('click', () => scanModal.classList.remove('hidden'));
        btnCloseScan.addEventListener('click', () => scanModal.classList.add('hidden'));

        // Settings Modal
        const themeSelect = document.getElementById('theme-select');
        btnSettings.addEventListener('click', () => {
            if (themeSelect) {
                themeSelect.value = settings.theme || 'default';
            }
            settingsModal.classList.remove('hidden');
        });
        btnCloseSettings.addEventListener('click', () => settingsModal.classList.add('hidden'));

        if (themeSelect) {
            themeSelect.addEventListener('change', () => {
                settings.theme = themeSelect.value;
                saveSettings();
                renderSettings();
            });
        }

        const closeOnLaunchToggle = document.getElementById('close-on-launch-toggle');
        if (closeOnLaunchToggle) {
            closeOnLaunchToggle.addEventListener('change', () => {
                settings.closeOnLaunch = closeOnLaunchToggle.checked;
                saveSettings();
            });
        }

        btnBrowseFolder.addEventListener('click', async () => {
            const res = await fetch('/api/dialog/folder');
            if(res.ok) {
                const data = await res.json();
                if(data.path) newFolderInput.value = data.path;
            }
        });

        btnAddFolder.addEventListener('click', () => {
            if(newFolderInput.value.trim() !== '') {
                settings.customFolders.push(newFolderInput.value.trim());
                newFolderInput.value = '';
                saveSettings();
            }
        });

        btnScanSteam.addEventListener('click', async () => {
            btnScanSteam.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning...';
            try {
                const includeUninstalled = document.getElementById('scan-steam-uninstalled').checked;
                const url = includeUninstalled ? '/api/scan/steam?uninstalled=true' : '/api/scan/steam';
                const res = await fetch(url, { method: 'POST' });
                const foundItems = await res.json();
                startReviewQueue(foundItems);
            } catch(e) {
                showDialog("Error", "Failed to scan Steam library.", "alert");
            } finally {
                btnScanSteam.innerHTML = '<i class="fa-brands fa-steam"></i> Scan Steam Library';
                settingsModal.classList.add('hidden');
            }
        });

        btnScanCustom.addEventListener('click', async () => {
            btnScanCustom.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning...';
            try {
                const res = await fetch('/api/scan/custom', { method: 'POST' });
                const foundItems = await res.json();
                startReviewQueue(foundItems);
            } catch(e) {
                showDialog("Error", "Failed to scan custom folders.", "alert");
            } finally {
                btnScanCustom.innerHTML = '<i class="fa-solid fa-folder-tree"></i> Scan Custom Folders';
                settingsModal.classList.add('hidden');
            }
        });

        // Details Panel
        btnCloseDetails.addEventListener('click', closeDetails);

        btnFavouriteItem.addEventListener('click', async () => {
            if(!currentDetailsItem) return;
            currentDetailsItem.isFavourite = !currentDetailsItem.isFavourite;
            
            if(currentDetailsItem.isFavourite) {
                btnFavouriteItem.classList.add('active');
                btnFavouriteItem.innerHTML = '<i class="fa-solid fa-star"></i>';
            } else {
                btnFavouriteItem.classList.remove('active');
                btnFavouriteItem.innerHTML = '<i class="fa-regular fa-star"></i>';
            }
            await saveData();
            renderGrid(); 
        });

        function setupHoldButton(btn, callback) {
            let timer, interval;
            const start = (e) => {
                if (e.button !== 0) return; // Only left click
                callback();
                timer = setTimeout(() => {
                    interval = setInterval(callback, 80);
                }, 400);
            };
            const stop = () => {
                clearTimeout(timer);
                clearInterval(interval);
            };
            btn.addEventListener('mousedown', start);
            btn.addEventListener('mouseup', stop);
            btn.addEventListener('mouseleave', stop);
        }

        setupHoldButton(btnIncreaseS, () => updateSeason(1));
        setupHoldButton(btnDecreaseS, () => updateSeason(-1));
        setupHoldButton(btnIncreaseEp, () => updateEpisode(1));
        setupHoldButton(btnDecreaseEp, () => updateEpisode(-1));

        btnDeleteItem.addEventListener('click', async () => {
            if(!currentDetailsItem) return;
            const confirmed = await showDialog("Delete Activity", `Are you sure you want to delete ${currentDetailsItem.title}?`, "confirm");
            if(confirmed) {
                libraryData = libraryData.filter(item => item.id !== currentDetailsItem.id);
                await saveData();
                closeDetails();
                renderGrid();
            }
        });

        btnPlayItem.addEventListener('click', async () => {
            if(!currentDetailsItem) return;
            playItem(currentDetailsItem.id);
        });

        btnToggleStatus.addEventListener('click', async () => {
            if(!currentDetailsItem) return;
            currentDetailsItem.isInstalled = !currentDetailsItem.isInstalled;
            currentDetailsItem.forceInstalled = currentDetailsItem.isInstalled;
            await saveData();
            renderGrid();
            openDetails(currentDetailsItem);
        });

        // Minigames Handlers
        btnCloseRoulette.addEventListener('click', () => {
            rouletteModal.classList.add('hidden');
            rouletteTrack.style.transition = 'none';
            rouletteTrack.style.transform = 'translateX(0)';
        });
        
        btnPlayWinner.addEventListener('click', () => {
            if(finalWinnerId) playItem(finalWinnerId);
        });

        btnCloseKoth.addEventListener('click', () => kothModal.classList.add('hidden'));
        
        btnPlayKothWinner.addEventListener('click', () => {
            if(finalWinnerId) playItem(finalWinnerId);
        });

        kothCardLeft.addEventListener('click', () => resolveKothMatch(kothCurrentWinner));
        kothCardRight.addEventListener('click', () => resolveKothMatch(kothCurrentChallenger));
    }

    async function playItem(id) {
        const item = libraryData.find(i => i.id === id);
        if(item) {
            item.lastPlayed = Date.now();
            await saveData();
            renderGrid(); // Refresh grid to apply sort if active
        }
        await fetch(`/api/launch?id=${encodeURIComponent(id)}`).catch(e => console.error("Failed to launch", e));

        if (settings.closeOnLaunch) {
            navigator.sendBeacon('/api/quit');
            setTimeout(() => {
                window.close();
            }, 100);
        }
    }

    function toggleSelection(id, element) {
        if (selectedItems.has(id)) {
            selectedItems.delete(id);
            element.classList.remove('selected');
        } else {
            selectedItems.add(id);
            element.classList.add('selected');
        }
        selectionCountEl.textContent = `${selectedItems.size} items selected`;

        let hasGames = false;
        selectedItems.forEach(id => {
            const item = libraryData.find(i => i.id === id);
            if(item && item.type === 'game') hasGames = true;
        });
        
        const btnMultiInstall = document.getElementById('btn-multi-install');
        const btnMultiUninstall = document.getElementById('btn-multi-uninstall');
        
        if (!hasGames && selectedItems.size > 0) {
            btnMultiInstall.innerHTML = '<i class="fa-solid fa-eye"></i> Watched';
            btnMultiUninstall.innerHTML = '<i class="fa-solid fa-eye-slash"></i> Unwatched';
        } else {
            btnMultiInstall.innerHTML = '<i class="fa-solid fa-download"></i> Installed';
            btnMultiUninstall.innerHTML = '<i class="fa-solid fa-ban"></i> Uninstalled';
        }
    }

    function exitMultiSelect() {
        multiSelectMode = false;
        selectedItems.clear();
        multiSelectToolbar.classList.add('hidden');
        renderGrid();
    }

    function openDetails(item) {
        currentDetailsItem = item;
        detailsPanel.classList.add('open');
        
        const placeholder = generatePlaceholder(item.title);
        const actualSrc = item.image ? `/api/proxy-image?url=${encodeURIComponent(item.image)}` : placeholder;
        detailsHero.style.backgroundImage = `url('${actualSrc}')`;
        
        detailsTitle.textContent = item.title;
        
        detailsTags.innerHTML = '';
        if (item.tags && item.tags.length > 0) {
            item.tags.forEach(tag => {
                const span = document.createElement('span');
                span.className = 'tag';
                span.textContent = tag;
                detailsTags.appendChild(span);
            });
        } else {
            const span = document.createElement('span');
            span.className = 'tag';
            span.textContent = item.type;
            detailsTags.appendChild(span);
        }

        if(item.isFavourite) {
            btnFavouriteItem.classList.add('active');
            btnFavouriteItem.innerHTML = '<i class="fa-solid fa-star"></i>';
        } else {
            btnFavouriteItem.classList.remove('active');
            btnFavouriteItem.innerHTML = '<i class="fa-regular fa-star"></i>';
        }

        if(item.type === 'show') {
            episodeTracker.classList.remove('hidden');
            currentSeasonEl.textContent = item.currentSeason || 1;
            currentEpisodeEl.textContent = item.currentEpisode || 1;
        } else {
            episodeTracker.classList.add('hidden');
        }

        if(item.type === 'game') {
            if(!item.isInstalled) {
                btnPlayItem.innerHTML = '<i class="fa-solid fa-download"></i> Install';
                btnPlayItem.style.background = "var(--bg-tertiary)";
                btnPlayItem.style.color = "#fff";
            } else {
                btnPlayItem.innerHTML = '<i class="fa-solid fa-play"></i> Play';
                btnPlayItem.style.background = "var(--accent-color)";
                btnPlayItem.style.color = "#000";
            }
        } else {
            btnPlayItem.innerHTML = '<i class="fa-solid fa-play"></i> Watch';
            btnPlayItem.style.background = "var(--accent-color)";
            btnPlayItem.style.color = "#000";
        }

        if (item.type === 'game') {
            btnToggleStatus.setAttribute('title', 'Toggle Installed Status');
            if (item.isInstalled) {
                btnToggleStatus.classList.add('active');
                btnToggleStatus.innerHTML = '<i class="fa-solid fa-download"></i>';
            } else {
                btnToggleStatus.classList.remove('active');
                btnToggleStatus.innerHTML = '<i class="fa-solid fa-download" style="opacity: 0.5;"></i>';
            }
        } else {
            btnToggleStatus.setAttribute('title', 'Toggle Watched Status');
            if (item.isInstalled) {
                btnToggleStatus.classList.add('active');
                btnToggleStatus.innerHTML = '<i class="fa-solid fa-eye"></i>';
            } else {
                btnToggleStatus.classList.remove('active');
                btnToggleStatus.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
            }
        }
    }

    function closeDetails() {
        detailsPanel.classList.remove('open');
        setTimeout(() => { currentDetailsItem = null; }, 400);
    }

    async function updateSeason(change) {
        if(!currentDetailsItem || currentDetailsItem.type !== 'show') return;
        
        let current = currentDetailsItem.currentSeason || 1;
        let newS = current + change;
        if(newS < 1) newS = 1;
        
        currentDetailsItem.currentSeason = newS;
        currentSeasonEl.textContent = newS;
        
        const index = libraryData.findIndex(i => i.id === currentDetailsItem.id);
        if(index !== -1) {
            libraryData[index] = currentDetailsItem;
            await saveData();
        }
    }

    async function updateEpisode(change) {
        if(!currentDetailsItem || currentDetailsItem.type !== 'show') return;
        
        let current = currentDetailsItem.currentEpisode || 1;
        let newEp = current + change;
        if(newEp < 1) newEp = 1;
        
        currentDetailsItem.currentEpisode = newEp;
        currentEpisodeEl.textContent = newEp;
        
        const index = libraryData.findIndex(i => i.id === currentDetailsItem.id);
        if(index !== -1) {
            libraryData[index] = currentDetailsItem;
            await saveData();
        }
    }

    // --- Minigames ---
    function startRoulette() {
        rouletteModal.classList.remove('hidden');
        btnPlayWinner.style.display = 'none';
        rouletteWinnerText.textContent = 'Spinning...';
        rouletteTrack.style.transition = 'none';
        rouletteTrack.style.transform = 'translateX(0)';
        rouletteTrack.innerHTML = '';

        const selectedArr = libraryData.filter(i => selectedItems.has(i.id));
        
        const trackCount = 50;
        let trackHTML = '';
        const cardWidth = 220; 
        let winnerIndex = trackCount - 5; 
        let winnerItem = null;

        for(let i=0; i<trackCount; i++) {
            const randomItem = selectedArr[Math.floor(Math.random() * selectedArr.length)];
            if(i === winnerIndex) winnerItem = randomItem;
            const placeholder = generatePlaceholder(randomItem.title);
            trackHTML += `
                <div class="roulette-card">
                    <img src="${randomItem.image || placeholder}" onerror="this.onerror=null; this.src='${placeholder}';">
                    <div class="item-overlay" style="opacity:1"><h3 class="item-title">${randomItem.title}</h3></div>
                </div>
            `;
        }
        rouletteTrack.innerHTML = trackHTML;
        
        setTimeout(() => {
            rouletteTrack.style.transition = 'transform 6s cubic-bezier(0.1, 0.8, 0.2, 1)';
            const targetX = -(winnerIndex * cardWidth - 400 + cardWidth/2);
            const offset = (Math.random() - 0.5) * 150;
            rouletteTrack.style.transform = `translateX(${targetX + offset}px)`;
            
            setTimeout(() => {
                rouletteWinnerText.textContent = winnerItem.title;
                finalWinnerId = winnerItem.id;
                btnPlayWinner.style.display = 'block';
            }, 6000);
        }, 100);
    }

    function startKoth() {
        const selectedArr = libraryData.filter(i => selectedItems.has(i.id));
        kothQueue = selectedArr.sort(() => Math.random() - 0.5);
        
        if(kothQueue.length < 2) return;
        
        kothModal.classList.remove('hidden');
        kothWinnerContainer.classList.add('hidden');
        document.getElementById('koth-battle-arena').style.display = 'flex';
        
        kothTotalMatches = kothQueue.length - 1;
        kothCurrentMatch = 1;
        
        kothCurrentWinner = kothQueue.shift();
        kothCurrentChallenger = kothQueue.shift();
        
        renderKothMatch();
    }

    function renderKothMatch() {
        kothProgress.textContent = `Match ${kothCurrentMatch} of ${kothTotalMatches}`;
        
        const phLeft = generatePlaceholder(kothCurrentWinner.title);
        kothImgLeft.src = kothCurrentWinner.image || phLeft;
        kothImgLeft.onerror = () => { kothImgLeft.src = phLeft; };
        kothTitleLeft.textContent = kothCurrentWinner.title;
        
        const phRight = generatePlaceholder(kothCurrentChallenger.title);
        kothImgRight.src = kothCurrentChallenger.image || phRight;
        kothImgRight.onerror = () => { kothImgRight.src = phRight; };
        kothTitleRight.textContent = kothCurrentChallenger.title;
    }

    function resolveKothMatch(winner) {
        kothCurrentWinner = winner;
        if(kothQueue.length === 0) {
            kothProgress.textContent = "Winner Declared!";
            document.getElementById('koth-battle-arena').style.display = 'none';
            kothWinnerContainer.classList.remove('hidden');
            finalWinnerId = kothCurrentWinner.id;
        } else {
            kothCurrentChallenger = kothQueue.shift();
            kothCurrentMatch++;
            renderKothMatch();
        }
    }

    init();
});
