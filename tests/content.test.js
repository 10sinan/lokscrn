import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../extension/lib/content.js';

test('notifications: newest apps first, three icons, all counted', () => {
    const s = (icon, count, time) => ({icon, count, time});
    assert.equal(C.summarize([]), null); assert.equal(C.summarize([s('a', 0, 9)]), null);
    assert.deepEqual(C.summarize([s('a', 2, 1), s('b', 1, 4), s('c', 0, 9), s('d', 1, 3), s('e', 5, 2)]), {icons: ['b', 'd', 'e'], count: 9});
});
test('player: the playing one, a pause keeps it, an old pause never shows', () => {
    const a = {status: 'Paused'}, b = {status: 'Playing'}, c = {status: 'Playing'}, off = {status: 'Stopped'};
    assert.equal(C.pickPlayer([a], null), null);
    assert.equal(C.pickPlayer([a, b, c], null), b); assert.equal(C.pickPlayer([a, b, c], c), c);
    assert.equal(C.pickPlayer([a], a), a); assert.equal(C.pickPlayer([a, b], a), b);
    assert.equal(C.pickPlayer([off], off), null); assert.equal(C.pickPlayer([], a), null);
});
test('battery: low only while it is running down, GNOME\'s icon names', () => {
    const v = (state, percent, present = true) => C.batteryView({present, state, percent});
    assert.equal(v(2, 50, false), null); assert.equal(v(0, 50), null);
    assert.deepEqual(v(2, 18), {percent: 18, plugged: false, low: true, icon: 'battery-level-10-symbolic'});
    assert.equal(v(2, 20).low, true); assert.equal(v(2, 21).low, false); assert.equal(v(1, 5).low, false);
    assert.equal(v(1, 64).icon, 'battery-level-60-charging-symbolic');
    for (const full of [v(4, 97), v(1, 100)]) assert.equal(full.icon, 'battery-level-100-charged-symbolic');
    assert.equal(C.chargerMoved(v(2, 64), v(1, 64)), true); assert.equal(C.chargerMoved(v(1, 64), v(2, 64)), true);
    assert.equal(C.chargerMoved(v(1, 99), v(4, 100)), false); assert.equal(C.chargerMoved(null, v(1, 64)), false);
});
test('the middle shows one thing: charger, then music, then the date', () => {
    const on = o => C.slots({news: null, battery: null, music: null, charger: false, dateInIsland: true, ...o});
    const middle = s => ['date', 'music', 'power'].filter(k => s[k]).join();
    assert.equal(middle(on({})), 'date'); assert.equal(middle(on({music: {}})), 'music'); assert.equal(middle(on({music: {}, charger: true})), 'power');
    assert.equal(on({}).below, 0); assert.equal(on({charger: true}).below, 0); assert.equal(on({music: {}, charger: true}).below, 1);
    assert.equal(on({music: {}, dateInIsland: false}).below, 0);
    assert.equal(on({battery: {low: true}}).low, 1); assert.equal(on({battery: {low: true}, charger: true}).low, 0);
});
test('row: width follows what is there, without jumps', () => {
    const w = {news: 40, low: 50, date: 140, music: 200, power: 60}, none = {news: 0, low: 0, date: 0, music: 0, power: 0};
    assert.deepEqual(C.rowLayout({...none, date: 1}, w, 10), {x: {news: 0, low: 0, date: 0, music: -30, power: 40}, width: 140});
    const all = C.rowLayout({...none, news: 1, low: 1, music: 1}, w, 10);
    assert.equal(all.x.low, 50); assert.equal(all.x.music, 110); assert.equal(all.width, 310);
    assert.equal(C.rowLayout({...none, date: 0.5, music: 0.5}, w, 10).width, 170);
    assert.equal(C.fade(0.5), 0); assert.equal(C.fade(1), 1);
});
test('times of a song: minutes, hours, nothing odd', () => {
    assert.equal(C.formatTime(0), '0:00'); assert.equal(C.formatTime(72.9e6), '1:12'); assert.equal(C.formatTime(225e6), '3:45');
    assert.equal(C.formatTime(3723e6), '1:02:03');
});
test('progress: only when both numbers make sense', () => {
    assert.deepEqual(C.progress(72e6, 288e6), {share: 0.25, elapsed: '1:12', total: '4:48'});
    assert.equal(C.progress(400e6, 200e6).share, 1); assert.equal(C.progress(-5, 200e6).share, 0);
    for (const length of [0, -1, NaN, Infinity, undefined, null, 'x']) assert.equal(C.progress(5, length), null);
    for (const position of [NaN, Infinity, undefined, null]) assert.equal(C.progress(position, 200e6), null);
    assert.equal(C.progress(1, 9223372036854775807), null);         // "endless", as some radio streams put it
});
// a picture as rows of RGB pixels, from [colour, how many]
const picture = (...parts) => {
    const pixels = parts.flatMap(([rgb, n]) => Array(n).fill(rgb));
    return [Uint8Array.from(pixels.flat()), pixels.length, 1, pixels.length * 3, 3];
};
const near = (hue, degrees) => assert.ok(hue !== null && Math.abs((hue * 360 - degrees + 540) % 360 - 180) < 8, `${hue && hue * 360}, not ${degrees}`);
test('cover colour: grey, black and white give none', () => {
    for (const rgb of [[128, 128, 128], [0, 0, 0], [255, 255, 255], [30, 5, 5], [240, 232, 215]])
        assert.equal(C.mainColour(...picture([rgb, 100])), null, `${rgb}`);
});
test('cover colour: the strongest hue wins', () => {
    near(C.mainColour(...picture([[230, 40, 40], 30], [[40, 80, 230], 70])), 227);
    near(C.mainColour(...picture([[250, 220, 30], 60], [[40, 60, 90], 40])), 52);
    // a red that lies on both sides of 0 degrees counts as one
    near(C.mainColour(...picture([[220, 30, 50], 30], [[220, 50, 30], 30], [[30, 200, 60], 40])), 0);
});
test('cover colour: a small accent on a dark cover counts, a speck does not', () => {
    near(C.mainColour(...picture([[20, 20, 22], 95], [[240, 120, 30], 5])), 26);
    assert.equal(C.mainColour(...picture([[20, 20, 22], 995], [[240, 120, 30], 5])), null);
});
test('cover colour: four channels and padded rows', () => {
    const bytes = Uint8Array.from([0, 200, 0, 255, 0, 200, 0, 255, 9, 9, 0, 200, 0, 255, 0, 200, 0, 255, 9, 9]);
    near(C.mainColour(bytes, 2, 2, 10, 4), 120);
});
