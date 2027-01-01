import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../extension/lib/motion.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`);

test('easing curves start at 0, end at 1 and clamp outside', () => {
    for (const f of [M.easeInOut, M.easeOut, p => M.spring(p, 0.8)]) {
        near(f(0), 0); assert.equal(f(1), 1); near(f(-1), 0); assert.equal(f(2), 1);
    }
});
test('lock: starts as the plain desktop, ends exactly locked', () => {
    const a = M.lockFrame(0), z = M.lockFrame(M.LOCK_MS);
    assert.deepEqual(a, {reveal: 0, clock: 0, shrink: 0, row: 0, date: 0, pulse: 0});
    assert.deepEqual(z, {reveal: 1, clock: 1, shrink: 1, row: 1, date: 1, pulse: 0});
});
test('lock: the clock never runs ahead of the blur', () => {
    // travel is measured on a 16:9 screen, blur radius reaches the far corner
    for (let t = 0; t <= M.LOCK_MS; t += 10) {
        const f = M.lockFrame(t), blur = f.reveal * 1140 - 170, clock = 18 + f.clock * 342;
        if (f.clock > 0.05)
            assert.ok(blur > clock, `at ${t} ms blur ${blur} clock ${clock}`);
    }
});
test('lock: a date next to the clock waits until the clock has nearly landed', () => {
    for (const where of ['below', 'beside']) {
        assert.equal(M.lockFrame(700, where).date, 0);
        assert.equal(M.lockFrame(M.LOCK_MS, where).date, 1);
    }
    assert.ok(M.lockFrame(700, 'island').date > 0);
});
test('unlock: date leaves first, everything ends at 0', () => {
    assert.deepEqual(M.unlockFrame(0), {reveal: 1, clock: 1, shrink: 1, row: 1, date: 1});
    const m = M.unlockFrame(0.46);
    assert.equal(m.date, 0); assert.ok(m.clock > 0.5);
    assert.deepEqual(M.unlockFrame(1), {reveal: 0, clock: 0, shrink: 0, row: 0, date: 0});
});
const base = {size: 200, widths: [240, 60, 240], center: {x: 960, y: 540}, start: {x: 960, y: 16, scale: 0.07}, stack: 0, progress: 1, beside: 0, besideWidth: 0};
test('clock layout: row is centred and in order', () => {
    const {parts} = M.clockLayout(base);
    near(parts[0].x, 960 - 150); near(parts[2].x, 960 + 150); near(parts[1].x, 960);
    assert.ok(parts.every(p => p.y === 540 && p.scale === 1 && p.opacity === 1));
});
test('clock layout: stacked puts hours over minutes and hides the colon', () => {
    const {parts} = M.clockLayout({...base, stack: 1});
    near(parts[0].x, 960); near(parts[2].x, 960);
    assert.ok(parts[0].y < 540 && parts[2].y > 540); assert.equal(parts[1].opacity, 0);
});
test('clock layout: progress 0 sits on the island clock', () => {
    const {parts} = M.clockLayout({...base, stack: 1, progress: 0});
    assert.ok(parts.every(p => p.y === 16 && p.scale === 0.07)); near(parts[1].x, 960); assert.equal(parts[1].opacity, 1);
});
test('clock layout: clock and a date beside it are centred together', () => {
    const {left, right, gap} = M.clockLayout({...base, beside: 1, besideWidth: 300});
    near((left + right + gap + 300) / 2, 960);
});
test('island: empty, with date and with password have the expected widths', () => {
    const b = {source: {x: 900, y: 2, width: 120, height: 28}, height: 28, rowWidth: 144, prompt: {width: 360, height: 90}};
    const at = o => M.islandRect({...b, shrink: 1, row: 0, open: 0, pulse: 0, ...o});
    assert.deepEqual(at({shrink: 0}), {x: 900, y: 2, width: 120, height: 28});
    assert.equal(at({}).width, 40); assert.equal(at({row: 1}).width, 40 + 130 + 8);
    const open = at({row: 1, open: 1}); assert.equal(open.width, 360); assert.equal(open.height, 90);
    near(open.x + open.width / 2, 960);
});
test('time text is split into hours and minutes', () => {
    assert.deepEqual(M.splitTime('15:38'), ['15', ':', '38']); assert.deepEqual(M.splitTime(' 3∶07 PM'), ['3', ':', '07']);
    assert.deepEqual(M.splitTime('\u200e15\u200e∶\u200e38'), ['15', ':', '38']);
    assert.deepEqual(M.splitTime('16.11'), ['16', '.', '11']);          // Finnish
    assert.deepEqual(M.splitTime('۱۶:۱۱'), ['۱۶', ':', '۱۱']);          // Persian
    assert.deepEqual(M.splitTime(' noon '), ['noon', '', '']);          // never an empty clock
});
test('the open island stays on the monitor', () => {
    const b = {height: 28, shrink: 1, row: 0, rowWidth: 144, open: 1, pulse: 0, prompt: {width: 360, height: 90}};
    const bounds = {x: 1000, y: 0, width: 1920, height: 1080};
    const at = source => M.islandRect({...b, source: {width: 100, height: 28, ...source}, bounds});
    assert.deepEqual(at({x: 1900, y: 1050}), {x: 1770, y: 990, width: 360, height: 90});   // panel at the bottom
    assert.equal(at({x: 1000, y: 2}).x, 1000); assert.equal(at({x: 2820, y: 2}).x, 2920 - 360);
});
test('the date format without its weekday', () => {
    assert.equal(M.withoutWeekday('%A %B %-d'), '%B %-d'); assert.equal(M.withoutWeekday('%A, %-d %B'), '%-d %B');
    assert.equal(M.withoutWeekday('%-d %B, %A'), '%-d %B');
});
test('the clock fits a portrait monitor', () => {
    assert.equal(M.clockSize('medium', {width: 1920, height: 1080}, false), 225);
    assert.ok(M.clockSize('large', {width: 1080, height: 1920}, false) * 2.85 < 1080);
    assert.ok(M.clockSize('large', {width: 1080, height: 1920}, true) * 4.6 < 1080);
});
test('unlocking waits until frames come regularly', () => {
    const feed = gaps => { const settled = M.settleDetector(); return gaps.map(g => settled(g)); };
    assert.deepEqual(feed([20, 20, 20, 20, 20]), [false, false, false, false, true]);
    assert.equal(feed([300, 20, 20, 250, 20, 20, 20]).includes(true), false);        // the pause starts over
    assert.equal(feed([300, 20, 250, ...Array(5).fill(20)]).at(-1), true);
    assert.equal(feed(Array(14).fill(7)).at(-1), false); assert.equal(feed(Array(15).fill(7)).at(-1), true);   // 144 Hz
});
test('the music card: from the row to the card to the password field, on the monitor', () => {
    const b = {source: {x: 900, y: 2, width: 120, height: 28}, height: 28, shrink: 1, row: 1, rowWidth: 144, pulse: 0,
        prompt: {width: 360, height: 90}, cardSize: {width: 320, height: 124}};
    const at = o => M.islandRect({...b, open: 0, card: 0, ...o});
    const {card, cardSize, ...plain} = {...b, card: 0, open: 0};
    assert.deepEqual(at({}), M.islandRect(plain));                  // without a card nothing changes
    assert.deepEqual(at({card: 1}), {x: 800, y: 2, width: 320, height: 124});
    assert.equal(at({card: 0.5}).height, 76);
    assert.deepEqual(at({card: 1, open: 1}), at({open: 1}));        // the password field wins
    const bounds = {x: 0, y: 0, width: 1000, height: 1080};
    assert.equal(at({card: 1, bounds}).x, 680);
});
test('a new minute: only the digits that changed roll', () => {
    assert.equal(M.changedDigits('38', '38'), null);
    assert.deepEqual(M.changedDigits('38', '39'), {from: 1, to: 2});
    assert.deepEqual(M.changedDigits('39', '40'), {from: 0, to: 2});
    assert.deepEqual(M.changedDigits('10', '20'), {from: 0, to: 1});      // another time zone
    assert.deepEqual(M.changedDigits('٣٨', '٣٩'), {from: 1, to: 2});
});
test('a new minute: from 9 to 10 everything rolls', () => {
    assert.deepEqual(M.changedDigits('9', '10'), {from: 0, to: 2});
    assert.deepEqual(M.changedDigits('12', '1'), {from: 0, to: 2});
});
test('rolling: the old one leaves upwards, the new one comes from below and ends in place', () => {
    assert.deepEqual(M.rollFrame(0), {out: {y: 0, opacity: 1}, in: {y: 1, opacity: 0}});
    assert.deepEqual(M.rollFrame(1), {out: {y: -1, opacity: 0}, in: {y: 0, opacity: 1}});
    for (let p = 0.05; p < 1; p += 0.05) {
        const f = M.rollFrame(p);
        assert.ok(f.out.y <= 0 && f.in.y >= 0);
        assert.ok(f.out.opacity + f.in.opacity <= 1.2, `too much of both at ${p}`);
    }
});
test('password dot: drops from above with a small bounce and ends in place', () => {
    assert.deepEqual(M.dropFrame(0), {y: -1, opacity: 0});
    assert.deepEqual(M.dropFrame(1), {y: 0, opacity: 1});
    const ys = Array.from({length: 101}, (_, i) => M.dropFrame(i / 100).y);
    assert.ok(Math.max(...ys) > 0.05 && Math.max(...ys) < 0.3, `bounce ${Math.max(...ys)}`);
});
test('wrong password: a dot is beside the island by the time it is as low as the message', () => {
    for (const path of [{dx: 60, fall: 130, hop: 10}, {dx: -320, fall: 220, hop: 30}]) {
        const margin = 8, gap = 16;     // it ends this far beyond the edge; the message starts this far below
        for (let i = 0; i <= 200; i++) {
            const f = M.scatterFrame(i / 200, path);
            if (f.y > gap && f.opacity > 0)
                assert.ok(Math.abs(f.x) >= Math.abs(path.dx) - margin, `${i / 200}: ${f.x} ${f.y}`);
        }
    }
});
test('wrong password: a dot starts in place, hops, falls and is gone at the end', () => {
    const path = {dx: 100, fall: 150, hop: 20};
    assert.deepEqual(M.scatterFrame(0, path), {x: 0, y: 0, opacity: 1});
    assert.ok(M.scatterFrame(0.15, path).y < 0);
    assert.deepEqual(M.scatterFrame(1, path), {x: 100, y: 150, opacity: 0});
});
test('right password: the dots run together before the check mark is there', () => {
    assert.deepEqual(M.checkFrame(0), {gather: 0, dots: 1, check: 0, scale: 0.4});
    assert.deepEqual(M.checkFrame(1), {gather: 1, dots: 0, check: 1, scale: 1});
    assert.ok(M.checkFrame(0.35).gather > 0.6);
    assert.equal(M.checkFrame(0.6).check, 1);
});
test('right password: the check mark stays well into unlocking', () => {
    // how long it is clearly there after the unlock animation has begun
    let seen = 0;
    while (M.checkLeft(M.unlockFrame(seen / M.UNLOCK_MS).reveal) > 0.9)
        seen += 10;
    assert.ok(seen >= 300, `${seen} ms`);
    assert.equal(M.checkLeft(M.unlockFrame(0.75).reveal), 0);
    for (let left = 0; left <= 1; left += 0.01)     // the island's content never shows through it
        assert.ok(!M.checkLeft(left) || !M.afterCheck(left), `${left}`);
    assert.equal(M.afterCheck(0), 1);
});
test('password dots: only those inside the field are drawn', () => {
    assert.deepEqual(M.visibleDots(2, 13, 5, 243), [0, 5]);
    const [first, end] = M.visibleDots(-554, 13, 61, 243);
    assert.ok(first > 0 && end === 61 && end - first <= 19, `${first} ${end}`);
    assert.deepEqual(M.visibleDots(2, 13, 500, 243), [0, 19]);
});
