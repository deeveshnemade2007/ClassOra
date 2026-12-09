import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../public/js/engine.js');

test('esc escapes HTML special characters to prevent XSS', () => {
    const raw = `<script>alert("x&'1'")</script>`;
    const safe = E.esc(raw);
    assert.equal(safe, '&lt;script&gt;alert(&quot;x&amp;&#39;1&#39;&quot;)&lt;/script&gt;');
});

test('recommendRooms blocks faculty or division double-booking and suggests alternative slots', () => {
    const state = E.normalizeState({
        rooms: [
            { id: 'r1', name: 'A-101', building: 'A', cap: 40, type: 'Classroom', eq: ['Projector'] },
            { id: 'r2', name: 'A-102', building: 'A', cap: 60, type: 'Classroom', eq: ['Projector'] }
        ],
        cls: [
            { id: 'c1', subject: 'Math', division: 'CS-A', faculty: 'FAC-1', students: 35, day: 0, slot: 0, type: 'Classroom', eq: ['Projector'], roomId: 'r1' }
        ]
    });

    const blocked = E.recommendRooms(state, {
        subject: 'Physics',
        division: 'CS-B',
        faculty: 'FAC-1',
        students: 30,
        day: 0,
        slot: 0,
        type: 'Classroom',
        eq: ['Projector']
    });

    assert.equal(blocked.recommendations.length, 0);
    assert.match(blocked.blockedReason, /Faculty FAC-1 is already teaching Math/);
    assert.ok(blocked.alternatives.length > 0);
    assert.notEqual(`${blocked.alternatives[0].day}-${blocked.alternatives[0].slot}`, '0-0');
});

test('recommendRooms prefers tightest capacity fit and exact equipment match', () => {
    const state = E.normalizeState({
        rooms: [
            { id: 'r1', name: 'A-101', building: 'A', cap: 45, type: 'Classroom', eq: ['Projector'] },
            { id: 'r2', name: 'A-102', building: 'A', cap: 45, type: 'Classroom', eq: ['Projector', 'Smart Board', 'Audio System'] },
            { id: 'r3', name: 'A-201', building: 'A', cap: 90, type: 'Classroom', eq: ['Projector'] }
        ],
        cls: []
    });

    const result = E.recommendRooms(state, {
        subject: 'Algorithms',
        division: 'CS-A',
        faculty: 'FAC-2',
        students: 40,
        day: 1,
        slot: 2,
        type: 'Classroom',
        eq: ['Projector']
    });

    assert.equal(result.blockedReason, null);
    assert.equal(result.recommendations[0].room.id, 'r1');
    assert.equal(result.recommendations[1].room.id, 'r2');
    assert.equal(result.recommendations[2].room.id, 'r3');
});

test('previewBooking checks capacity, room type, equipment, and live clashes', () => {
    const state = E.normalizeState({
        rooms: [
            { id: 'r1', name: 'B-101', building: 'B', cap: 30, type: 'Laboratory', eq: ['Computers'] }
        ],
        cls: [
            { id: 'c1', subject: 'OS Lab', division: 'CS-A', faculty: 'FAC-9', students: 28, day: 2, slot: 3, type: 'Laboratory', eq: ['Computers'], roomId: 'r1' }
        ]
    });

    const issues = E.previewBooking(state, {
        subject: 'Physics',
        division: 'CS-A',
        faculty: 'FAC-9',
        students: 45,
        day: 2,
        slot: 3,
        type: 'Classroom',
        eq: ['Projector'],
        roomId: 'r1'
    });

    assert.ok(issues.some(m => m.includes('Needs 45 seats')));
    assert.ok(issues.some(m => m.includes('Needs a Classroom')));
    assert.ok(issues.some(m => m.includes('Missing equipment: Projector')));
    assert.ok(issues.some(m => m.includes('Room already booked')));
    assert.ok(issues.some(m => m.includes('Faculty already teaching')));
    assert.ok(issues.some(m => m.includes('Division already has')));
});

test('computeUtilization distinguishes room IDs without key collision and skips cancelled classes', () => {
    const state = E.normalizeState({
        rooms: [
            { id: '1', name: 'R1', building: 'A', cap: 40, type: 'Classroom', eq: [] },
            { id: '11', name: 'R11', building: 'A', cap: 40, type: 'Classroom', eq: [] }
        ],
        cls: [
            { id: 'c1', subject: 'S1', division: 'D1', faculty: 'F1', students: 20, day: 1, slot: 2, type: 'Classroom', eq: [], roomId: '1' },
            { id: 'c2', subject: 'S2', division: 'D2', faculty: 'F2', students: 20, day: 0, slot: 1, type: 'Classroom', eq: [], roomId: '11' },
            { id: 'c3', subject: 'S3', division: 'D3', faculty: 'F3', students: 20, day: 2, slot: 2, type: 'Classroom', eq: [], roomId: '1' }
        ],
        cancelled: ['c3']
    });

    // 2 rooms * 6 days * 8 slots = 96 slots; 2 live classes -> round(200/96) = 2%
    assert.equal(E.computeUtilization(state, state.rooms), 2);
});

test('findUnderutilizedBookings respects equipment requirements and skips conflicting rooms', () => {
    const state = E.normalizeState({
        rooms: [
            { id: 'big', name: 'Hall', building: 'A', cap: 100, type: 'Classroom', eq: ['Projector'] },
            { id: 'smallNoProj', name: 'Small-NoP', building: 'A', cap: 35, type: 'Classroom', eq: [] },
            { id: 'smallOk', name: 'Small-OK', building: 'A', cap: 40, type: 'Classroom', eq: ['Projector'] }
        ],
        cls: [
            { id: 'c1', subject: 'Seminar', division: 'CS-A', faculty: 'F1', students: 30, day: 0, slot: 0, type: 'Classroom', eq: ['Projector'], roomId: 'big' }
        ]
    });

    const under = E.findUnderutilizedBookings(state, 0.4);
    assert.equal(under.length, 1);
    assert.equal(under[0].suggestedRoom.id, 'smallOk');
});

test('backup export and validation round-trips v1 payloads and rejects invalid data', () => {
    const sample = E.normalizeState(E.getSampleDataset());
    const payload = E.createBackupPayload(sample);
    const restored = E.validateBackupPayload(payload);

    assert.equal(restored.rooms.length, sample.rooms.length);
    assert.equal(restored.cls.length, sample.cls.length);
    assert.equal(restored.req.length, sample.req.length);

    assert.throws(() => E.validateBackupPayload({ application: 'Other', version: 1, data: {} }), /not a supported ClassOra backup/);
    assert.throws(() => E.validateBackupPayload({
        application: 'ClassOra',
        version: 1,
        data: { rooms: [{ id: '1', name: '', building: 'A', cap: -5, type: 'Classroom' }], classes: [], cancelled: [], requests: [] }
    }), /invalid classroom or timetable records/);
});

test('generateTimetableCsv neutralizes spreadsheet formula prefixes', () => {
    const state = E.normalizeState({
        rooms: [{ id: 'r1', name: 'A-101', building: 'A', cap: 40, type: 'Classroom', eq: [] }],
        cls: [{ id: 'c1', subject: '=HYPERLINK("bad")', division: 'CS-A', faculty: 'F1', students: 20, day: 0, slot: 0, type: 'Classroom', eq: [], roomId: 'r1' }]
    });

    const csv = E.generateTimetableCsv(state, state.cls);
    assert.match(csv, /"'=HYPERLINK\(""bad""\)"/);
});


test('BUILDINGS includes A-Wing, B-Wing, C-Wing and sample dataset uses them', () => {
    assert.deepEqual(E.BUILDINGS, ['A-Wing', 'B-Wing', 'C-Wing']);
    const sample = E.getSampleDataset();
    const usedBuildings = new Set(sample.rooms.map(r => r.building));
    assert.ok(usedBuildings.has('A-Wing'));
    assert.ok(usedBuildings.has('B-Wing'));
    assert.ok(usedBuildings.has('C-Wing'));
});

test('library occupancy tracks student entry and exit within 300-seat capacity', () => {
    assert.equal(E.LIBRARY_CAPACITY, 300);
    const state = E.createEmptyState();

    const initial = E.getLibraryStatus(state);
    assert.equal(initial.capacity, 300);
    assert.equal(initial.occupied, 0);
    assert.equal(initial.vacant, 300);

    const enter1 = E.recordLibraryMovement(state, 'enter', 125, 'CS Batch');
    assert.equal(enter1.ok, true);
    assert.equal(enter1.status.occupied, 125);
    assert.equal(enter1.status.vacant, 175);

    const overCap = E.recordLibraryMovement(state, 'enter', 200, 'Overflow');
    assert.equal(overCap.ok, false);
    assert.match(overCap.error, /175 vacant seats remaining/);
    assert.equal(E.getLibraryStatus(state).occupied, 125);

    const exit1 = E.recordLibraryMovement(state, 'exit', 25, 'CS Batch');
    assert.equal(exit1.ok, true);
    assert.equal(exit1.status.occupied, 100);
    assert.equal(exit1.status.vacant, 200);

    const underZero = E.recordLibraryMovement(state, 'exit', 150);
    assert.equal(underZero.ok, false);
    assert.match(underZero.error, /only 100 currently occupied/);

    const reset = E.resetLibrary(state);
    assert.equal(reset.occupied, 0);
    assert.equal(reset.vacant, 300);
    assert.equal(reset.log.length, 0);
});

test('backup payload preserves library occupancy and handles legacy backups without library', () => {
    const state = E.createEmptyState();
    E.recordLibraryMovement(state, 'enter', 42, 'Morning Readers');

    const payload = E.createBackupPayload(state);
    const restored = E.validateBackupPayload(payload);
    assert.equal(restored.library.occupied, 42);
    assert.equal(restored.library.log.length, 1);

    delete payload.data.library;
    const legacyRestored = E.validateBackupPayload(payload);
    assert.equal(legacyRestored.library.capacity, 300);
    assert.equal(legacyRestored.library.occupied, 0);
});
