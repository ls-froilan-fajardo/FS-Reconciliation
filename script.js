// ===================== Global State =====================
let fsTableState = null; // Financial Services (Left)
let boTableState = null; // Back Office (Right)
let globalActionHistory = []; 
let isMatchAllActive = true; 
let isRedFilterActive = true;
let isSortByAmountActive = false;

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    setButtonStates();
    initModal();
    initFloatingWidget();
});

// ===================== Floating Widget Logic =====================
function initFloatingWidget() {
    const widget = document.getElementById('floatingWidget');
    const header = document.getElementById('floatingHeader');
    let isDragging = false;
    let startX, startY, initialLeft, initialTop;

    if (header) {
        header.addEventListener('mousedown', (e) => {
            isDragging = true; startX = e.clientX; startY = e.clientY;
            const rect = widget.getBoundingClientRect();
            initialLeft = rect.left; initialTop = rect.top;
            widget.style.bottom = 'auto'; widget.style.right = 'auto';
            widget.style.left = `${initialLeft}px`; widget.style.top = `${initialTop}px`;
            widget.style.opacity = '0.9';
        });
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX; const dy = e.clientY - startY;
            widget.style.left = `${initialLeft + dx}px`; widget.style.top = `${initialTop + dy}px`;
        });
        document.addEventListener('mouseup', () => { isDragging = false; widget.style.opacity = '1'; });
    }
}

function updateFloatingStats() {
    const selectedCells = document.querySelectorAll('td.selected-cell');
    let sum = 0; let count = 0;
    selectedCells.forEach(cell => {
        const val = parseMoney(cell.textContent);
        if (!isNaN(val)) sum += val;
        count++;
    });
    const sumEl = document.getElementById('floatSum');
    const countEl = document.getElementById('floatCount');
    if (sumEl) sumEl.textContent = sum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (countEl) countEl.textContent = count;
}

// ===================== Modal & Theme =====================
function initModal() {
    const helpBtn = document.getElementById('helpBtn');
    const modal = document.getElementById('helpModal');
    const closeBtn = document.getElementById('closeHelpBtn');

    if (helpBtn && modal && closeBtn) {
        helpBtn.addEventListener('click', () => { modal.classList.remove('hidden'); });
        closeBtn.addEventListener('click', () => { modal.classList.add('hidden'); });
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
    }
}

function initTheme() {
    const themeBtn = document.getElementById('themeToggleBtn');
    const storedTheme = localStorage.getItem('theme');
    if (storedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        if(themeBtn) themeBtn.textContent = '☀ Light';
    } else {
        document.body.removeAttribute('data-theme');
        if(themeBtn) themeBtn.textContent = '🌙 Dark';
    }
    if(themeBtn) {
        themeBtn.addEventListener('click', () => {
            const isDark = document.body.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.body.removeAttribute('data-theme');
                themeBtn.textContent = '🌙 Dark';
                localStorage.setItem('theme', 'light');
            } else {
                document.body.setAttribute('data-theme', 'dark');
                themeBtn.textContent = '☀ Light';
                localStorage.setItem('theme', 'dark');
            }
            refreshBoth();
        });
    }
}

function setButtonStates() {
    const matchBtn = document.getElementById('matchAllBtn');
    const redBtn = document.getElementById('showRedOnlyBtn');
    const sortBtn = document.getElementById('sortAmountBtn');

    if (matchBtn) {
        matchBtn.style.backgroundColor = isMatchAllActive ? '#16a34a' : '';
        matchBtn.textContent = isMatchAllActive ? 'Alignment: ON' : 'Match IDs';
    }
    if (redBtn) {
        redBtn.style.backgroundColor = isRedFilterActive ? '#dc2626' : '';
        redBtn.textContent = isRedFilterActive ? 'Red Only' : 'Show Red';
    }
    if (sortBtn) {
        sortBtn.style.backgroundColor = isSortByAmountActive ? '#16a34a' : '';
        sortBtn.textContent = isSortByAmountActive ? 'Amount Sort: ON' : 'Sort Amount';
    }
}

// ===================== Helpers =====================
function normalizeDate(raw, formatType) {
    if (raw === null || raw === undefined) return '';
    const str = String(raw).trim();
    if (str === '') return '';
    let datePart = str.split(/[\sT]/)[0]; 
    if (datePart.includes('-')) {
        const parts = datePart.split('-');
        if (parts.length === 3) {
            let [y, m, d] = parts;
            if (y.length === 2) y = '20' + y;
            m = m.padStart(2, '0'); d = d.padStart(2, '0');
            return `${y}-${m}-${d}`;
        }
        return datePart;
    }
    if (datePart.includes('/')) {
        const parts = datePart.split('/');
        if (parts.length !== 3) return datePart;
        let day, month, year;
        if (formatType.startsWith('DD/MM')) { [day, month, year] = parts; } 
        else if (formatType.startsWith('MM/DD')) { [month, day, year] = parts; } 
        else { [day, month, year] = parts; }
        if (year.length === 2) year = '20' + year;
        day = day.padStart(2, '0'); month = month.padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    if (datePart.includes('.')) {
        const parts = datePart.split('.');
        if (parts.length !== 3) return datePart;
        let day, month, year;
        if (formatType.startsWith('MM.DD')) { [month, day, year] = parts; } 
        else { [day, month, year] = parts; }
        if (year.length === 2) year = '20' + year;
        day = day.padStart(2, '0'); month = month.padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return datePart;
}

function extractTime(raw) {
    if (!raw) return '';
    const str = String(raw).trim();
    if (str.includes('T')) return str.split('T')[1].split('.')[0]; 
    if (str.includes(' ')) {
        const parts = str.split(' ');
        const timePart = parts.find(p => p.includes(':'));
        return timePart || '';
    }
    return '';
}

function formatToLongDate(isoDate, shortYear = false) {
    if (!isoDate) return ''; 
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    let year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    if (shortYear && year.length === 4) year = year.slice(-2);
    if (monthIndex >= 0 && monthIndex < 12) return `${MONTH_NAMES[monthIndex]} ${day}, ${year}`;
    return isoDate;
}

function parseMoney(val) {
    if (!val) return 0;
    const clean = String(val).replace(/[^0-9.\-]/g, ''); 
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
}

// ===================== Global Logic =====================
function updateGlobalDateFilter() {
    const dateSet = new Set();
    const boFormat = 'DD/MM/YYYY'; 
    const extractDates = (state, format) => {
        if (!state || !state.csvData || !state.headerRow) return;
        const dateIdx = state.headerRow.indexOf("Date");
        if (dateIdx !== -1) {
            state.csvData.forEach(row => {
                if (row[dateIdx]) {
                    const d = normalizeDate(row[dateIdx], format);
                    if (d.split('-').length === 3) dateSet.add(d); 
                }
            });
        }
    };
    extractDates(boTableState, boFormat);
    extractDates(fsTableState, 'ISO'); 
    
    const sortedDates = Array.from(dateSet).sort((a, b) => new Date(a) - new Date(b));
    const select = document.getElementById('globalDateFilter');
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = '<option value="">All Dates</option>';
    sortedDates.forEach(isoDate => {
        const opt = document.createElement('option');
        opt.value = isoDate;
        opt.textContent = formatToLongDate(isoDate, true); 
        select.appendChild(opt);
    });
    if (dateSet.has(currentVal)) select.value = currentVal;
}

// ===================== Event Listeners =====================
const setupBtn = (id, callback) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', callback);
};

setupBtn('matchAllBtn', function() {
    isMatchAllActive = !isMatchAllActive;
    setButtonStates();
    refreshBoth();
});

setupBtn('showRedOnlyBtn', function() {
    isRedFilterActive = !isRedFilterActive;
    setButtonStates();
    applyRedFilter();
});

setupBtn('sortAmountBtn', function() {
    performUnifiedAction('undoAll'); 
    isSortByAmountActive = !isSortByAmountActive;
    setButtonStates();
    refreshBoth();
});

setupBtn('resetViewBtn', function() {
    if (confirm("Clear all data and reset?")) {
        if (fsTableState) fsTableState.resetData();
        if (boTableState) boTableState.resetData();
        globalActionHistory = [];
        const dateFilter = document.getElementById('globalDateFilter');
        if(dateFilter) dateFilter.innerHTML = '<option value="">All Dates</option>';
        isMatchAllActive = true; 
        isRedFilterActive = true; 
        isSortByAmountActive = false;
        updateFloatingStats();
        setButtonStates();
    }
});

const dateEl = document.getElementById('globalDateFilter');
if(dateEl) {
    dateEl.addEventListener('change', () => {
        performUnifiedAction('undoAll');
    });
}

setupBtn('btnShift', () => performUnifiedAction('add'));
setupBtn('btnRemove', () => performUnifiedAction('delete'));
setupBtn('btnUndo', () => performUnifiedAction('undo'));
setupBtn('btnUndoAll', () => performUnifiedAction('undoAll'));

document.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); performUnifiedAction('add'); }
    if (e.code === 'Delete') { e.preventDefault(); performUnifiedAction('delete'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); performUnifiedAction('undo'); }
});

// ===================== CENTRAL LOGIC =====================

function getSortValue(row, mode, state, isFS) {
    if (!row) return (mode === 'date') ? 8640000000000000 : -Infinity;
    
    const r = row.data;
    
    if (mode === 'amount') {
        if (!isFS) {
            const idx = state.headerRow.indexOf('Amount');
            return idx !== -1 ? parseMoney(r[idx]) : 0;
        } else {
            const netIdx = state.headerRow.indexOf('Net amount');
            return netIdx !== -1 ? parseMoney(r[netIdx]) : 0;
        }
    } 
    else {
        const dateIdx = state.headerRow.indexOf('Date');
        if (dateIdx === -1) return 8640000000000000;
        
        let format = isFS ? 'ISO' : 'DD/MM/YYYY';
        const dStr = r[dateIdx];
        if (!dStr) return 8640000000000000;
        
        const t = new Date(normalizeDate(dStr, format) + ' ' + (extractTime(dStr) || '00:00:00')).getTime();
        return (isNaN(t) || t === 0) ? 8640000000000000 : t;
    }
}

function refreshBoth() {
    if (!fsTableState || !boTableState) return;

    let fsRows = fsTableState.getFilteredRows();
    let boRows = boTableState.getFilteredRows();

    // 1. ALIGNMENT
    if (isMatchAllActive) {
        
        const getID = (row, idx, isFS) => {
            if (!row) return null;
            let id = (row.data[idx] || '').trim().toLowerCase();
            if (isFS && id.startsWith('ad-')) {
                id = id.replace(/^ad-/, '');
            }
            return id;
        };

        const fsIDIdx = fsTableState.headerRow.indexOf("ID");
        const boIDIdx = boTableState.headerRow.indexOf("Payment reference");

        if (fsIDIdx !== -1 && boIDIdx !== -1) {
            fsRows.sort((a, b) => {
                const idA = getID(a, fsIDIdx, true);
                const idB = getID(b, fsIDIdx, true);
                if (idA < idB) return -1;
                if (idA > idB) return 1;
                return 0;
            });
            boRows.sort((a, b) => {
                const idA = getID(a, boIDIdx, false);
                const idB = getID(b, boIDIdx, false);
                if (idA < idB) return -1;
                if (idA > idB) return 1;
                return 0;
            });

            const alignedFS = [];
            const alignedBO = [];
            let f = 0, b = 0;
            const maxF = fsRows.length;
            const maxB = boRows.length;

            while (f < maxF || b < maxB) {
                const fsRow = (f < maxF) ? fsRows[f] : null;
                const boRow = (b < maxB) ? boRows[b] : null;
                const fsID = getID(fsRow, fsIDIdx, true);
                const boID = getID(boRow, boIDIdx, false);

                if (fsID !== null && boID !== null && fsID === boID) {
                    alignedFS.push(fsRow); alignedBO.push(boRow); f++; b++;
                } 
                else if (boID === null || (fsID !== null && fsID < boID)) {
                    alignedFS.push(fsRow); alignedBO.push({ data: { _isBlank: true } }); f++;
                } 
                else {
                    alignedFS.push({ data: { _isBlank: true } }); alignedBO.push(boRow); b++;
                }
            }
            fsRows = alignedFS;
            boRows = alignedBO;
        }
    }

    // 2. SORTING
    let mode = isSortByAmountActive ? 'amount' : 'date';

    if (isMatchAllActive) {
        const combined = fsRows.map((f, i) => ({ fs: f, bo: boRows[i] }));
        
        combined.sort((a, b) => {
            const getPairValue = (pair) => {
                const valFS = getSortValue(pair.fs, mode, fsTableState, true);
                const valBO = getSortValue(pair.bo, mode, boTableState, false);
                
                const invalidAmt = -Infinity;
                const invalidDate = 8640000000000000;

                if (mode === 'date') {
                    if (valFS === invalidDate) return valBO;
                    if (valBO === invalidDate) return valFS;
                    return Math.min(valFS, valBO);
                } else {
                    if (valFS === invalidAmt) return valBO;
                    if (valBO === invalidAmt) return valFS;
                    return Math.max(valFS, valBO);
                }
            };

            const valA = getPairValue(a);
            const valB = getPairValue(b);

            if (valA === valB) {
                const idxA = (a.fs && a.fs.originalIndex !== undefined) ? a.fs.originalIndex : (a.bo ? a.bo.originalIndex : 0);
                const idxB = (b.fs && b.fs.originalIndex !== undefined) ? b.fs.originalIndex : (b.bo ? b.bo.originalIndex : 0);
                return idxA - idxB;
            }

            if (mode === 'date') return valA - valB; 
            return valB - valA; 
        });

        fsRows = combined.map(c => c.fs);
        boRows = combined.map(c => c.bo);

    } else {
        const sorter = (a, b, isFS) => {
            const valA = getSortValue(a, mode, isFS ? fsTableState : boTableState, isFS);
            const valB = getSortValue(b, mode, isFS ? fsTableState : boTableState, isFS);
            
            if (valA === valB) {
                 return a.originalIndex - b.originalIndex;
            }

            if (mode === 'date') return valA - valB;
            return valB - valA;
        };
        fsRows.sort((a, b) => sorter(a, b, true));
        boRows.sort((a, b) => sorter(a, b, false));
    }

    // 3. Render
    fsTableState.renderFinal(fsRows);
    boTableState.renderFinal(boRows);

    updatePaymentIDHighlights();
    if (isRedFilterActive) applyRedFilter();
    else {
        updateTotalsDOM('outputFS', true);
        updateTotalsDOM('outputBO', false);
    }
    updateFloatingStats();
}

// ===================== Core Functions (Actions) =====================
function performUnifiedAction(actionType) {
    const isFsActive = fsTableState && fsTableState.selectedRows.size > 0;
    const isBoActive = boTableState && boTableState.selectedRows.size > 0;

    if (actionType === 'undoAll') {
        while (globalActionHistory.length > 0) {
            const lastAction = globalActionHistory.pop();
            if (lastAction.affectedFS && fsTableState) fsTableState.handleUndo(false);
            if (lastAction.affectedBO && boTableState) boTableState.handleUndo(false);
        }
        refreshBoth();
        return;
    }

    if (actionType === 'undo') {
        if (globalActionHistory.length === 0) return;
        const lastAction = globalActionHistory.pop();
        if (lastAction.affectedFS && fsTableState) fsTableState.handleUndo(false);
        if (lastAction.affectedBO && boTableState) boTableState.handleUndo(false);
        refreshBoth();
        return;
    }

    if (!isFsActive && !isBoActive) return;

    globalActionHistory.push({
        type: actionType,
        affectedFS: isFsActive,
        affectedBO: isBoActive
    });

    if (isFsActive) {
        if (actionType === 'add') fsTableState.handleAddRow();
        else if (actionType === 'delete') fsTableState.handleDeleteRow();
    }
    if (isBoActive) {
        if (actionType === 'add') boTableState.handleAddRow();
        else if (actionType === 'delete') boTableState.handleDeleteRow();
    }

    refreshBoth();
}

function updateTotalsDOM(outputId, isFS) {
    const container = document.getElementById(outputId);
    if (!container) return;
    const tableBody = container.querySelector('tbody');
    if (!tableBody) return;
    
    const totalsRow = tableBody.querySelector('.totals-row');
    const rows = Array.from(tableBody.querySelectorAll('tr:not(.totals-row)')).filter(tr => tr.style.display !== 'none');
    
    if (rows.length === 0) { 
        if (totalsRow) totalsRow.innerHTML = ''; 
        return; 
    }

    const numCols = rows[0]?.children.length || (isFS ? 10 : 5);
    const sums = new Array(numCols).fill(0);

    rows.forEach(tr => {
        for (let i = 0; i < numCols; i++) {
            const txt = tr.children[i]?.textContent || "";
            if (txt.trim() === "" || txt === "&nbsp;") continue;
            const val = parseMoney(txt);
            if (!isNaN(val)) sums[i] += val;
        }
    });

    if (totalsRow) {
        totalsRow.innerHTML = '';
        for (let i = 0; i < numCols; i++) {
            const td = document.createElement('td');
            if (i === 0) {
                td.textContent = isRedFilterActive ? 'Filtered' : 'Total';
            } else if (isFS) {
                if (i >= 1 && i <= 3) td.textContent = '';
                else td.textContent = sums[i].toFixed(2);
            } else {
                if (i === 1) td.textContent = '';
                else td.textContent = sums[i].toFixed(2);
            }
            totalsRow.appendChild(td);
        }
    }
}

function applyRedFilter() {
    const fsRows = document.querySelectorAll('#outputFS table tbody tr:not(.totals-row)');
    const boRows = document.querySelectorAll('#outputBO table tbody tr:not(.totals-row)');
    const maxLength = Math.max(fsRows.length, boRows.length);
    
    for (let i = 0; i < maxLength; i++) {
        const fsRow = fsRows[i];
        const boRow = boRows[i];
        let hasRed = false;

        // CHANGED: We now scan every cell in the row. If ANY cell has a red background or red text, we flag it.
        const checkRowForRed = (row) => {
            if (!row) return false;
            for (let c = 0; c < row.cells.length; c++) {
                const cell = row.cells[c];
                const bg = cell.style.backgroundColor || '';
                const color = cell.style.color || '';
                if (bg.includes('var(--highlight-red-bg)') || color.includes('var(--highlight-red-text)')) {
                    return true;
                }
            }
            return false;
        };

        if (checkRowForRed(fsRow) || checkRowForRed(boRow)) {
            hasRed = true;
        }

        // By applying visibility to both at the same time, we ensure the paired rows stay aligned
        if (fsRow) fsRow.style.display = (isRedFilterActive && !hasRed) ? 'none' : '';
        if (boRow) boRow.style.display = (isRedFilterActive && !hasRed) ? 'none' : '';
    }
    
    updateTotalsDOM('outputFS', true);
    updateTotalsDOM('outputBO', false);
}

// ===================== CSV Panel Class =====================
class CSVPanel {
    constructor(fileInputId, filterDivId, outputDivId, isFS) {
        this.fileInputId = fileInputId;
        this.filterDivId = filterDivId;
        this.outputDivId = outputDivId;
        this.isFS = isFS;
        this.csvData = [];
        this.headerRow = [];
        this.selectedRows = new Set();
        this.actionHistory = [];
        this.init();
    }

    init() {
        const input = document.getElementById(this.fileInputId);
        if (input) {
            input.addEventListener('change', async (e) => {
                const files = e.target.files;
                if (!files || files.length === 0) return;
                
                let allDataRows = [];
                let firstHeader = [];

                for (let i = 0; i < files.length; i++) {
                    const text = await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onload = (event) => resolve(event.target.result);
                        reader.readAsText(files[i]);
                    });

                    if (!text) continue;
                    const lines = text.trim().split('\n');
                    if (lines.length === 0) continue;
                    
                    if (i === 0) {
                        firstHeader = this.parseCSVLine(lines[0]);
                    }
                    
                    const dataLines = lines.slice(1).map(line => this.parseCSVLine(line)).filter(r => r.length > 1);
                    allDataRows.push(...dataLines);
                }

                this.headerRow = firstHeader;
                this.csvData = allDataRows;
                this.processData();
            });
        }
    }

    resetData() {
        this.csvData = [];
        this.headerRow = [];
        this.selectedRows.clear();
        this.actionHistory = [];
        document.getElementById(this.outputDivId).innerHTML = '';
        if (this.filterDivId) document.getElementById(this.filterDivId).innerHTML = '';
        const fileInput = document.getElementById(this.fileInputId);
        if(fileInput) fileInput.value = '';
    }

    processData() {
        if (!this.isFS) {
            const refIdx = this.headerRow.indexOf("Payment reference");
            const typeIdx = this.headerRow.indexOf("Line Type");
            const amtIdx = this.headerRow.indexOf("Amount");

            this.headerRow.push("Calculated Fees");
            const calcFeeIdx = this.headerRow.length - 1;

            const grouped = new Map();
            const uniqueData = [];

            this.csvData.forEach(row => {
                const ref = refIdx !== -1 ? row[refIdx] : '';
                const isFee = typeIdx !== -1 && row[typeIdx] === 'FEE';
                const amt = amtIdx !== -1 ? parseMoney(row[amtIdx]) : 0;
                
                if (!ref) {
                    row[calcFeeIdx] = isFee ? amt : 0;
                    if (isFee && amtIdx !== -1) row[amtIdx] = "0"; 
                    uniqueData.push(row);
                    return;
                }

                if (!grouped.has(ref)) {
                    const newRow = [...row];
                    newRow[calcFeeIdx] = isFee ? amt : 0;
                    if (isFee && amtIdx !== -1) newRow[amtIdx] = "0";
                    grouped.set(ref, newRow);
                    uniqueData.push(newRow);
                } else {
                    const existingRow = grouped.get(ref);
                    if (isFee) {
                        existingRow[calcFeeIdx] = (existingRow[calcFeeIdx] || 0) + amt;
                    } else {
                        if (amtIdx !== -1) {
                            existingRow[amtIdx] = (parseMoney(existingRow[amtIdx]) + amt).toString();
                        }
                        const dateIdx = this.headerRow.indexOf("Date");
                        if (dateIdx !== -1 && !existingRow[dateIdx] && row[dateIdx]) existingRow[dateIdx] = row[dateIdx];
                    }
                }
            });
            this.csvData = uniqueData; 
        }

        const statusIdx = this.headerRow.indexOf("Status"); 
        this.generateCheckboxes(this.isFS ? statusIdx : -1);
        updateGlobalDateFilter();
        refreshBoth(); 
    }

    parseCSVLine(line) {
        const result = [];
        let cur = '', q = false;
        for (let i = 0; i < line.length; i++) {
            if (line[i] === '"' && line[i-1] !== '\\') q = !q;
            else if (line[i] === ',' && !q) { result.push(cur); cur = ''; }
            else cur += line[i];
        }
        result.push(cur);
        return result.map(c => c.replace(/^"(.*)"$/, '$1').trim());
    }

    generateCheckboxes(col) {
        if (!this.filterDivId) return;
        const div = document.getElementById(this.filterDivId);
        if (!div || col === -1) return;
        div.innerHTML = '';
        const items = [...new Set(this.csvData.map(r => {
            let v = (r[col] || '').trim();
            return !this.isFS ? v.replace(/\s*\(.*?\)\s*/g, '').trim() : v;
        }).filter(v => v !== ''))].sort();
        items.forEach(item => {
            const lbl = document.createElement('label');
            const cb = document.createElement('input'); 
            cb.type = 'checkbox'; 
            cb.value = item;
            cb.checked = true; 
            cb.addEventListener('change', refreshBoth);
            lbl.appendChild(cb);
            lbl.appendChild(document.createTextNode(' ' + item));
            div.appendChild(lbl);
        });
    }

    // === FILTERING ===
    getFilteredRows() {
        let rows = this.csvData.map((row, index) => ({ data: row, originalIndex: index }));
        
        if (this.filterDivId) {
            let checked = Array.from(document.querySelectorAll(`#${this.filterDivId} input:checked`)).map(cb => cb.value);
            const allCheckboxes = document.querySelectorAll(`#${this.filterDivId} input`);
            if (allCheckboxes.length > 0 && checked.length === 0) {
                rows = [];
            } else if (checked.length > 0) {
                const colIdx = this.isFS ? this.headerRow.indexOf("Status") : -1;
                if (colIdx !== -1) {
                    rows = rows.filter(wrapper => {
                        let v = (wrapper.data[colIdx] || '').trim();
                        if (!this.isFS) v = v.replace(/\s*\(.*?\)\s*/g, '').trim();
                        return checked.includes(v);
                    });
                }
            }
        }

        const dateFilterVal = document.getElementById('globalDateFilter')?.value;
        const boFormat = 'DD/MM/YYYY';
        const dateIdx = this.headerRow.indexOf("Date");
        if (dateFilterVal && dateIdx !== -1) {
            const format = this.isFS ? 'ISO' : boFormat;
            rows = rows.filter(w => normalizeDate(w.data[dateIdx], format) === dateFilterVal);
        }

        return rows;
    }

    // === RENDER ===
    renderFinal(rowsToRender) {
        this.selectedRows.clear();
        const outputDiv = document.getElementById(this.outputDivId);
        outputDiv.innerHTML = '';
        
        const table = document.createElement('table');
        
        const displayHeaders = this.isFS 
            ? ['Payment ID', 'Card last 4', 'Date', 'Status', 'Net Sale', 'Fees', 'Gross amount', 'Tips', 'Refunds', 'Surcharge'] 
            : ['PaymentRef', 'Date', 'Amount', 'Fees', 'Paid'];
        
        table.innerHTML = `<thead><tr>${displayHeaders.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
        const tbody = document.createElement('tbody');

        rowsToRender.forEach(wrapper => {
            const r = wrapper ? wrapper.data : { _isBlank: true };
            const tr = document.createElement('tr');
            if (wrapper) tr.dataset.sourceIndex = wrapper.originalIndex;
            tr.addEventListener('click', (e) => this.toggleRowSelection(tr, e));
            
            displayHeaders.forEach(h => {
                const td = document.createElement('td');
                if (r._isBlank) { td.innerHTML = '&nbsp;'; tr.appendChild(td); return; }

                let valToDisplay = '';
                if (h === 'Time') {
                    const dIdx = this.headerRow.indexOf("Date");
                    if (dIdx !== -1) valToDisplay = extractTime(r[dIdx]);
                    td.textContent = valToDisplay;
                    tr.appendChild(td);
                    return;
                }

                if (!this.isFS && h === 'Paid') {
                    const amtIdx = this.headerRow.indexOf('Amount');
                    const feeIdx = this.headerRow.indexOf('Calculated Fees');
                    const amtVal = amtIdx !== -1 ? parseMoney(r[amtIdx]) : 0;
                    const feeVal = feeIdx !== -1 ? parseMoney(r[feeIdx]) : 0;
                    td.textContent = (amtVal + feeVal).toFixed(2);
                    tr.appendChild(td);
                    return;
                }

                let lookup = h;
                if (this.isFS) {
                    if (h === 'Payment ID') lookup = 'ID';
                    if (h === 'Net Sale') lookup = 'Net amount'; 
                    if (h === 'Fees') lookup = 'Fees amount'; 
                    if (h === 'Gross amount') lookup = 'Amount';
                    if (h === 'Tips') lookup = 'Gratuity amount';
                    if (h === 'Refunds') lookup = 'Refunded amount';
                    if (h === 'Surcharge') lookup = 'Surcharge amount';
                } else {
                    if (h === 'PaymentRef') lookup = 'Payment reference';
                    if (h === 'Fees') lookup = 'Calculated Fees';
                }
                const idx = this.headerRow.indexOf(lookup);
                
                if (idx !== -1) {
                    let val = r[idx];
                    if (['Date'].includes(h) || ['Date'].includes(lookup)) {
                        const format = this.isFS ? 'ISO' : 'DD/MM/YYYY';
                        const isoDate = normalizeDate(val, format); 
                        val = formatToLongDate(isoDate, true); 
                    }

                    if (this.isFS && h === 'Payment ID' && val) {
                        val = String(val).replace(/^ad-/i, '');
                    }

                    const isMoney = ['Amount', 'Net amount', 'Fees amount', 'Calculated Fees', 'Tips', 'Paid', 'Refunds', 'Tip', 'Gratuity amount', 'Refunded amount', 'Surcharge amount'].includes(lookup) || h === 'Paid' || h === 'Fees' || h === 'Gross amount';
                    td.textContent = isMoney ? parseFloat(val || 0).toFixed(2) : (val || '');
                } else {
                    const isTextField = ['Account', 'Card last 4', 'Payment ID', 'PaymentRef', 'Status'].includes(h);
                    td.textContent = isTextField ? '' : '0.00';
                    if(isTextField && idx !== -1) td.textContent = r[idx] || '';
                }
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });

        const totalsRow = document.createElement('tr');
        totalsRow.classList.add('totals-row');
        tbody.appendChild(totalsRow);
        table.appendChild(tbody);
        outputDiv.appendChild(table);
    }

    // === EDIT METHODS ===
    handleAddRow() {
        if (this.selectedRows.size === 0) return;
        const selectedTrs = Array.from(this.selectedRows);
        let minIndex = Infinity;
        selectedTrs.forEach(tr => {
            const idx = parseInt(tr.dataset.sourceIndex);
            if (!isNaN(idx) && idx < minIndex) minIndex = idx;
        });
        if (minIndex === Infinity) return;
        
        const originalRow = this.csvData[minIndex];
        const ghostRow = [...originalRow];
        ghostRow._isBlank = true;

        this.csvData.splice(minIndex, 0, ghostRow);
        this.actionHistory.push({ type: 'add', index: minIndex });
        refreshBoth();
    }

    handleDeleteRow() {
        if (this.selectedRows.size === 0) return;
        const selectedTrs = Array.from(this.selectedRows);
        const indices = selectedTrs.map(tr => parseInt(tr.dataset.sourceIndex)).filter(i => !isNaN(i));
        const uniqueIndices = [...new Set(indices)].sort((a, b) => b - a);
        const deletedItems = [];
        uniqueIndices.forEach(idx => {
            const deleted = this.csvData.splice(idx, 1);
            deletedItems.push({ index: idx, row: deleted[0] });
        });
        this.actionHistory.push({ type: 'delete', items: deletedItems });
        this.selectedRows.clear();
        refreshBoth();
    }

    handleUndo(shouldUpdateUI) {
        if (this.actionHistory.length === 0) return;
        const lastAction = this.actionHistory.pop();
        if (lastAction.type === 'add') {
            this.csvData.splice(lastAction.index, 1);
        } else if (lastAction.type === 'delete') {
            [...lastAction.items].reverse().forEach(item => {
                this.csvData.splice(item.index, 0, item.row);
            });
        }
        if (shouldUpdateUI) refreshBoth();
    }

    // === SELECTION ===
    toggleRowSelection(tr, e) {
        const isMulti = e.ctrlKey || e.metaKey;
        const isAlt = e.altKey;
        const cell = e.target.closest('td');

        if (!isMulti && !isAlt) {
            if (fsTableState) fsTableState.clearSelectionInternal();
            if (boTableState) boTableState.clearSelectionInternal();
        }

        if (isAlt) {
            Array.from(tr.children).forEach(c => c.classList.add('selected-cell'));
            tr.classList.add('active-row');
            this.selectedRows.add(tr);
            const isFSPanel = this.isFS;
            const otherState = isFSPanel ? boTableState : fsTableState;
            if (otherState) {
                const tbody = tr.parentNode;
                const rowIndex = Array.from(tbody.children).indexOf(tr);
                const otherTbody = document.querySelector(`#${otherState.outputDivId} table tbody`);
                if (otherTbody && otherTbody.children[rowIndex]) {
                    const otherRow = otherTbody.children[rowIndex];
                    Array.from(otherRow.children).forEach(c => c.classList.add('selected-cell'));
                    otherRow.classList.add('active-row');
                    otherState.selectedRows.add(otherRow);
                }
            }
        } else {
            if (cell) {
                if (isMulti && cell.classList.contains('selected-cell')) {
                    cell.classList.remove('selected-cell');
                } else {
                    cell.classList.add('selected-cell');
                }
            } else {
                tr.cells[0]?.classList.add('selected-cell');
            }
            const hasSelectedCells = tr.querySelector('.selected-cell') !== null;
            if (hasSelectedCells) {
                tr.classList.add('active-row');
                this.selectedRows.add(tr);
            } else {
                tr.classList.remove('active-row');
                this.selectedRows.delete(tr);
            }
        }
        updateFloatingStats();
    }

    clearSelectionInternal() {
        const tableBody = document.querySelector(`#${this.outputDivId} table tbody`);
        if (!tableBody) return;
        const rows = tableBody.querySelectorAll('tr.active-row');
        rows.forEach(r => r.classList.remove('active-row'));
        const cells = tableBody.querySelectorAll('td.selected-cell');
        cells.forEach(c => c.classList.remove('selected-cell'));
        this.selectedRows.clear();
    }
}

// ===================== Highlights =====================
function updatePaymentIDHighlights() {
    const fsRows = document.querySelectorAll('#outputFS table tbody tr:not(.totals-row)');
    const boRows = document.querySelectorAll('#outputBO table tbody tr:not(.totals-row)');
    const maxLength = Math.max(fsRows.length, boRows.length);
    const redBg = 'var(--highlight-red-bg)';
    const redText = 'var(--highlight-red-text)';
    
    // CHANGED: Added highlightBg: true to Net Sale vs Paid so it applies the background color instead of text color.
    const map = [ 
        { f: 4, b: 4, isFee: false, highlightBg: true }, // Net Sale vs Paid (Background color)
        { f: 5, b: 3, isFee: true, highlightBg: true },  // Fees vs Fees (Background color)
        { f: 6, b: 2, isFee: false, highlightBg: false } // Gross amount vs Amount (Text color)
    ];

    for (let index = 0; index < maxLength; index++) {
        const fsRow = fsRows[index]; const boRow = boRows[index];
        const fsCellID = fsRow?.cells[0]; const boCellID = boRow?.cells[0];
        const fsID = fsCellID?.textContent.trim().toLowerCase() || ""; 
        const boID = boCellID?.textContent.trim().toLowerCase() || "";

        if (fsID !== "" && boID !== "" && fsID === boID) {
            if (fsCellID) fsCellID.style.backgroundColor = '';
            if (boCellID) boCellID.style.backgroundColor = '';
        } else {
            if (fsCellID) fsCellID.style.backgroundColor = redBg; 
            if (boCellID) boCellID.style.backgroundColor = redBg; 
        }

        map.forEach(pair => {
            const fsCell = fsRow?.cells[pair.f]; const boCell = boRow?.cells[pair.b];
            if (!fsCell || !boCell) return;
            const fsText = fsCell.textContent.trim(); const boText = boCell.textContent.trim();
            
            fsCell.style.color = ''; fsCell.style.fontWeight = ''; fsCell.style.backgroundColor = '';
            boCell.style.color = ''; boCell.style.fontWeight = ''; boCell.style.backgroundColor = '';

            if (fsText === '' && boText === '') {
                return;
            }
            
            let fsVal = parseMoney(fsText); 
            let boVal = parseMoney(boText);

            if (pair.isFee) {
                boVal = Math.abs(boVal);
            }
            
            if (Math.abs(fsVal - boVal) > 0.009) {
                // CHANGED: Depending on the mapping, color the background or the text.
                if (pair.highlightBg) {
                    if (fsCell) fsCell.style.backgroundColor = redBg;
                    if (boCell) boCell.style.backgroundColor = redBg;
                } else {
                    if (fsVal < boVal && fsCell) { fsCell.style.color = redText; fsCell.style.fontWeight = 'bold'; } 
                    else if (boVal < fsVal && boCell) { boCell.style.color = redText; boCell.style.fontWeight = 'bold'; }
                }
            }
        });
    }
}

fsTableState = new CSVPanel('csvFileFS', 'checkboxesFS', 'outputFS', true);
boTableState = new CSVPanel('csvFileBO', null, 'outputBO', false);
