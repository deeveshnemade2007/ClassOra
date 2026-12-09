(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.ClassOraEngine = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const NS = 8;
    const TYPES = ['Classroom', 'Laboratory', 'Seminar Hall', 'Other'];
    const BUILDINGS = ['A-Wing', 'B-Wing', 'C-Wing'];
    const EQ = ['Projector', 'Computers', 'Smart Board', 'Audio System', 'Lab Equipment'];
    const LIBRARY_CAPACITY = 300;

    function esc(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function slotLabel(index) {
        const hour = 9 + Number(index);
        return `${hour}:00`;
    }

    function slotRangeLabel(index) {
        const start = 9 + Number(index);
        return `${start}:00–${start + 1}:00`;
    }

    function slotKey(roomId, day, slot) {
        return `${roomId}|${day}|${slot}`;
    }

    function createDefaultLibrary() {
        return {
            capacity: LIBRARY_CAPACITY,
            occupied: 0,
            log: []
        };
    }

    function normalizeLibrary(rawLib) {
        const def = createDefaultLibrary();
        if (!rawLib || typeof rawLib !== 'object') return def;
        const capacity = LIBRARY_CAPACITY;
        const rawOcc = Number(rawLib.occupied);
        const occupied = Number.isFinite(rawOcc)
            ? Math.max(0, Math.min(capacity, Math.round(rawOcc)))
            : 0;
        const log = Array.isArray(rawLib.log)
            ? rawLib.log
                .filter(item => item && (item.action === 'enter' || item.action === 'exit') && Number.isFinite(Number(item.count)))
                .slice(0, 50)
                .map(item => ({
                    id: String(item.id || ''),
                    action: item.action,
                    count: Math.max(1, Math.round(Number(item.count))),
                    student: String(item.student || 'Student').trim() || 'Student',
                    at: String(item.at || ''),
                    occupied: Math.max(0, Math.min(capacity, Math.round(Number(item.occupied || 0)))),
                    vacant: Math.max(0, Math.min(capacity, Math.round(Number(item.vacant ?? (capacity - Number(item.occupied || 0))))))
                }))
            : [];
        return { capacity, occupied, log };
    }

    function createEmptyState() {
        return {
            rooms: [],
            cls: [],
            cancelled: [],
            over: null,
            overSlots: [],
            req: [],
            library: createDefaultLibrary()
        };
    }

    function normalizeState(raw) {
        const base = createEmptyState();
        if (!raw || typeof raw !== 'object') return base;

        const rooms = Array.isArray(raw.rooms) ? raw.rooms : [];
        const cls = Array.isArray(raw.cls) ? raw.cls : [];
        const cancelled = Array.isArray(raw.cancelled) ? raw.cancelled : [];
        const req = Array.isArray(raw.req) ? raw.req : [];
        const overSlots = Array.isArray(raw.overSlots) ? raw.overSlots : [];

        return {
            rooms: rooms
                .filter(r => r && typeof r.id === 'string' && typeof r.name === 'string')
                .map(r => ({
                    id: r.id,
                    name: r.name.trim(),
                    building: String(r.building || '').trim(),
                    cap: Number(r.cap),
                    type: TYPES.includes(r.type) ? r.type : 'Classroom',
                    eq: Array.isArray(r.eq) ? r.eq.filter(e => typeof e === 'string' && e !== 'AC') : []
                })),
            cls: cls
                .filter(c => c && typeof c.id === 'string' && typeof c.subject === 'string')
                .map(c => ({
                    id: c.id,
                    subject: c.subject.trim(),
                    division: String(c.division || '').trim(),
                    faculty: String(c.faculty || '').trim(),
                    students: Number(c.students),
                    day: Number(c.day),
                    slot: Number(c.slot),
                    type: TYPES.includes(c.type) ? c.type : 'Classroom',
                    eq: Array.isArray(c.eq) ? c.eq.filter(e => typeof e === 'string') : [],
                    roomId: String(c.roomId || '')
                })),
            cancelled: cancelled.filter(x => typeof x === 'string'),
            over: typeof raw.over === 'string' ? raw.over : null,
            overSlots: overSlots.filter(x => typeof x === 'string'),
            req: req
                .filter(q => q && typeof q.id === 'string' && typeof q.roomId === 'string')
                .map(q => ({
                    id: q.id,
                    subject: String(q.subject || '').trim(),
                    division: String(q.division || '').trim(),
                    faculty: String(q.faculty || '').trim(),
                    students: Number(q.students),
                    day: Number(q.day),
                    slot: Number(q.slot),
                    type: TYPES.includes(q.type) ? q.type : 'Classroom',
                    eq: Array.isArray(q.eq) ? q.eq.filter(e => typeof e === 'string') : [],
                    roomId: q.roomId
                })),
            library: normalizeLibrary(raw.library)
        };
    }

    function findRoom(state, roomId) {
        return state.rooms.find(r => r.id === roomId) || null;
    }

    function isLiveClass(state, booking) {
        return !state.cancelled.includes(booking.id);
    }

    function hasRequiredEquipment(room, requiredEq) {
        const reqList = Array.isArray(requiredEq) ? requiredEq : [];
        const roomEq = Array.isArray(room.eq) ? room.eq : [];
        return reqList.every(item => roomEq.includes(item));
    }

    function previewBooking(state, candidate, ignoreClassId) {
        const issues = [];
        const targetRoom = findRoom(state, candidate.roomId);
        const requiredEq = Array.isArray(candidate.eq) ? candidate.eq : [];

        if (!targetRoom) {
            issues.push('Room no longer exists');
        } else {
            if (candidate.students > targetRoom.cap) {
                issues.push(`Needs ${candidate.students} seats, room has ${targetRoom.cap}`);
            }
            if (candidate.type !== targetRoom.type) {
                issues.push(`Needs a ${candidate.type}, room is ${targetRoom.type}`);
            }
            const missingEq = requiredEq.filter(item => !(targetRoom.eq || []).includes(item));
            if (missingEq.length) {
                issues.push(`Missing equipment: ${missingEq.join(', ')}`);
            }
        }

        state.cls.forEach(b => {
            if (ignoreClassId && b.id === ignoreClassId) return;
            if (!isLiveClass(state, b)) return;
            if (b.day !== candidate.day || b.slot !== candidate.slot) return;

            if (b.roomId === candidate.roomId) {
                issues.push(`Room already booked for ${b.subject}`);
            }
            if (candidate.faculty && b.faculty && b.faculty.toLowerCase() === candidate.faculty.toLowerCase()) {
                issues.push(`Faculty already teaching ${b.subject}`);
            }
            if (candidate.division && b.division && b.division.toLowerCase() === candidate.division.toLowerCase()) {
                issues.push(`Division already has ${b.subject}`);
            }
        });

        return issues;
    }

    function scoreRoomFit(room, students, requiredEq) {
        const reqList = Array.isArray(requiredEq) ? requiredEq : [];
        const roomEq = Array.isArray(room.eq) ? room.eq : [];
        const fitPct = Math.round(100 * students / room.cap);
        const extraEq = roomEq.filter(item => !reqList.includes(item)).length;
        const eqBonus = Math.max(0, 10 - extraEq * 3);
        const score = Math.min(100, Math.round((students / room.cap) * 90 + eqBonus));
        return {
            score,
            fitPct,
            unusedSeats: Math.max(0, room.cap - students),
            extraEq
        };
    }

    function getSlotBlockers(state, query, day, slot) {
        const blockers = [];
        state.cls.forEach(b => {
            if (!isLiveClass(state, b)) return;
            if (b.day !== day || b.slot !== slot) return;
            if (query.faculty && b.faculty && b.faculty.toLowerCase() === query.faculty.toLowerCase()) {
                blockers.push(`Faculty ${query.faculty} is already teaching ${b.subject} (${DAYS[day]} ${slotLabel(slot)})`);
            }
            if (query.division && b.division && b.division.toLowerCase() === query.division.toLowerCase()) {
                blockers.push(`Division ${query.division} already has ${b.subject} (${DAYS[day]} ${slotLabel(slot)})`);
            }
        });
        return blockers;
    }

    function getMatchingFreeRooms(state, query, day, slot) {
        const reqEq = Array.isArray(query.eq) ? query.eq : [];
        return state.rooms
            .filter(r =>
                r.cap >= query.students &&
                r.type === query.type &&
                hasRequiredEquipment(r, reqEq) &&
                !state.cls.some(b =>
                    isLiveClass(state, b) &&
                    b.roomId === r.id &&
                    b.day === day &&
                    b.slot === slot
                )
            )
            .map(r => {
                const metrics = scoreRoomFit(r, query.students, reqEq);
                const cancelledInSlot = state.cls.find(b =>
                    !isLiveClass(state, b) &&
                    b.roomId === r.id &&
                    b.day === day &&
                    b.slot === slot
                );
                return {
                    room: r,
                    score: metrics.score,
                    fitPct: metrics.fitPct,
                    unusedSeats: metrics.unusedSeats,
                    cancelledClass: cancelledInSlot || null
                };
            })
            .sort((a, b) =>
                b.score - a.score ||
                a.room.cap - b.room.cap ||
                a.room.name.localeCompare(b.room.name)
            );
    }

    function findAlternativeSlots(state, query, limit) {
        const max = limit || 4;
        const alternatives = [];
        for (let d = 0; d < DAYS.length; d++) {
            for (let s = 0; s < NS; s++) {
                if (d === query.day && s === query.slot) continue;
                if (getSlotBlockers(state, query, d, s).length > 0) continue;
                const free = getMatchingFreeRooms(state, query, d, s);
                if (free.length > 0) {
                    alternatives.push({
                        day: d,
                        slot: s,
                        best: free[0]
                    });
                }
            }
        }
        return alternatives
            .sort((a, b) => b.best.score - a.best.score || a.day - b.day || a.slot - b.slot)
            .slice(0, max);
    }

    function recommendRooms(state, query, limit) {
        const max = limit || 5;
        const blockers = getSlotBlockers(state, query, query.day, query.slot);
        if (blockers.length > 0) {
            return {
                blockedReason: blockers.join('. '),
                recommendations: [],
                alternatives: findAlternativeSlots(state, query, 4)
            };
        }

        const matches = getMatchingFreeRooms(state, query, query.day, query.slot);
        return {
            blockedReason: null,
            recommendations: matches.slice(0, max),
            alternatives: matches.length ? [] : findAlternativeSlots(state, query, 4)
        };
    }

    function findVacantRooms(state, booking, day, slot) {
        if (state.cls.some(b =>
            b.id !== booking.id &&
            b.day === day &&
            b.slot === slot &&
            isLiveClass(state, b) &&
            ((booking.faculty && b.faculty && b.faculty.toLowerCase() === booking.faculty.toLowerCase()) ||
             (booking.division && b.division && b.division.toLowerCase() === booking.division.toLowerCase()))
        )) {
            return [];
        }

        const reqEq = Array.isArray(booking.eq) ? booking.eq : [];
        return state.rooms
            .filter(r =>
                r.cap >= booking.students &&
                r.type === booking.type &&
                hasRequiredEquipment(r, reqEq) &&
                !(r.id === booking.roomId && day === booking.day && slot === booking.slot) &&
                !state.cls.some(b =>
                    b.id !== booking.id &&
                    b.roomId === r.id &&
                    b.day === day &&
                    b.slot === slot &&
                    isLiveClass(state, b)
                )
            )
            .map(r => ({
                r,
                c: state.cls.find(b =>
                    b.id !== booking.id &&
                    b.roomId === r.id &&
                    b.day === day &&
                    b.slot === slot &&
                    !isLiveClass(state, b)
                ) || null
            }))
            .sort((a, b) => a.r.cap - b.r.cap || a.r.name.localeCompare(b.r.name));
    }

    function findConflicts(state) {
        const out = [];
        const classes = state.cls;

        classes.forEach(b => {
            const r = findRoom(state, b.roomId);
            if (!r) {
                out.push({
                    s: 'Critical',
                    t: 'Missing room',
                    d: `${b.subject} (${b.division}) has no valid room assigned.`,
                    id: b.id
                });
                return;
            }
            if (b.students > r.cap) {
                out.push({
                    s: 'High',
                    t: 'Capacity mismatch',
                    d: `${b.subject} (${b.division}) has ${b.students} students in ${r.name} (${r.cap} seats). ${DAYS[b.day]} ${slotLabel(b.slot)}.`,
                    id: b.id
                });
            }
            if (b.type !== r.type) {
                out.push({
                    s: 'High',
                    t: 'Room type mismatch',
                    d: `${b.subject} needs a ${b.type} but is scheduled in ${r.name} (${r.type}).`,
                    id: b.id
                });
            }
            const missingEq = (b.eq || []).filter(e => !(r.eq || []).includes(e));
            if (missingEq.length) {
                out.push({
                    s: 'High',
                    t: 'Missing equipment',
                    d: `${b.subject} requires ${missingEq.join(', ')} not present in ${r.name}.`,
                    id: b.id
                });
            }
        });

        for (let i = 0; i < classes.length; i++) {
            const a = classes[i];
            if (!isLiveClass(state, a)) continue;
            for (let j = i + 1; j < classes.length; j++) {
                const b = classes[j];
                if (!isLiveClass(state, b)) continue;
                if (a.day !== b.day || a.slot !== b.slot) continue;
                const when = ` ${DAYS[a.day]} ${slotLabel(a.slot)}.`;
                if (a.roomId === b.roomId) {
                    out.push({
                        s: 'Critical',
                        t: 'Room double booking',
                        d: `${findRoom(state, a.roomId)?.name || 'Room'} hosts ${a.subject} and ${b.subject}.${when}`,
                        id: a.id
                    });
                }
                if (a.faculty && b.faculty && a.faculty.toLowerCase() === b.faculty.toLowerCase()) {
                    out.push({
                        s: 'Critical',
                        t: 'Faculty double booking',
                        d: `${a.faculty} is scheduled for ${a.subject} and ${b.subject}.${when}`,
                        id: a.id
                    });
                }
                if (a.division && b.division && a.division.toLowerCase() === b.division.toLowerCase()) {
                    out.push({
                        s: 'Critical',
                        t: 'Division double booking',
                        d: `Division ${a.division} has ${a.subject} and ${b.subject}.${when}`,
                        id: a.id
                    });
                }
            }
        }

        return out;
    }

    function computeUtilization(state, roomList) {
        const totalSlots = roomList.length * DAYS.length * NS;
        if (!totalSlots) return 0;
        const ids = new Set(roomList.map(r => r.id));
        const usedKeys = new Set(
            state.cls
                .filter(b => ids.has(b.roomId) && isLiveClass(state, b))
                .map(b => slotKey(b.roomId, b.day, b.slot))
        );
        return Math.round((100 * usedKeys.size) / totalSlots);
    }

    function computeRoomOccupancy(state, room, day, slot, sim) {
        const booking = state.cls.find(c => c.roomId === room.id && c.day === day && c.slot === slot) || null;
        let count = 0;
        const cancelled = Boolean(booking && !isLiveClass(state, booking));

        if (booking && !cancelled) {
            const factor = sim && sim.on ? (sim.fill[booking.id] || 1) : 1;
            count = Math.round(booking.students * factor);
        }

        const key = slotKey(room.id, day, slot);
        const overcrowded = state.over === room.id || (Array.isArray(state.overSlots) && state.overSlots.includes(key));
        if (overcrowded) {
            count = Math.ceil(room.cap * 1.08);
        }

        const ratio = room.cap > 0 ? count / room.cap : 0;
        const status = count === 0 ? 'Available' : ratio >= 1 ? 'Full' : ratio < 0.6 ? 'Partial' : 'Occupied';

        return {
            b: booking,
            cancelled,
            overcrowded,
            n: count,
            p: ratio,
            st: status
        };
    }

    function findUnderutilizedBookings(state, threshold) {
        const limit = typeof threshold === 'number' ? threshold : 0.4;
        return state.cls
            .filter(b => {
                if (!isLiveClass(state, b)) return false;
                const r = findRoom(state, b.roomId);
                return r && (b.students / r.cap) < limit;
            })
            .map(b => {
                const r = findRoom(state, b.roomId);
                const alt = state.rooms
                    .filter(x =>
                        x.id !== r.id &&
                        x.cap >= b.students &&
                        x.cap < r.cap &&
                        x.type === b.type &&
                        hasRequiredEquipment(x, b.eq) &&
                        !state.cls.some(c =>
                            isLiveClass(state, c) &&
                            c.roomId === x.id &&
                            c.day === b.day &&
                            c.slot === b.slot
                        )
                    )
                    .sort((a, x) => a.cap - x.cap || a.name.localeCompare(x.name))[0] || null;
                return {
                    booking: b,
                    room: r,
                    fillPct: Math.round((100 * b.students) / r.cap),
                    suggestedRoom: alt
                };
            });
    }

    function computeSlotHeatmap(state) {
        const totalRooms = state.rooms.length;
        const grid = [];
        for (let s = 0; s < NS; s++) {
            const row = [];
            for (let d = 0; d < DAYS.length; d++) {
                const bookedRoomIds = new Set(
                    state.cls
                        .filter(b => isLiveClass(state, b) && b.day === d && b.slot === s && findRoom(state, b.roomId))
                        .map(b => b.roomId)
                );
                const pct = totalRooms ? Math.round((100 * bookedRoomIds.size) / totalRooms) : 0;
                row.push({
                    day: d,
                    slot: s,
                    booked: bookedRoomIds.size,
                    total: totalRooms,
                    pct
                });
            }
            grid.push(row);
        }
        return grid;
    }

    function validateBackupPayload(backup) {
        if (!backup || backup.application !== 'ClassOra' || backup.version !== 1 || !backup.data) {
            throw new Error('This is not a supported ClassOra backup file.');
        }
        const d = backup.data;
        if (!Array.isArray(d.rooms) || !Array.isArray(d.classes) || !Array.isArray(d.cancelled) || !Array.isArray(d.requests)) {
            throw new Error('Backup is missing required campus data.');
        }
        const validRooms = d.rooms.every(r =>
            r &&
            typeof r.id === 'string' &&
            typeof r.name === 'string' &&
            r.name.trim().length > 0 &&
            typeof r.building === 'string' &&
            Number.isFinite(Number(r.cap)) &&
            Number(r.cap) > 0 &&
            typeof r.type === 'string'
        );
        const validClasses = d.classes.every(c =>
            c &&
            typeof c.id === 'string' &&
            typeof c.subject === 'string' &&
            c.subject.trim().length > 0 &&
            typeof c.roomId === 'string' &&
            Number.isInteger(Number(c.day)) &&
            Number(c.day) >= 0 &&
            Number(c.day) < DAYS.length &&
            Number.isInteger(Number(c.slot)) &&
            Number(c.slot) >= 0 &&
            Number(c.slot) < NS &&
            Number.isFinite(Number(c.students)) &&
            Number(c.students) > 0
        );
        if (!validRooms || !validClasses) {
            throw new Error('Backup contains invalid classroom or timetable records.');
        }

        return normalizeState({
            rooms: d.rooms,
            cls: d.classes,
            cancelled: d.cancelled,
            over: d.over,
            overSlots: d.overSlots,
            req: d.requests,
            library: d.library
        });
    }

    function createBackupPayload(state) {
        return {
            application: 'ClassOra',
            version: 1,
            exportedAt: new Date().toISOString(),
            data: {
                rooms: state.rooms,
                classes: state.cls,
                cancelled: state.cancelled,
                over: state.over,
                overSlots: state.overSlots || [],
                requests: state.req,
                library: state.library || createDefaultLibrary()
            }
        };
    }

    function getLibraryStatus(state) {
        const lib = normalizeLibrary(state && state.library);
        const capacity = lib.capacity;
        const occupied = lib.occupied;
        const vacant = Math.max(0, capacity - occupied);
        const pct = Math.round((100 * occupied) / capacity);
        const status = occupied === 0 ? 'Available' : occupied >= capacity ? 'Full' : pct < 60 ? 'Partial' : 'Occupied';
        return { capacity, occupied, vacant, pct, status, log: lib.log };
    }

    function recordLibraryMovement(state, action, rawCount, studentLabel) {
        if (action !== 'enter' && action !== 'exit') {
            return { ok: false, error: 'Invalid library action.' };
        }
        const count = Number(rawCount);
        if (!Number.isInteger(count) || count < 1) {
            return { ok: false, error: 'Enter a valid whole number of students (1 or more).' };
        }

        if (!state.library || typeof state.library !== 'object') {
            state.library = createDefaultLibrary();
        } else {
            state.library = normalizeLibrary(state.library);
        }

        const lib = state.library;
        const vacant = lib.capacity - lib.occupied;

        if (action === 'enter') {
            if (lib.occupied + count > lib.capacity) {
                return {
                    ok: false,
                    error: vacant === 0
                        ? `Library is full (${lib.capacity}/${lib.capacity} seats occupied).`
                        : `Only ${vacant} vacant seat${vacant === 1 ? '' : 's'} remaining out of ${lib.capacity}.`
                };
            }
            lib.occupied += count;
        } else {
            if (lib.occupied - count < 0) {
                return {
                    ok: false,
                    error: lib.occupied === 0
                        ? 'Library is already empty (0 occupied).'
                        : `Cannot exit ${count} students; only ${lib.occupied} currently occupied.`
                };
            }
            lib.occupied -= count;
        }

        const nextVacant = lib.capacity - lib.occupied;
        const label = String(studentLabel || '').trim() || (count === 1 ? 'Student' : `${count} Students`);
        lib.log.unshift({
            id: Math.random().toString(36).slice(2, 10),
            action,
            count,
            student: label,
            at: new Date().toISOString(),
            occupied: lib.occupied,
            vacant: nextVacant
        });
        if (lib.log.length > 50) lib.log.length = 50;

        return { ok: true, status: getLibraryStatus(state) };
    }

    function resetLibrary(state) {
        state.library = createDefaultLibrary();
        return getLibraryStatus(state);
    }

    function csvCell(value) {
        const raw = String(value ?? '');
        const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
        return `"${safe.replace(/"/g, '""')}"`;
    }

    function generateTimetableCsv(state, classes) {
        const rows = [['Day', 'Time', 'Subject', 'Division', 'Faculty', 'Room', 'Building', 'Students', 'Capacity', 'Status']];
        classes
            .slice()
            .sort((a, b) => a.day - b.day || a.slot - b.slot || a.subject.localeCompare(b.subject))
            .forEach(b => {
                const r = findRoom(state, b.roomId);
                rows.push([
                    DAYS[b.day],
                    slotRangeLabel(b.slot),
                    b.subject,
                    b.division,
                    b.faculty,
                    r ? r.name : 'Unassigned',
                    r ? r.building : '',
                    b.students,
                    r ? r.cap : '',
                    isLiveClass(state, b) ? 'Scheduled' : 'Cancelled'
                ]);
            });
        return rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    }

    function getSampleDataset() {
        return {
            rooms: [
                { id: 'r_a101', name: 'A-101', building: 'A-Wing', cap: 40, type: 'Classroom', eq: ['Projector'] },
                { id: 'r_a102', name: 'A-102', building: 'A-Wing', cap: 60, type: 'Classroom', eq: ['Projector', 'Smart Board'] },
                { id: 'r_a204', name: 'A-204', building: 'A-Wing', cap: 90, type: 'Classroom', eq: ['Projector', 'Audio System'] },
                { id: 'r_b101', name: 'B-101', building: 'B-Wing', cap: 35, type: 'Laboratory', eq: ['Computers', 'Projector'] },
                { id: 'r_b102', name: 'B-102', building: 'B-Wing', cap: 50, type: 'Laboratory', eq: ['Computers', 'Lab Equipment'] },
                { id: 'r_c101', name: 'C-101', building: 'C-Wing', cap: 55, type: 'Classroom', eq: ['Projector', 'Smart Board'] },
                { id: 'r_sh1', name: 'C-301', building: 'C-Wing', cap: 150, type: 'Seminar Hall', eq: ['Projector', 'Audio System', 'Smart Board'] }
            ],
            cls: [
                { id: 'c_1', subject: 'Data Structures', division: 'CS-A', faculty: 'FAC-101', students: 55, day: 0, slot: 0, type: 'Classroom', eq: ['Projector'], roomId: 'r_a102' },
                { id: 'c_2', subject: 'Operating Systems Lab', division: 'CS-B', faculty: 'FAC-104', students: 32, day: 0, slot: 1, type: 'Laboratory', eq: ['Computers'], roomId: 'r_b101' },
                { id: 'c_3', subject: 'Discrete Mathematics', division: 'CS-A', faculty: 'FAC-102', students: 34, day: 1, slot: 0, type: 'Classroom', eq: ['Projector'], roomId: 'r_a204' },
                { id: 'c_4', subject: 'Database Systems', division: 'IT-A', faculty: 'FAC-103', students: 52, day: 1, slot: 2, type: 'Classroom', eq: ['Projector'], roomId: 'r_c101' },
                { id: 'c_5', subject: 'Computer Networks Lab', division: 'IT-A', faculty: 'FAC-105', students: 45, day: 2, slot: 3, type: 'Laboratory', eq: ['Computers'], roomId: 'r_b102' },
                { id: 'c_6', subject: 'AI Ethics Colloquium', division: 'ALL-3', faculty: 'FAC-108', students: 120, day: 3, slot: 4, type: 'Seminar Hall', eq: ['Projector', 'Audio System'], roomId: 'r_sh1' },
                { id: 'c_7', subject: 'Software Engineering', division: 'CS-B', faculty: 'FAC-101', students: 38, day: 4, slot: 1, type: 'Classroom', eq: ['Projector'], roomId: 'r_a101' }
            ],
            cancelled: [],
            over: null,
            overSlots: [],
            req: [
                { id: 'q_1', subject: 'Cloud Computing', division: 'CS-A', faculty: 'FAC-106', students: 52, day: 2, slot: 1, type: 'Classroom', eq: ['Projector'], roomId: 'r_a102' },
                { id: 'q_2', subject: 'Cybersecurity Lab', division: 'IT-B', faculty: 'FAC-107', students: 30, day: 0, slot: 1, type: 'Laboratory', eq: ['Computers'], roomId: 'r_b101' }
            ],
            library: {
                capacity: LIBRARY_CAPACITY,
                occupied: 120,
                log: [
                    { id: 'lib_s1', action: 'enter', count: 120, student: 'Morning Reading Session', at: new Date().toISOString(), occupied: 120, vacant: 180 }
                ]
            }
        };
    }

    return {
        DAYS,
        NS,
        TYPES,
        BUILDINGS,
        EQ,
        LIBRARY_CAPACITY,
        esc,
        slotLabel,
        slotRangeLabel,
        slotKey,
        createDefaultLibrary,
        createEmptyState,
        normalizeState,
        findRoom,
        isLiveClass,
        hasRequiredEquipment,
        previewBooking,
        scoreRoomFit,
        getSlotBlockers,
        getMatchingFreeRooms,
        findAlternativeSlots,
        recommendRooms,
        findVacantRooms,
        findConflicts,
        computeUtilization,
        computeRoomOccupancy,
        findUnderutilizedBookings,
        computeSlotHeatmap,
        validateBackupPayload,
        createBackupPayload,
        getLibraryStatus,
        recordLibraryMovement,
        resetLibrary,
        generateTimetableCsv,
        getSampleDataset
    };
}));
