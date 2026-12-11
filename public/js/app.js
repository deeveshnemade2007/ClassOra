(function () {
    'use strict';

    const E = window.ClassOraEngine;
    const {
        DAYS,
        NS,
        TYPES,
        BUILDINGS,
        EQ,
        LIBRARY_CAPACITY,
        esc,
        slotLabel,
        slotRangeLabel,
        slotKey
    } = E;

    const STORAGE_KEY = 'classora_submission_v2';
    const PW_KEY = 'classora_pw';
    const LEGACY_PW_KEY = 'classiq_pw';

    const PAGES = [
        ['overview', 'Overview'],
        ['allocate', 'Allocation'],
        ['timetable', 'Timetable'],
        ['rooms', 'Rooms'],
        ['occupancy', 'Occupancy'],
        ['library', 'Library'],
        ['conflicts', 'Conflicts'],
        ['analytics', 'Analytics'],
        ['admin', 'Admin']
    ];

    const adm = {
        ok: false,
        shift: null
    };

    const ui = {
        editRoomId: null,
        roomFilter: { q: '', building: '', type: '', sort: 'name' },
        clsFilter: { q: '', day: '' },
        ttFilter: { mode: 'all', value: '' },
        occFilter: { building: '', status: '' },
        allocPrefill: null,
        lastQuery: null,
        lastAlternatives: []
    };

    const sim = {
        on: false,
        speed: 1,
        t: null,
        fill: {},
        day: Math.max(0, Math.min(5, (new Date().getDay() + 6) % 7)),
        slot: Math.max(0, Math.min(NS - 1, new Date().getHours() - 9)),
        mode: 'Schedule-based estimate'
    };

    let currentRoute = '';
    let S = loadState();

    function $(selector) {
        return document.querySelector(selector);
    }

    function uid() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID().slice(0, 8);
        }
        return Math.random().toString(36).slice(2, 10);
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return E.normalizeState(JSON.parse(raw));
        } catch (err) {
            // Fall back to clean state if stored JSON is corrupted
        }
        return E.createEmptyState();
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
        } catch (err) {
            toast('Could not save data in this browser. Storage may be full or disabled.', true);
        }
        updateNavBadges();
    }

    function getStoredPasscode() {
        try {
            const current = localStorage.getItem(PW_KEY);
            if (current) return current;
            const legacy = localStorage.getItem(LEGACY_PW_KEY);
            if (legacy) {
                localStorage.setItem(PW_KEY, legacy);
                return legacy;
            }
            return null;
        } catch (err) {
            return null;
        }
    }

    function setStoredPasscode(hashValue) {
        localStorage.setItem(PW_KEY, hashValue);
        try {
            localStorage.removeItem(LEGACY_PW_KEY);
        } catch (err) {
            // Ignore cleanup failure
        }
    }

    async function hashPasscode(secret) {
        try {
            const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('classora:' + secret));
            return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join('');
        } catch (err) {
            return btoa('classora:' + secret);
        }
    }

    const NAV_ICONS = {
        overview: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
        allocate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
        timetable: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
        rooms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>',
        occupancy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        library: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
        conflicts: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4M12 17h.01"/></svg>',
        analytics: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/></svg>',
        admin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5Z"/></svg>'
    };

    function closeMobileNav() {
        const sidebar = $('#sidebar');
        const backdrop = $('#backdrop');
        const burger = $('#burger');
        if (sidebar) sidebar.classList.remove('open');
        if (backdrop) backdrop.hidden = true;
        if (burger) burger.setAttribute('aria-expanded', 'false');
    }

    function openMobileNav() {
        const sidebar = $('#sidebar');
        const backdrop = $('#backdrop');
        const burger = $('#burger');
        if (sidebar) sidebar.classList.add('open');
        if (backdrop) backdrop.hidden = false;
        if (burger) burger.setAttribute('aria-expanded', 'true');
    }

    function toast(message, isError) {
        const container = $('#toasts');
        if (!container) return;
        while (container.children.length >= 3) {
            container.firstElementChild.remove();
        }
        const el = document.createElement('div');
        el.className = 'toast' + (isError ? ' e' : '');
        el.setAttribute('role', 'status');

        const text = document.createElement('span');
        text.textContent = message;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'toast-close';
        closeBtn.setAttribute('aria-label', 'Dismiss notification');
        closeBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        closeBtn.onclick = () => el.remove();

        el.append(text, closeBtn);
        container.append(el);
        setTimeout(() => {
            if (el.isConnected) el.remove();
        }, 3200);
    }

    function emptyBox(message) {
        return `<div class="glass empty">${esc(message)}</div>`;
    }

    function dayOptions(selected) {
        return DAYS.map((day, i) => `<option value="${i}" ${i === Number(selected) ? 'selected' : ''}>${esc(day)}</option>`).join('');
    }

    function slotOptions(selected) {
        return Array.from({ length: NS }, (_, i) =>
            `<option value="${i}" ${i === Number(selected) ? 'selected' : ''}>${esc(slotRangeLabel(i))}</option>`
        ).join('');
    }

    function roomOptions(selectedId) {
        return S.rooms
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(r =>
                `<option value="${esc(r.id)}" ${r.id === selectedId ? 'selected' : ''}>${esc(r.name)} · ${esc(r.building)} · ${r.cap} seats · ${esc(r.type)}</option>`
            )
            .join('');
    }

    function updateNavBadges() {
        const conflictCount = E.findConflicts(S).length;
        const pendingCount = S.req.length;
        const lib = E.getLibraryStatus(S);

        document.querySelectorAll('.side-links a').forEach(link => {
            const href = link.getAttribute('href');
            const oldBadge = link.querySelector('.nav-badge');
            if (oldBadge) oldBadge.remove();

            if (href === '#conflicts' && conflictCount > 0) {
                const badge = document.createElement('span');
                badge.className = 'nav-badge warn';
                badge.textContent = String(conflictCount);
                link.appendChild(badge);
            } else if (href === '#admin' && pendingCount > 0) {
                const badge = document.createElement('span');
                badge.className = 'nav-badge';
                badge.textContent = String(pendingCount);
                link.appendChild(badge);
            } else if (href === '#library') {
                const badge = document.createElement('span');
                badge.className = 'nav-badge';
                badge.textContent = `${lib.occupied}/${lib.capacity}`;
                link.appendChild(badge);
            }
        });

        const topMeta = $('#topbar-meta');
        if (topMeta) {
            topMeta.innerHTML = `
                <a class="topbar-pill hide-sm" href="#library"><span class="dot"></span>Library ${lib.occupied}/${lib.capacity} (${lib.vacant} vacant)</a>
                ${conflictCount > 0 ? `<a class="topbar-pill warn" href="#conflicts"><span class="dot"></span>${conflictCount} Conflict${conflictCount > 1 ? 's' : ''}</a>` : ''}
                <a class="btn s" href="#allocate">+ Allocate</a>`;
        }

        const sideFoot = $('#sidebar-foot');
        if (sideFoot) {
            const activeCls = S.cls.filter(b => E.isLiveClass(S, b)).length;
            sideFoot.innerHTML = `
                <strong>Campus summary</strong>
                <div class="tnum">${S.rooms.length} rooms · ${activeCls} active classes</div>
                <div class="tnum">Library: ${lib.occupied}/${lib.capacity} occupied</div>`;
        }
    }

    function exportBackup() {
        const backup = E.createBackupPayload(S);
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `classora_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast('JSON backup downloaded successfully.');
    }

    async function importBackup(file) {
        if (!file) return;
        try {
            if (file.size > 5 * 1024 * 1024) {
                throw new Error('File is larger than 5 MB.');
            }
            const parsed = JSON.parse(await file.text());
            const nextState = E.validateBackupPayload(parsed);
            if (!confirm('Import this ClassOra backup? Current campus data in this browser will be replaced.')) {
                return;
            }
            S = nextState;
            ui.editRoomId = null;
            adm.shift = null;
            sim.fill = {};
            setSim(false);
            save();
            toast('Backup restored. Your campus data has been updated.');
            render();
        } catch (err) {
            toast('Import failed: ' + (err.message || 'Invalid JSON file.'), true);
        }
    }

    function exportTimetableCsv(filteredClasses) {
        if (!filteredClasses.length) {
            toast('No classes to export for the current filter.', true);
            return;
        }
        const csv = E.generateTimetableCsv(S, filteredClasses);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `classora_timetable_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast('Timetable exported to CSV.');
    }

    function tickSimulation() {
        S.cls.forEach(b => {
            const current = sim.fill[b.id] || 0.8;
            const delta = (Math.random() - 0.5) * 0.2;
            sim.fill[b.id] = Math.max(0.55, Math.min(1, current + delta));
        });
        if (currentRoute === 'occupancy') drawOccupancyGrid();
    }

    function setSim(on) {
        clearInterval(sim.t);
        sim.on = on;
        sim.mode = on ? 'Simulated' : 'Schedule-based estimate';
        if (on) {
            sim.t = setInterval(tickSimulation, 5000 / sim.speed);
        }
    }

    function renderOverview() {
        const rooms = S.rooms;
        const cf = E.findConflicts(S);
        const activeClasses = S.cls.filter(b => E.isLiveClass(S, b));
        const lib = E.getLibraryStatus(S);

        const kpis = [
            ['Rooms', rooms.length],
            ['Total seats', rooms.reduce((sum, r) => sum + r.cap, 0)],
            ['Scheduled classes', `${activeClasses.length}${S.cancelled.length ? ` (+${S.cancelled.length} cancelled)` : ''}`],
            ['Timetable utilization', `${E.computeUtilization(S, rooms)}%`],
            ['Library seats', `${lib.occupied} / ${lib.capacity}`]
        ];

        const hero = `
            <section class="glass hero">
                <h1>Every space.<br>Every schedule.<br>Optimized.</h1>
                <p>Allocate best-fit classrooms across A-Wing, B-Wing, and C-Wing, inspect weekly timetables, monitor 300-seat library occupancy, and resolve scheduling conflicts in one workspace.</p>
                <div class="row mt-md">
                    <a class="btn" href="#allocate">Allocate a class</a>
                    <a class="btn g" href="#rooms">Manage rooms</a>
                    <a class="btn g" href="#library">Library (${lib.vacant} vacant)</a>
                    ${!rooms.length && !S.cls.length ? `<button class="btn g" type="button" data-act="load-sample">Load sample campus data</button>` : ''}
                </div>
            </section>`;

        if (!rooms.length) {
            return hero +
                `<div class="grid"><div class="glass card kpi card-link"><b>${lib.occupied} / ${lib.capacity}</b><span>Library occupied (${lib.vacant} vacant)</span></div></div>` +
                emptyBox('No classrooms added yet. Add rooms in A-Wing, B-Wing, or C-Wing, or load the optional sample campus dataset above.');
        }

        const wingRows = getBuildingChoices().map(wing => {
            const wingRooms = rooms.filter(r => r.building === wing);
            const wingSeats = wingRooms.reduce((sum, r) => sum + r.cap, 0);
            const wingUtil = E.computeUtilization(S, wingRooms);
            return `
                <div class="mt-sm">
                    <div class="row-between">
                        <span><b>${esc(wing)}</b> · ${wingRooms.length} room${wingRooms.length === 1 ? '' : 's'} (${wingSeats} seats)</span>
                        <span class="mu tnum">${wingUtil}%</span>
                    </div>
                    <div class="bar mt-sm"><i style="width:${wingUtil}%"></i></div>
                </div>`;
        }).join('');

        const attentionHtml = [];
        if (cf.length) {
            attentionHtml.push(`
                <div class="card sev mb-sm">
                    <b>${cf.length} active scheduling conflict${cf.length > 1 ? 's' : ''}</b>
                    <p class="mu mt-sm">${esc(cf[0].t)}: ${esc(cf[0].d)}</p>
                    <a class="btn s mt-sm" href="#conflicts">Review conflicts</a>
                </div>`);
        }
        if (S.req.length) {
            attentionHtml.push(`
                <div class="card mb-sm" style="background:var(--surface-subtle)">
                    <b>${S.req.length} pending approval request${S.req.length > 1 ? 's' : ''}</b>
                    <p class="mu mt-sm">Allocation requests are awaiting administrator review.</p>
                    <a class="btn g s mt-sm" href="#admin">Open Admin queue</a>
                </div>`);
        }
        if (!attentionHtml.length) {
            attentionHtml.push(`
                <div class="card" style="background:var(--ok-bg);border-color:var(--ok-bd)">
                    <b style="color:var(--ok)">Schedule is conflict-free</b>
                    <p class="mu mt-sm">No double-bookings, capacity mismatches, or pending requests right now.</p>
                </div>`);
        }

        return hero +
            `<div class="grid">${kpis.map(k => `<div class="glass card kpi"><b>${esc(k[1])}</b><span>${esc(k[0])}</span></div>`).join('')}</div>` +
            `<div class="split-grid">
                <section class="glass card">
                    <div class="row-between mb-sm">
                        <h3>Campus wings &amp; library capacity</h3>
                        <a class="mu" href="#analytics">Full analytics</a>
                    </div>
                    ${wingRows}
                    <div class="mt-md" style="padding-top:12px;border-top:1px solid var(--border)">
                        <div class="row-between">
                            <span><b>Central Library</b> · ${lib.vacant} vacant of ${lib.capacity}</span>
                            <span class="mu tnum">${lib.pct}%</span>
                        </div>
                        <div class="bar ${lib.occupied >= lib.capacity ? 'over' : ''} mt-sm"><i style="width:${lib.pct}%"></i></div>
                    </div>
                </section>
                <section class="glass card">
                    <div class="row-between mb-sm">
                        <h3>Needs attention</h3>
                        <a class="mu" href="#timetable">View timetable</a>
                    </div>
                    ${attentionHtml.join('')}
                </section>
            </div>`;
    }

    function getBuildingChoices() {
        return [...new Set([...BUILDINGS, ...S.rooms.map(r => r.building).filter(Boolean)])];
    }

    function renderRooms() {
        const editing = ui.editRoomId ? E.findRoom(S, ui.editRoomId) : null;
        if (ui.editRoomId && !editing) ui.editRoomId = null;

        const buildings = getBuildingChoices();
        const f = ui.roomFilter;

        const filtered = S.rooms
            .filter(r => {
                if (f.building && r.building !== f.building) return false;
                if (f.type && r.type !== f.type) return false;
                if (f.q) {
                    const q = f.q.toLowerCase();
                    const hay = `${r.name} ${r.building} ${r.type} ${(r.eq || []).join(' ')}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            })
            .sort((a, b) => {
                if (f.sort === 'cap-asc') return a.cap - b.cap || a.name.localeCompare(b.name);
                if (f.sort === 'cap-desc') return b.cap - a.cap || a.name.localeCompare(b.name);
                return a.name.localeCompare(b.name);
            });

        const formHtml = `
            <div class="section-head">
                <h2>${editing ? `Edit room: ${esc(editing.name)}` : 'Classroom management'}</h2>
                ${editing ? `<button class="btn g s" type="button" data-act="cancel-edit-room">Cancel edit</button>` : ''}
            </div>
            <form id="rf" class="glass card row mb-md">
                <label>Room name<input name="name" required maxlength="24" placeholder="e.g. A-204" value="${editing ? esc(editing.name) : ''}"></label>
                <label>Building<select name="building">${buildings.map(b => `<option value="${esc(b)}" ${editing && editing.building === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
                <label>Capacity<input name="cap" type="number" min="1" max="2000" required value="${editing ? editing.cap : ''}"></label>
                <label>Type<select name="type">${TYPES.map(t => `<option ${editing && editing.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
                <div class="eq-group">
                    <span class="eq-title">Equipment:</span>
                    ${EQ.map(eq => `<label class="chk"><input type="checkbox" name="eq" value="${esc(eq)}" ${editing && (editing.eq || []).includes(eq) ? 'checked' : ''}>${esc(eq)}</label>`).join('')}
                </div>
                <button class="btn">${editing ? 'Save room changes' : 'Add room'}</button>
            </form>`;

        if (!S.rooms.length) {
            return formHtml + emptyBox('No rooms added yet.');
        }

        const wingPills = `
            <div class="filter-pills" role="group" aria-label="Quick filter by building wing">
                <button class="pill-btn ${f.building === '' ? 'active' : ''}" type="button" data-act="wing-filter" data-wing="">All Wings (${S.rooms.length})</button>
                ${buildings.map(b => {
                    const count = S.rooms.filter(r => r.building === b).length;
                    return `<button class="pill-btn ${f.building === b ? 'active' : ''}" type="button" data-act="wing-filter" data-wing="${esc(b)}">${esc(b)} (${count})</button>`;
                }).join('')}
            </div>`;

        const filterBar = `
            <div class="glass card row mb-sm">
                <label>Search<input id="rf-q" placeholder="Room, building, equipment..." value="${esc(f.q)}"></label>
                <label>Building<select id="rf-b"><option value="">All buildings</option>${buildings.map(b => `<option value="${esc(b)}" ${f.building === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
                <label>Type<select id="rf-t"><option value="">All types</option>${TYPES.map(t => `<option value="${esc(t)}" ${f.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
                <label>Sort<select id="rf-s">
                    <option value="name" ${f.sort === 'name' ? 'selected' : ''}>Name (A–Z)</option>
                    <option value="cap-asc" ${f.sort === 'cap-asc' ? 'selected' : ''}>Capacity (low–high)</option>
                    <option value="cap-desc" ${f.sort === 'cap-desc' ? 'selected' : ''}>Capacity (high–low)</option>
                </select></label>
            </div>`;

        const table = filtered.length ? `
            <div class="glass card tw">
                <table>
                    <thead>
                        <tr><th>Room</th><th>Building</th><th>Seats</th><th>Type</th><th>Equipment</th><th>Bookings</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                        ${filtered.map(r => {
                            const count = S.cls.filter(b => b.roomId === r.id && E.isLiveClass(S, b)).length;
                            const eqChips = (r.eq || []).length
                                ? (r.eq || []).map(e => `<span class="chip">${esc(e)}</span>`).join('')
                                : '<span class="mu">—</span>';
                            return `<tr>
                                <td><b>${esc(r.name)}</b></td>
                                <td>${esc(r.building)}</td>
                                <td>${r.cap}</td>
                                <td>${esc(r.type)}</td>
                                <td>${eqChips}</td>
                                <td>${count} / ${DAYS.length * NS}</td>
                                <td>
                                    <div class="row">
                                        <button class="btn g s" type="button" data-act="editroom" data-id="${esc(r.id)}">Edit</button>
                                        <button class="btn danger s" type="button" data-act="delroom" data-id="${esc(r.id)}">Delete</button>
                                    </div>
                                </td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>` : emptyBox('No rooms match your current search or filters.');

        return formHtml + wingPills + filterBar + table;
    }

    function renderAllocate() {
        if (!S.rooms.length) {
            return `<h2>Smart classroom allocation</h2>` + emptyBox('Add rooms first so the allocation engine has spaces to evaluate.');
        }

        const pf = ui.allocPrefill || {};
        const preDay = pf.day !== undefined ? pf.day : 0;
        const preSlot = pf.slot !== undefined ? pf.slot : 0;
        const preRoom = pf.roomId || '';

        const f = ui.clsFilter;
        const filteredClasses = S.cls.filter(b => {
            if (f.day !== '' && b.day !== Number(f.day)) return false;
            if (f.q) {
                const q = f.q.toLowerCase();
                const r = E.findRoom(S, b.roomId);
                const hay = `${b.subject} ${b.division} ${b.faculty} ${r ? r.name : ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return `
            <h2>Smart classroom allocation</h2>
            <p class="mu">Best-fit scoring checks room availability, faculty &amp; division clashes, capacity fit, room type, and required equipment.</p>
            <form id="af" class="glass card row mt-sm mb-md">
                <label>Subject<input name="subject" required maxlength="48" placeholder="e.g. Data Structures" value="${esc(pf.subject || '')}"></label>
                <label>Division<input name="division" required maxlength="16" placeholder="e.g. CS-A" value="${esc(pf.division || '')}"></label>
                <label>Faculty ID<input name="faculty" required maxlength="24" placeholder="e.g. FAC-101" value="${esc(pf.faculty || '')}"></label>
                <label>Students<input name="students" type="number" min="1" max="2000" required value="${pf.students || ''}"></label>
                <label>Day<select name="day">${dayOptions(preDay)}</select></label>
                <label>Slot<select name="slot">${slotOptions(preSlot)}</select></label>
                <label>Type<select name="type">${TYPES.map(t => `<option ${pf.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
                <label>Manual room (optional)<select name="manual"><option value="">Let the engine choose</option>${roomOptions(preRoom)}</select></label>
                <div class="eq-group">
                    <span class="eq-title">Required equipment:</span>
                    ${EQ.map(eq => `<label class="chk"><input type="checkbox" name="eq" value="${esc(eq)}">${esc(eq)}</label>`).join('')}
                </div>
                <button class="btn">Recommend room</button>
            </form>
            <div id="res"></div>
            <div class="section-head mt-lg">
                <h3>Scheduled classes (${S.cls.length})</h3>
            </div>
            ${S.cls.length ? `
                <div class="glass card row mb-sm">
                    <label>Filter schedule<input id="cf-q" placeholder="Subject, division, faculty, or room..." value="${esc(f.q)}"></label>
                    <label>Day<select id="cf-d"><option value="">All days</option>${dayOptions(f.day === '' ? -1 : f.day)}</select></label>
                </div>
                ${filteredClasses.length ? `
                    <div class="glass card tw">
                        <table>
                            <thead>
                                <tr><th>Subject</th><th>Div</th><th>Faculty</th><th>When</th><th>Room</th><th>Fill</th><th>Status</th><th></th></tr>
                            </thead>
                            <tbody>
                                ${filteredClasses.map(b => {
                                    const r = E.findRoom(S, b.roomId);
                                    const live = E.isLiveClass(S, b);
                                    const pct = r ? Math.round((100 * b.students) / r.cap) : 0;
                                    return `<tr>
                                        <td><b>${esc(b.subject)}</b><div class="mu">${esc(b.type)}${(b.eq || []).length ? ' · ' + esc(b.eq.join(', ')) : ''}</div></td>
                                        <td>${esc(b.division)}</td>
                                        <td>${esc(b.faculty)}</td>
                                        <td>${esc(DAYS[b.day])} ${esc(slotRangeLabel(b.slot))}</td>
                                        <td>${r ? esc(r.name) : '<span class="Full">Missing</span>'}</td>
                                        <td>${b.students}${r ? ` / ${r.cap} (${pct}%)` : ''}</td>
                                        <td><span class="pill ${live ? 'Available' : 'Occupied'}">${live ? 'Active' : 'Cancelled'}</span></td>
                                        <td><button class="btn danger s" type="button" data-act="delcls" data-id="${esc(b.id)}">Remove</button></td>
                                    </tr>`;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>` : emptyBox('No scheduled classes match that filter.')}` : emptyBox('No classes scheduled yet.')}`;
    }

    function renderTimetable() {
        const divisions = [...new Set(S.cls.map(b => b.division).filter(Boolean))].sort();
        const facultyList = [...new Set(S.cls.map(b => b.faculty).filter(Boolean))].sort();
        const tf = ui.ttFilter;

        let valueOptions = '';
        if (tf.mode === 'room') {
            valueOptions = S.rooms.slice().sort((a, b) => a.name.localeCompare(b.name))
                .map(r => `<option value="${esc(r.id)}" ${tf.value === r.id ? 'selected' : ''}>${esc(r.name)} (${esc(r.building)})</option>`).join('');
        } else if (tf.mode === 'division') {
            valueOptions = divisions.map(d => `<option value="${esc(d)}" ${tf.value === d ? 'selected' : ''}>${esc(d)}</option>`).join('');
        } else if (tf.mode === 'faculty') {
            valueOptions = facultyList.map(fac => `<option value="${esc(fac)}" ${tf.value === fac ? 'selected' : ''}>${esc(fac)}</option>`).join('');
        }

        const filtered = S.cls.filter(b => {
            if (tf.mode === 'room' && tf.value) return b.roomId === tf.value;
            if (tf.mode === 'division' && tf.value) return b.division === tf.value;
            if (tf.mode === 'faculty' && tf.value) return b.faculty === tf.value;
            return true;
        });

        return `
            <div class="section-head">
                <h2>Weekly timetable</h2>
                <button class="btn g s" type="button" data-act="export-csv">Export CSV</button>
            </div>
            <div class="glass card row mb-md">
                <label>View by
                    <select id="tt-mode">
                        <option value="all" ${tf.mode === 'all' ? 'selected' : ''}>All campus</option>
                        <option value="room" ${tf.mode === 'room' ? 'selected' : ''}>Room</option>
                        <option value="division" ${tf.mode === 'division' ? 'selected' : ''}>Division</option>
                        <option value="faculty" ${tf.mode === 'faculty' ? 'selected' : ''}>Faculty</option>
                    </select>
                </label>
                ${tf.mode !== 'all' ? `
                    <label>Select ${esc(tf.mode)}
                        <select id="tt-val">${valueOptions || '<option value="">None available</option>'}</select>
                    </label>` : ''}
            </div>
            <div class="glass tt-wrap">
                <table class="tt-table">
                    <thead>
                        <tr>
                            <th>Time</th>
                            ${DAYS.map(d => `<th>${esc(d)}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${Array.from({ length: NS }, (_, s) => `
                            <tr>
                                <td class="tt-time">${esc(slotRangeLabel(s))}</td>
                                ${DAYS.map((_, d) => {
                                    const items = filtered.filter(b => b.day === d && b.slot === s);
                                    const preRoom = tf.mode === 'room' ? tf.value : '';
                                    const content = items.length
                                        ? items.map(b => {
                                            const r = E.findRoom(S, b.roomId);
                                            const live = E.isLiveClass(S, b);
                                            return `<div class="tt-item ${live ? '' : 'cancelled'}">
                                                <b>${esc(b.subject)}</b><br>
                                                <span>${esc(b.division)} · ${r ? esc(r.name) : 'No room'}</span><br>
                                                <span class="mu">${esc(b.faculty)} · ${b.students}</span>
                                            </div>`;
                                        }).join('')
                                        : `<button class="tt-add" type="button" data-act="quick-alloc" data-day="${d}" data-slot="${s}" data-room="${esc(preRoom)}">+ Allocate</button>`;
                                    return `<td><div class="tt-cell ${items.length ? 'has-items' : ''}">${content}</div></td>`;
                                }).join('')}
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
    }

    function renderOccupancy() {
        if (!S.rooms.length) {
            return `<h2>Live occupancy</h2>` + emptyBox('No rooms to monitor yet.');
        }

        const buildings = getBuildingChoices();
        const of = ui.occFilter;

        return `
            <h2>Live occupancy</h2>
            <div class="glass sim ${sim.on ? 'live' : ''}">
                <b>${sim.on ? 'SIMULATION MODE' : 'SCHEDULE-BASED ESTIMATE'}</b> –
                ${sim.on
                    ? 'Simulated student entry/exit fluctuations for demonstration, not real campus sensor readings.'
                    : 'Occupancy assumes each active scheduled class is fully attended. No physical sensors are connected.'}
            </div>
            <div class="glass card row mb-sm">
                <label>Day<select id="sd">${dayOptions(sim.day)}</select></label>
                <label>Slot<select id="ss">${slotOptions(sim.slot)}</select></label>
                <label>Building<select id="ob"><option value="">All buildings</option>${buildings.map(b => `<option value="${esc(b)}" ${of.building === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
                <label>Status<select id="ost">
                    <option value="">All statuses</option>
                    <option value="Available" ${of.status === 'Available' ? 'selected' : ''}>Available</option>
                    <option value="Partial" ${of.status === 'Partial' ? 'selected' : ''}>Partially occupied</option>
                    <option value="Occupied" ${of.status === 'Occupied' ? 'selected' : ''}>Occupied</option>
                    <option value="Full" ${of.status === 'Full' ? 'selected' : ''}>Full / Overcrowded</option>
                </select></label>
                <button class="btn s" type="button" data-act="simtog">${sim.on ? 'Pause' : 'Start'} simulation</button>
                <button class="btn g s" type="button" data-act="speed">Speed ${sim.speed}x</button>
                <button class="btn g s" type="button" data-act="reset">Reset simulation</button>
            </div>
            <div id="occ-summary" class="mu mb-sm"></div>
            <div class="grid" id="og"></div>`;
    }

    function drawOccupancyGrid() {
        const g = $('#og');
        if (!g) return;

        const counts = { Available: 0, Partial: 0, Occupied: 0, Full: 0 };
        const cards = [];

        S.rooms.forEach(r => {
            if (ui.occFilter.building && r.building !== ui.occFilter.building) return;
            const o = E.computeRoomOccupancy(S, r, sim.day, sim.slot, sim);
            counts[o.st] += 1;
            if (ui.occFilter.status && o.st !== ui.occFilter.status) return;

            const pct = Math.min(100, Math.round(o.p * 100));
            const rawPct = Math.round(o.p * 100);
            const subtitle = o.b
                ? (o.cancelled ? `${esc(o.b.subject)} (Cancelled)` : `${esc(o.b.subject)} · ${esc(o.b.division)}`)
                : 'Free';

            const cancelBtn = o.b
                ? `<button class="btn g s" type="button" data-act="toggle-cancel" data-id="${esc(o.b.id)}">${o.cancelled ? 'Restore lecture' : 'Cancel lecture'}</button>`
                : '';
            const overBtn = `<button class="btn g s" type="button" data-act="toggle-over" data-id="${esc(r.id)}">${o.overcrowded ? 'Normal fill' : 'Overcrowd'}</button>`;

            cards.push(`
                <div class="glass card">
                    <div class="row-between">
                        <b>${esc(r.name)}</b>
                        <span class="pill ${esc(o.st)}">${o.st === 'Partial' ? 'Partially occupied' : esc(o.st)}</span>
                    </div>
                    <div class="mu">${esc(r.building)} · ${subtitle}</div>
                    <div class="bar ${o.overcrowded ? 'over' : ''} mt-sm mb-sm"><i style="width:${pct}%"></i></div>
                    <div class="row-between">
                        <span class="mu">${o.n}/${r.cap} · ${rawPct}% · ${esc(sim.mode)}</span>
                    </div>
                    <div class="row mt-sm">${cancelBtn}${overBtn}</div>
                </div>`);
        });

        const summary = $('#occ-summary');
        if (summary) {
            summary.textContent = `${DAYS[sim.day]} ${slotRangeLabel(sim.slot)} — Available: ${counts.Available} · Partial: ${counts.Partial} · Occupied: ${counts.Occupied} · Full: ${counts.Full}`;
        }

        g.innerHTML = cards.length ? cards.join('') : emptyBox('No rooms match the selected occupancy filters.');
    }

    function renderConflicts() {
        const list = E.findConflicts(S);
        if (!list.length) {
            return `<h2>Conflict detection</h2>` +
                emptyBox(S.cls.length
                    ? 'No hard-constraint conflicts found in the active schedule.'
                    : 'Nothing to check yet. Schedule classes to validate them.');
        }

        return `
            <div class="section-head">
                <h2>Conflict detection (${list.length})</h2>
                <a class="btn g s" href="#admin">Resolve via Admin Shift</a>
            </div>
            ${list.map(x => `
                <div class="glass card sev ${esc(x.s)} mt-sm">
                    <div class="row-between">
                        <div>
                            <span class="pill ${x.s === 'Critical' ? 'Full' : 'Occupied'}">${esc(x.s)}</span>
                            <b style="margin-left:8px">${esc(x.t)}</b>
                        </div>
                        <div class="row">
                            <button class="btn g s" type="button" data-act="goto-shift" data-id="${esc(x.id)}">Shift class</button>
                            <button class="btn danger s" type="button" data-act="delcls" data-id="${esc(x.id)}">Remove class</button>
                        </div>
                    </div>
                    <p class="mu mt-sm">${esc(x.d)}</p>
                </div>`).join('')}`;
    }

    function renderAnalytics() {
        if (!S.rooms.length) {
            return `<h2>Resource analytics</h2>` + emptyBox('No data to analyze yet.');
        }

        const buildings = [...new Set(S.rooms.map(r => r.building || 'Unassigned'))].sort();
        const low = E.findUnderutilizedBookings(S, 0.4);
        const heatmap = E.computeSlotHeatmap(S);

        const buildingCards = buildings.map(name => {
            const group = S.rooms.filter(r => (r.building || 'Unassigned') === name);
            const u = E.computeUtilization(S, group);
            return `
                <div class="glass card">
                    <h3>${esc(name)}</h3>
                    <div class="mu">${group.length} room${group.length > 1 ? 's' : ''} · ${u}% weekly slot utilization</div>
                    <div class="bar mt-sm"><i style="width:${u}%"></i></div>
                </div>`;
        }).join('');

        const heatmapHtml = `
            <h3 class="mt-lg mb-sm">Campus weekly occupancy heatmap (timetable-based)</h3>
            <div class="glass tt-wrap">
                <table class="tt-table">
                    <thead>
                        <tr><th>Time</th>${DAYS.map(d => `<th>${esc(d)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                        ${heatmap.map((row, s) => `
                            <tr>
                                <td class="tt-time">${esc(slotRangeLabel(s))}</td>
                                ${row.map(cell => {
                                    const level = cell.pct === 0 ? 0 : cell.pct < 25 ? 1 : cell.pct < 50 ? 2 : cell.pct < 75 ? 3 : 4;
                                    return `<td><div class="hm-cell hm-${level}" title="${cell.booked} of ${cell.total} rooms booked">${cell.pct}%<div class="mu" style="color:inherit;font-weight:400;font-size:.68rem">${cell.booked}/${cell.total}</div></div></td>`;
                                }).join('')}
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;

        const lowHtml = low.length ? low.map(item => {
            const { booking: b, room: r, fillPct, suggestedRoom: alt } = item;
            return `
                <div class="glass card mb-sm">
                    <div class="row-between">
                        <div>
                            <b>${esc(r.name)}</b> · ${r.cap} seats · ${b.students} students (${fillPct}% full)
                            <div class="mu">${esc(b.subject)} (${esc(b.division)}) · ${esc(DAYS[b.day])} ${esc(slotRangeLabel(b.slot))}</div>
                        </div>
                        ${alt ? `<button class="btn s" type="button" data-act="apply-underutil" data-cid="${esc(b.id)}" data-rid="${esc(alt.id)}">Move to ${esc(alt.name)} (${alt.cap} seats)</button>` : ''}
                    </div>
                    <p class="mu mt-sm">${alt
                        ? `Suggested better-fit room: ${esc(alt.name)} (${alt.cap} seats, ${Math.round((100 * b.students) / alt.cap)}% full).`
                        : 'No smaller free matching room is available in this slot.'}</p>
                </div>`;
        }).join('') : emptyBox('No underutilized bookings detected (threshold: under 40% seat capacity).');

        return `
            <h2>Resource analytics</h2>
            <p class="mu">Utilization = active booked room-hours ÷ available room-hours (${DAYS.length} days × ${NS} slots). Source: timetable, not physical sensors.</p>
            <div class="grid mt-md">${buildingCards}</div>
            ${heatmapHtml}
            <h3 class="mt-lg mb-sm">Underutilized bookings (under 40% of seats)</h3>
            ${lowHtml}`;
    }

    function renderShiftUI() {
        let html = `<h3 class="mt-lg mb-sm">Shift a class to a vacant room</h3>`;
        if (!S.cls.length) return html + emptyBox('No scheduled classes to move.');

        const sh = adm.shift;
        const q = sh && S.cls.find(b => b.id === sh.id);
        const selDay = q ? sh.day : S.cls[0].day;
        const selSlot = q ? sh.slot : S.cls[0].slot;

        html += `
            <form id="sf" class="glass card row">
                <label>Class
                    <select name="cid">
                        ${S.cls.map(b => {
                            const r = E.findRoom(S, b.roomId);
                            return `<option value="${esc(b.id)}" ${q && q.id === b.id ? 'selected' : ''}>${esc(b.subject)} · ${esc(b.division)} · ${esc(DAYS[b.day])} ${esc(slotLabel(b.slot))} · ${r ? esc(r.name) : '—'}</option>`;
                        }).join('')}
                    </select>
                </label>
                <label>Move to day<select name="day">${dayOptions(selDay)}</select></label>
                <label>Slot<select name="slot">${slotOptions(selSlot)}</select></label>
                <button class="btn">Find vacant rooms</button>
            </form>`;

        if (q) {
            const vacantList = E.findVacantRooms(S, q, sh.day, sh.slot);
            html += vacantList.length
                ? vacantList.map(x => `
                    <div class="glass card mt-sm">
                        <b>${esc(x.r.name)}</b> · ${esc(x.r.building)} · ${x.r.cap} seats
                        <div class="mu">${x.c
                            ? `Vacant because ${esc(x.c.subject)} was cancelled.`
                            : 'Vacant, nothing scheduled.'} Fits ${q.students} students (${Math.round((100 * q.students) / x.r.cap)}% full).</div>
                        <button class="btn s mt-sm" type="button" data-act="shift" data-id="${esc(x.r.id)}">Shift here</button>
                    </div>`).join('')
                : `<div class="glass empty mt-sm">No vacant room fits ${esc(q.subject)} (or faculty/division is busy) at ${esc(DAYS[sh.day])} ${esc(slotRangeLabel(sh.slot))}.</div>`;
        }

        return html;
    }

    function renderAdmin() {
        if (!adm.ok) {
            const hasPasscode = Boolean(getStoredPasscode());
            return `
                <h2>Admin</h2>
                <form id="lf" class="glass card row mt-md">
                    <label>${hasPasscode ? 'Admin passcode' : 'Create an admin passcode (4+ characters)'}
                        <input name="pw" type="password" minlength="4" required autocomplete="${hasPasscode ? 'current-password' : 'new-password'}">
                    </label>
                    <button class="btn">${hasPasscode ? 'Sign in' : 'Set passcode'}</button>
                </form>
                <p class="mu">Prototype notice: the passcode is stored locally in this browser. Multi-user authentication and role-based access control require Firebase Authentication and Firestore.</p>`;
        }

        const approvableCount = S.req.filter(q => E.previewBooking(S, q).length === 0).length;

        return `
            <div class="section-head">
                <h2>Admin dashboard</h2>
                <button class="btn g s" type="button" data-act="logout">Sign out</button>
            </div>
            <section class="glass card mb-md">
                <h3>Data backup &amp; campus data</h3>
                <p class="mu mt-sm">Export your campus records as JSON, restore a previous ClassOra backup, or load an optional sample dataset for testing.</p>
                <div class="row mt-sm">
                    <button class="btn s" type="button" data-act="export-json">Download JSON backup</button>
                    <button class="btn g s" type="button" data-act="import-json">Import JSON backup</button>
                    <button class="btn g s" type="button" data-act="load-sample">Load sample data</button>
                    <button class="btn danger s" type="button" data-act="clear-data">Clear all campus data</button>
                    <input id="backupFile" type="file" accept=".json,application/json" hidden>
                </div>
            </section>
            <div class="section-head">
                <h3>Admin approvals (${S.req.length})</h3>
                ${approvableCount > 1 ? `<button class="btn s" type="button" data-act="approve-all">Approve all valid (${approvableCount})</button>` : ''}
            </div>
            <p class="mu mb-sm">Requests from the Allocation page wait here. Accepting adds the class to the timetable; conflicting requests are blocked.</p>
            ${S.req.length ? S.req.map(q => {
                const r = E.findRoom(S, q.roomId);
                const issues = E.previewBooking(S, q);
                return `
                    <div class="glass card ${issues.length ? 'sev High' : ''} mb-sm">
                        <b>${esc(q.subject)}</b> · Div ${esc(q.division)} · ${esc(q.faculty)}
                        <div class="mu">${esc(DAYS[q.day])} ${esc(slotRangeLabel(q.slot))} · ${r ? `${esc(r.name)} (${r.cap} seats)` : 'Room removed'} · ${q.students} students${(q.eq || []).length ? ' · Needs: ' + esc(q.eq.join(', ')) : ''}</div>
                        <p class="mu mt-sm">${issues.length ? esc(issues.join('; ')) : 'No clash with the current schedule.'}</p>
                        <div class="row mt-sm">
                            <button class="btn s" type="button" data-act="approve" data-id="${esc(q.id)}" ${issues.length ? 'disabled' : ''}>Accept</button>
                            <button class="btn g s" type="button" data-act="reject" data-id="${esc(q.id)}">Reject</button>
                        </div>
                    </div>`;
            }).join('') : emptyBox('No pending requests.')}
            ${renderShiftUI()}
            <section class="glass card mt-lg">
                <h3>Admin passcode</h3>
                <form id="cpf" class="row mt-sm">
                    <label>New passcode (4+ characters)<input name="pw" type="password" minlength="4" required autocomplete="new-password"></label>
                    <button class="btn g s">Update passcode</button>
                </form>
            </section>`;
    }

    function renderLibrary() {
        const lib = E.getLibraryStatus(S);
        const totalBlocks = 30;
        const seatsPerBlock = LIBRARY_CAPACITY / totalBlocks;

        const blocksHtml = Array.from({ length: totalBlocks }, (_, idx) => {
            const startSeat = idx * seatsPerBlock + 1;
            const endSeat = (idx + 1) * seatsPerBlock;
            const occupiedInBlock = Math.max(0, Math.min(seatsPerBlock, lib.occupied - idx * seatsPerBlock));
            const cls = occupiedInBlock === seatsPerBlock ? 'filled' : occupiedInBlock > 0 ? 'partial' : '';
            return `<div class="lib-block ${cls}" title="Seats ${startSeat}–${endSeat}: ${occupiedInBlock}/${seatsPerBlock} occupied">${startSeat}–${endSeat}<div>${occupiedInBlock}/${seatsPerBlock}</div></div>`;
        }).join('');

        return `
            <div class="section-head">
                <div>
                    <h2>Library occupancy (${lib.capacity} seats)</h2>
                    <p class="mu">Track student entry and exit in real time across ${lib.capacity} total study seats.</p>
                </div>
                <button class="btn g s" type="button" data-act="lib-reset">Reset to 0</button>
            </div>
            <div class="grid">
                <div class="glass card kpi"><b>${lib.capacity}</b><span>Total capacity</span></div>
                <div class="glass card kpi"><b>${lib.occupied}</b><span>Occupied seats</span></div>
                <div class="glass card kpi"><b>${lib.vacant}</b><span>Vacant seats</span></div>
                <div class="glass card kpi">
                    <div class="row-between">
                        <b>${lib.pct}%</b>
                        <span class="pill ${esc(lib.status)}">${lib.status === 'Partial' ? 'Available' : esc(lib.status)}</span>
                    </div>
                    <span>Utilization</span>
                    <div class="bar ${lib.occupied >= lib.capacity ? 'over' : ''} mt-sm"><i style="width:${lib.pct}%"></i></div>
                </div>
            </div>
            <form id="libf" class="glass card row mb-md">
                <label>Student ID / Name (optional)<input name="student" maxlength="36" placeholder="e.g. 2024CS042"></label>
                <label>Students entering / exiting<input name="count" type="number" min="1" max="${lib.capacity}" value="1" required></label>
                <button class="btn" type="submit" value="enter">Enter Library</button>
                <button class="btn g" type="submit" value="exit">Exit Library</button>
                <div class="eq-group">
                    <span class="eq-title">Quick update:</span>
                    <button class="btn s" type="button" data-act="lib-quick" data-mode="enter" data-count="1">+1 Enter</button>
                    <button class="btn s" type="button" data-act="lib-quick" data-mode="enter" data-count="5">+5 Enter</button>
                    <button class="btn s" type="button" data-act="lib-quick" data-mode="enter" data-count="10">+10 Enter</button>
                    <button class="btn g s" type="button" data-act="lib-quick" data-mode="exit" data-count="1">-1 Exit</button>
                    <button class="btn g s" type="button" data-act="lib-quick" data-mode="exit" data-count="5">-5 Exit</button>
                </div>
            </form>
            <section class="glass card mb-md">
                <div class="row-between mb-sm">
                    <h3>Seat capacity blocks (10 seats per block)</h3>
                    <div class="lib-legend">
                        <span><i class="lib-dot" style="background:var(--accent)"></i>Full (10/10)</span>
                        <span><i class="lib-dot" style="background:var(--ok-bg);border:1px solid var(--ok-bd)"></i>Partial</span>
                        <span><i class="lib-dot" style="background:var(--surface-subtle);border:1px solid var(--border)"></i>Vacant</span>
                    </div>
                </div>
                <div class="lib-grid">${blocksHtml}</div>
            </section>
            <h3 class="mb-sm">Recent library entry &amp; exit log</h3>
            ${lib.log.length ? `
                <div class="glass card tw">
                    <table>
                        <thead>
                            <tr><th>Time</th><th>Student / Group</th><th>Action</th><th>Count</th><th>Occupied</th><th>Vacant</th></tr>
                        </thead>
                        <tbody>
                            ${lib.log.map(entry => {
                                const timeStr = entry.at ? new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';
                                return `<tr>
                                    <td>${esc(timeStr)}</td>
                                    <td><b>${esc(entry.student)}</b></td>
                                    <td><span class="pill ${entry.action === 'enter' ? 'Available' : 'Occupied'}">${entry.action === 'enter' ? 'Entered' : 'Exited'}</span></td>
                                    <td>${entry.action === 'enter' ? '+' : '-'}${entry.count}</td>
                                    <td>${entry.occupied} / ${lib.capacity}</td>
                                    <td>${entry.vacant}</td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>` : emptyBox('No student entries recorded yet. Use the form above when students enter or exit the library.')}`;
    }

    const VIEWS = {
        overview: renderOverview,
        allocate: renderAllocate,
        timetable: renderTimetable,
        rooms: renderRooms,
        occupancy: renderOccupancy,
        library: renderLibrary,
        conflicts: renderConflicts,
        analytics: renderAnalytics,
        admin: renderAdmin
    };

    function bindRoomFilters() {
        const q = $('#rf-q'), b = $('#rf-b'), t = $('#rf-t'), s = $('#rf-s');
        if (q) q.oninput = () => { ui.roomFilter.q = q.value; const pos = q.selectionStart; render(); const next = $('#rf-q'); if (next) { next.focus(); next.setSelectionRange(pos, pos); } };
        if (b) b.onchange = () => { ui.roomFilter.building = b.value; render(); };
        if (t) t.onchange = () => { ui.roomFilter.type = t.value; render(); };
        if (s) s.onchange = () => { ui.roomFilter.sort = s.value; render(); };
    }

    function bindClassFilters() {
        const q = $('#cf-q'), d = $('#cf-d');
        if (q) q.oninput = () => { ui.clsFilter.q = q.value; const pos = q.selectionStart; render(); const next = $('#cf-q'); if (next) { next.focus(); next.setSelectionRange(pos, pos); } };
        if (d) d.onchange = () => { ui.clsFilter.day = d.value; render(); };
    }

    function bindTimetableFilters() {
        const mode = $('#tt-mode'), val = $('#tt-val');
        if (mode) {
            mode.onchange = () => {
                ui.ttFilter.mode = mode.value;
                ui.ttFilter.value = '';
                if (mode.value === 'room' && S.rooms.length) ui.ttFilter.value = S.rooms[0].id;
                if (mode.value === 'division') {
                    const divs = [...new Set(S.cls.map(b => b.division).filter(Boolean))].sort();
                    if (divs.length) ui.ttFilter.value = divs[0];
                }
                if (mode.value === 'faculty') {
                    const facs = [...new Set(S.cls.map(b => b.faculty).filter(Boolean))].sort();
                    if (facs.length) ui.ttFilter.value = facs[0];
                }
                render();
            };
        }
        if (val) {
            val.onchange = () => {
                ui.ttFilter.value = val.value;
                render();
            };
        }
    }

    function bindOccupancyControls() {
        const sd = $('#sd'), ss = $('#ss'), ob = $('#ob'), ost = $('#ost');
        if (sd) sd.onchange = () => { sim.day = +sd.value; drawOccupancyGrid(); };
        if (ss) ss.onchange = () => { sim.slot = +ss.value; drawOccupancyGrid(); };
        if (ob) ob.onchange = () => { ui.occFilter.building = ob.value; drawOccupancyGrid(); };
        if (ost) ost.onchange = () => { ui.occFilter.status = ost.value; drawOccupancyGrid(); };
    }

    function renderAllocationResult(result, query) {
        const container = $('#res');
        if (!container) return;

        ui.lastQuery = query;
        ui.lastAlternatives = result.alternatives || [];

        let html = '';

        if (result.blockedReason) {
            html += `<div class="glass card sev mt-sm"><b>Slot unavailable</b><p class="mu mt-sm">${esc(result.blockedReason)}</p></div>`;
        } else if (result.recommendations.length) {
            html += `<h3 class="mb-sm">Recommendations</h3><div class="grid">${result.recommendations.map((x, i) => `
                <div class="glass card">
                    <div class="row-between">
                        <b>${esc(x.room.name)} · ${esc(x.room.building)}</b>
                        <span class="pill Available">Score ${x.score}/100</span>
                    </div>
                    <p class="mu mt-sm">${x.room.cap} seats for ${query.students} students (${x.fitPct}% full, ${x.unusedSeats} unused). Free at ${esc(DAYS[query.day])} ${esc(slotRangeLabel(query.slot))}${x.cancelledClass ? ' (lecture cancelled)' : ''}.${i === 0 ? ' Best fit.' : ''}</p>
                    <button class="btn s mt-sm" type="button" data-act="accept" data-id="${esc(x.room.id)}">Send for approval</button>
                </div>`).join('')}</div>`;
        } else {
            html += `<div class="glass card sev mt-sm"><b>No feasible room in this slot.</b><p class="mu mt-sm">Every room is too small, wrong type, missing required equipment, or already booked at ${esc(DAYS[query.day])} ${esc(slotRangeLabel(query.slot))}.</p></div>`;
        }

        if (ui.lastAlternatives.length) {
            html += `<h3 class="mt-md mb-sm">Alternative conflict-free slots</h3><div class="grid">${ui.lastAlternatives.map((alt, idx) => `
                <div class="glass card">
                    <b>${esc(DAYS[alt.day])} ${esc(slotRangeLabel(alt.slot))}</b>
                    <div class="mu mt-sm">${esc(alt.best.room.name)} · ${alt.best.room.cap} seats · Score ${alt.best.score}/100</div>
                    <button class="btn g s mt-sm" type="button" data-act="accept-alt" data-idx="${idx}">Use slot &amp; send for approval</button>
                </div>`).join('')}</div>`;
        }

        container.innerHTML = html;
    }

    function bindForms() {
        const rf = $('#rf');
        if (rf) {
            rf.onsubmit = e => {
                e.preventDefault();
                const f = new FormData(rf);
                const name = String(f.get('name') || '').trim();
                const building = String(f.get('building') || '').trim();
                const cap = Number(f.get('cap'));
                const type = String(f.get('type') || 'Classroom');
                const eq = f.getAll('eq').map(String);

                if (!name || !building || !Number.isFinite(cap) || cap < 1) {
                    toast('Please enter valid room details.', true);
                    return;
                }

                const duplicate = S.rooms.some(r =>
                    r.id !== ui.editRoomId &&
                    r.name.toLowerCase() === name.toLowerCase()
                );
                if (duplicate) {
                    toast(`A room named ${name} already exists.`, true);
                    return;
                }

                if (ui.editRoomId) {
                    const target = E.findRoom(S, ui.editRoomId);
                    if (target) {
                        target.name = name;
                        target.building = building;
                        target.cap = cap;
                        target.type = type;
                        target.eq = eq;
                    }
                    ui.editRoomId = null;
                    save();
                    toast(`Room ${name} updated.`);
                } else {
                    S.rooms.push({ id: uid(), name, building, cap, type, eq });
                    save();
                    toast(`Room ${name} added.`);
                }
                render();
            };
        }

        const af = $('#af');
        if (af) {
            af.onsubmit = e => {
                e.preventDefault();
                const f = new FormData(af);
                const query = {
                    id: uid(),
                    subject: String(f.get('subject') || '').trim(),
                    division: String(f.get('division') || '').trim(),
                    faculty: String(f.get('faculty') || '').trim(),
                    students: Number(f.get('students')),
                    day: Number(f.get('day')),
                    slot: Number(f.get('slot')),
                    type: String(f.get('type') || 'Classroom'),
                    eq: f.getAll('eq').map(String)
                };
                const manualRoomId = String(f.get('manual') || '');
                ui.allocPrefill = null;

                if (manualRoomId) {
                    const roomObj = E.findRoom(S, manualRoomId);
                    const request = { ...query, roomId: manualRoomId };
                    const issues = E.previewBooking(S, request);
                    S.req.push(request);
                    save();
                    toast(
                        `Request for ${roomObj ? roomObj.name : 'room'} sent to Admin.` +
                        (issues.length ? ` Warning: ${issues[0]}.` : ''),
                        issues.length > 0
                    );
                    render();
                    return;
                }

                const result = E.recommendRooms(S, query, 6);
                renderAllocationResult(result, query);
                if (result.blockedReason) {
                    toast('Faculty or division has a clash in that slot. See alternative slots below.', true);
                } else if (!result.recommendations.length) {
                    toast('No room satisfies all constraints in this slot.', true);
                }
            };
        }

        const lf = $('#lf');
        if (lf) {
            lf.onsubmit = async e => {
                e.preventDefault();
                const pw = String(new FormData(lf).get('pw') || '');
                const hashed = await hashPasscode(pw);
                const stored = getStoredPasscode();
                if (!stored) {
                    setStoredPasscode(hashed);
                    adm.ok = true;
                    toast('Admin passcode set. You are signed in.');
                    render();
                } else if (stored === hashed) {
                    adm.ok = true;
                    toast('Signed in as admin.');
                    render();
                } else {
                    toast('Incorrect passcode.', true);
                }
            };
        }

        const cpf = $('#cpf');
        if (cpf) {
            cpf.onsubmit = async e => {
                e.preventDefault();
                const pw = String(new FormData(cpf).get('pw') || '');
                if (pw.length < 4) {
                    toast('Passcode must be at least 4 characters.', true);
                    return;
                }
                setStoredPasscode(await hashPasscode(pw));
                toast('Admin passcode updated.');
                cpf.reset();
            };
        }

        const sf = $('#sf');
        if (sf) {
            sf.onsubmit = e => {
                e.preventDefault();
                const f = new FormData(sf);
                adm.shift = {
                    id: String(f.get('cid') || ''),
                    day: Number(f.get('day')),
                    slot: Number(f.get('slot'))
                };
                render();
            };
        }

        const libf = $('#libf');
        if (libf) {
            libf.onsubmit = e => {
                e.preventDefault();
                const f = new FormData(libf);
                const mode = e.submitter && e.submitter.value === 'exit' ? 'exit' : 'enter';
                const count = Number(f.get('count'));
                const student = String(f.get('student') || '').trim();
                const res = E.recordLibraryMovement(S, mode, count, student);
                if (!res.ok) {
                    toast(res.error, true);
                    return;
                }
                save();
                toast(`${mode === 'enter' ? 'Entered' : 'Exited'} ${count} student${count === 1 ? '' : 's'}. Occupied: ${res.status.occupied}/${res.status.capacity}, Vacant: ${res.status.vacant}.`);
                render();
            };
        }

        const backupFile = $('#backupFile');
        if (backupFile) {
            backupFile.onchange = () => {
                const file = backupFile.files && backupFile.files[0];
                importBackup(file);
                backupFile.value = '';
            };
        }
    }

    function render() {
        const hash = location.hash.slice(1) || 'overview';
        const isKnown = PAGES.some(p => p[0] === hash);
        currentRoute = isKnown ? hash : '404';
        const pageLabel = isKnown ? PAGES.find(p => p[0] === hash)[1] : 'Page not found';

        document.title = pageLabel + ' – ClassOra';
        const topTitle = $('#topbar-title');
        if (topTitle) topTitle.textContent = pageLabel;

        const appEl = $('#app');
        if (appEl) {
            appEl.innerHTML = `<div class="view">${
                isKnown
                    ? VIEWS[hash]()
                    : `<div class="glass hero"><h1>Page not found</h1><p>That view does not exist in ClassOra.</p><a class="btn mt-md" href="#overview">Back to overview</a></div>`
            }</div>`;
        }

        document.querySelectorAll('.side-links a').forEach(a => {
            const active = a.getAttribute('href') === '#' + hash;
            a.classList.toggle('on', active);
            if (active) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });

        closeMobileNav();

        updateNavBadges();
        if (hash === 'occupancy') drawOccupancyGrid();
        bindRoomFilters();
        bindClassFilters();
        bindTimetableFilters();
        bindOccupancyControls();
        bindForms();
    }

    function deleteRoomCleanup(roomId) {
        const removedClassIds = new Set(S.cls.filter(b => b.roomId === roomId).map(b => b.id));
        S.rooms = S.rooms.filter(r => r.id !== roomId);
        S.cls = S.cls.filter(b => b.roomId !== roomId);
        S.cancelled = S.cancelled.filter(cid => !removedClassIds.has(cid));
        if (S.over === roomId) S.over = null;
        S.overSlots = (S.overSlots || []).filter(k => !k.startsWith(roomId + '|'));
        if (ui.editRoomId === roomId) ui.editRoomId = null;
        if (adm.shift && removedClassIds.has(adm.shift.id)) adm.shift = null;
    }

    document.addEventListener('click', e => {
        const trigger = e.target.closest('[data-act]');
        if (!trigger) return;

        const act = trigger.dataset.act;
        const id = trigger.dataset.id;

        if (act === 'load-sample') {
            if ((S.rooms.length || S.cls.length) && !confirm('Replace current campus records with the ClassOra sample dataset?')) {
                return;
            }
            S = E.normalizeState(E.getSampleDataset());
            sim.fill = {};
            setSim(false);
            save();
            toast('Sample campus dataset loaded.');
            render();
            return;
        }

        if (act === 'export-json') { exportBackup(); return; }
        if (act === 'import-json') { const f = $('#backupFile'); if (f) f.click(); return; }

        if (act === 'export-csv') {
            const tf = ui.ttFilter;
            const filtered = S.cls.filter(b => {
                if (tf.mode === 'room' && tf.value) return b.roomId === tf.value;
                if (tf.mode === 'division' && tf.value) return b.division === tf.value;
                if (tf.mode === 'faculty' && tf.value) return b.faculty === tf.value;
                return true;
            });
            exportTimetableCsv(filtered);
            return;
        }

        if (act === 'clear-data') {
            if (confirm('Permanently clear all ClassOra campus records saved in this browser? Export a JSON backup first if needed.')) {
                S = E.createEmptyState();
                sim.fill = {};
                setSim(false);
                adm.shift = null;
                ui.editRoomId = null;
                save();
                toast('All campus records cleared.');
                render();
            }
            return;
        }

        if (act === 'wing-filter') {
            ui.roomFilter.building = trigger.dataset.wing || '';
            render();
            return;
        }

        if (act === 'editroom') {
            ui.editRoomId = id;
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        if (act === 'cancel-edit-room') {
            ui.editRoomId = null;
            render();
            return;
        }

        if (act === 'delroom') {
            deleteRoomCleanup(id);
            save();
            toast('Room and associated bookings deleted.');
            render();
            return;
        }

        if (act === 'delcls') {
            S.cls = S.cls.filter(b => b.id !== id);
            S.cancelled = S.cancelled.filter(cid => cid !== id);
            if (adm.shift && adm.shift.id === id) adm.shift = null;
            save();
            toast('Class removed.');
            render();
            return;
        }

        if (act === 'accept' && ui.lastQuery) {
            S.req.push({ ...ui.lastQuery, roomId: id });
            ui.lastQuery = null;
            ui.lastAlternatives = [];
            save();
            toast('Request sent to Admin for approval.');
            render();
            return;
        }

        if (act === 'accept-alt' && ui.lastQuery) {
            const alt = ui.lastAlternatives[Number(trigger.dataset.idx)];
            if (!alt) return;
            S.req.push({
                ...ui.lastQuery,
                day: alt.day,
                slot: alt.slot,
                roomId: alt.best.room.id
            });
            ui.lastQuery = null;
            ui.lastAlternatives = [];
            save();
            toast(`Request for ${DAYS[alt.day]} ${slotRangeLabel(alt.slot)} (${alt.best.room.name}) sent to Admin.`);
            render();
            return;
        }

        if (act === 'quick-alloc') {
            ui.allocPrefill = {
                day: Number(trigger.dataset.day),
                slot: Number(trigger.dataset.slot),
                roomId: trigger.dataset.room || ''
            };
            location.hash = '#allocate';
            return;
        }

        if (act === 'goto-shift') {
            const target = S.cls.find(b => b.id === id);
            if (target) {
                adm.shift = { id: target.id, day: target.day, slot: target.slot };
            }
            location.hash = '#admin';
            return;
        }

        if (act === 'apply-underutil') {
            const cid = trigger.dataset.cid;
            const rid = trigger.dataset.rid;
            const clsItem = S.cls.find(b => b.id === cid);
            const targetRoom = E.findRoom(S, rid);
            if (!clsItem || !targetRoom) return;
            if (!adm.ok) {
                adm.shift = { id: clsItem.id, day: clsItem.day, slot: clsItem.slot };
                toast('Sign in as Admin to shift scheduled classes.', true);
                location.hash = '#admin';
                return;
            }
            const issues = E.previewBooking(S, { ...clsItem, roomId: rid }, clsItem.id);
            if (issues.length) {
                toast('Cannot shift: ' + issues[0], true);
                return;
            }
            clsItem.roomId = rid;
            save();
            toast(`${clsItem.subject} shifted to ${targetRoom.name}.`);
            render();
            return;
        }

        if (act === 'shift') {
            const sh = adm.shift;
            const q = sh && S.cls.find(b => b.id === sh.id);
            if (!q) return;
            const match = E.findVacantRooms(S, q, sh.day, sh.slot).find(x => x.r.id === id);
            if (!match) {
                toast('That room is no longer vacant.', true);
                return;
            }
            if (match.c) {
                S.cls = S.cls.filter(b => b.id !== match.c.id);
                S.cancelled = S.cancelled.filter(x => x !== match.c.id);
            }
            q.roomId = id;
            q.day = sh.day;
            q.slot = sh.slot;
            adm.shift = null;
            save();
            toast(`${q.subject} shifted to ${match.r.name}, ${DAYS[q.day]} ${slotRangeLabel(q.slot)}.`);
            render();
            return;
        }

        if (act === 'approve') {
            const q = S.req.find(x => x.id === id);
            if (!q) return;
            const issues = E.previewBooking(S, q);
            if (issues.length) {
                toast('Cannot accept: ' + issues[0], true);
                return;
            }
            S.req = S.req.filter(x => x.id !== id);
            S.cls.push(q);
            save();
            toast('Request accepted and added to the schedule.');
            render();
            return;
        }

        if (act === 'approve-all') {
            let accepted = 0;
            const remaining = [];
            S.req.forEach(q => {
                if (E.previewBooking(S, q).length === 0) {
                    S.cls.push(q);
                    accepted += 1;
                } else {
                    remaining.push(q);
                }
            });
            S.req = remaining;
            save();
            toast(`Approved ${accepted} non-conflicting request${accepted === 1 ? '' : 's'}.`);
            render();
            return;
        }

        if (act === 'reject') {
            S.req = S.req.filter(x => x.id !== id);
            save();
            toast('Request rejected.');
            render();
            return;
        }

        if (act === 'logout') {
            adm.ok = false;
            toast('Signed out.');
            render();
            return;
        }

        if (act === 'simtog') { setSim(!sim.on); render(); return; }
        if (act === 'speed') {
            sim.speed = sim.speed === 1 ? 2 : sim.speed === 2 ? 5 : 1;
            if (sim.on) setSim(true);
            render();
            return;
        }

        if (act === 'toggle-cancel') {
            const b = S.cls.find(c => c.id === id);
            if (!b) return;
            if (S.cancelled.includes(id)) {
                S.cancelled = S.cancelled.filter(x => x !== id);
                toast(`${b.subject} restored.`);
            } else {
                S.cancelled.push(id);
                toast(`${b.subject} cancelled – ${E.findRoom(S, b.roomId)?.name || 'room'} is now available for shifting.`);
            }
            save();
            drawOccupancyGrid();
            return;
        }

        if (act === 'toggle-over') {
            const key = slotKey(id, sim.day, sim.slot);
            S.overSlots = S.overSlots || [];
            if (S.over === id) S.over = null;
            if (S.overSlots.includes(key)) {
                S.overSlots = S.overSlots.filter(k => k !== key);
                toast(`Overcrowding cleared in ${E.findRoom(S, id)?.name || 'room'}.`);
            } else {
                S.overSlots.push(key);
                toast(`Overcrowding simulated in ${E.findRoom(S, id)?.name || 'room'}.`);
            }
            save();
            drawOccupancyGrid();
            return;
        }

        if (act === 'lib-quick') {
            const mode = trigger.dataset.mode === 'exit' ? 'exit' : 'enter';
            const count = Number(trigger.dataset.count || 1);
            const res = E.recordLibraryMovement(S, mode, count);
            if (!res.ok) {
                toast(res.error, true);
                return;
            }
            save();
            toast(`Library updated: ${res.status.occupied} occupied, ${res.status.vacant} vacant.`);
            render();
            return;
        }

        if (act === 'lib-reset') {
            if (E.getLibraryStatus(S).occupied === 0 && !S.library.log.length) return;
            E.resetLibrary(S);
            save();
            toast('Library occupancy reset to 0 occupied / 300 vacant.');
            render();
            return;
        }

        if (act === 'reset') {
            S.cancelled = [];
            S.over = null;
            S.overSlots = [];
            sim.fill = {};
            setSim(false);
            save();
            toast('Simulation reset.');
            render();
        }
    });

    const linksEl = $('#links');
    const footerLinksEl = $('#fl');
    const yrEl = $('#yr');
    const burgerEl = $('#burger');
    const closeEl = $('#sidebar-close');
    const backdropEl = $('#backdrop');

    if (linksEl) {
        linksEl.innerHTML = PAGES.map(p => `<a href="#${p[0]}">${NAV_ICONS[p[0]] || ''}<span>${esc(p[1])}</span></a>`).join('');
    }
    if (footerLinksEl) footerLinksEl.innerHTML = PAGES.map(p => `<a href="#${p[0]}">${esc(p[1])}</a>`).join('');
    if (yrEl) yrEl.textContent = String(new Date().getFullYear());
    if (burgerEl) burgerEl.onclick = openMobileNav;
    if (closeEl) closeEl.onclick = closeMobileNav;
    if (backdropEl) backdropEl.onclick = closeMobileNav;
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeMobileNav();
    });

    window.addEventListener('hashchange', render);
    render();
}());
