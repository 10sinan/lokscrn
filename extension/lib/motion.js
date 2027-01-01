// Pure numbers behind the animation: no GNOME imports, unit-tested in tests/.
//
// Progress values run from 0 (plain desktop) to 1 (locked):
//   reveal  blur spreading out of the island      clock  clock flying to the centre
//   shrink  island closing behind the clock       date   date appearing
//   row     content of the island appearing

export const LOCK_MS = 1500;
export const UNLOCK_MS = 820;

// Unlocking starts from a still picture, once GNOME draws without hiccups again
export const WAIT_MAX_MS = 1200;    // go anyway after this long
const QUIET_MS = 100;               // this long without a slow frame counts as settled
const SLOW_FRAME_MS = 40;

const clamp = p => Math.min(1, Math.max(0, p));
export const mix = (a, b, t) => a + (b - a) * t;
export const easeOut = p => 1 - (1 - clamp(p)) ** 3;
export function easeInOut(p) {
    p = clamp(p);
    return p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
}
/** Damped spring from 0 to 1; damping < 1 overshoots a little, always ends exactly at 1. */
export function spring(p, damping) {
    p = clamp(p);
    if (p === 0 || p === 1)
        return p;
    const w = 11, d = w * Math.sqrt(1 - damping * damping);
    return 1 - Math.exp(-damping * w * p) * (Math.cos(d * p) + damping * w / d * Math.sin(d * p));
}

/** State `t` ms into locking. A date outside the island waits for the clock to land. */
export function lockFrame(t, datePosition = 'island') {
    return {
        reveal: easeInOut(t / 700),
        clock: spring((t - 260) / 890, 0.8),
        shrink: easeInOut(t / 520),
        row: spring((t - 430) / 800, 0.86),
        date: datePosition === 'island' ? spring((t - 430) / 800, 0.86) : easeOut((t - 800) / 650),
        pulse: t > 0 && t < 300 ? Math.sin(Math.PI * t / 300) : 0,
    };
}

/** Feed it the time between frames, in ms; true once they have been coming regularly for a while. */
export function settleDetector() {
    let quiet = 0;
    return gap => {
        quiet = gap > SLOW_FRAME_MS ? 0 : quiet + gap;
        return quiet >= QUIET_MS;
    };
}

/** State at progress `p` (0..1) of unlocking. */
export function unlockFrame(p) {
    const back = 1 - easeInOut(p), text = 1 - easeOut(p * 2.2);
    return {reveal: back, clock: back, shrink: back, row: text, date: text};
}

/**
 * Where hours, colon and minutes are. `size` is the font size they are drawn at,
 * `widths` their widths at that size, `start` the small clock inside the island.
 */
export function clockLayout({size, widths, center, start, stack, progress, beside, besideWidth}) {
    const [h, c, m] = widths, total = h + c + m;
    const gap = size * 0.24;
    const half = mix(total / 2, Math.max(h, m) / 2, stack);
    const cx = center.x - beside * (besideWidth + gap) / 2;
    const across = [h / 2 - total / 2, h + c / 2 - total / 2, total / 2 - m / 2];
    const parts = across.map((x, i) => ({
        x: mix(start.x + x * start.scale, cx + x * (1 - stack), progress),
        y: mix(start.y, center.y + (i - 1) * 0.4 * size * stack, progress),
        scale: mix(start.scale, 1, progress),
        opacity: i === 1 ? 1 - stack * clamp(progress * 2) : 1,
    }));
    const below = center.y + size * (mix(0.36, 0.78, stack) + 0.3);
    return {parts, centerX: cx, left: cx - half, right: cx + half, gap, below};
}

/**
 * Island outline, kept inside `bounds`. `source` is the island (or panel clock) the animation starts
 * from, `rowWidth` the width of its content, of which `row` (0..1) is there. Without any only the dot is left.
 * `card` (0..1) opens it into the music card, `open` into the password field, which wins.
 */
export function islandRect({source, height, shrink, row, rowWidth, card = 0, cardSize, open, prompt, pulse, bounds}) {
    const u = height / 28;
    let w = mix(source.width, 40 * u, shrink) + 16 * u * pulse + row * (rowWidth - 6 * u);
    let h = mix(source.height, height, shrink);
    if (card) {
        w = mix(w, cardSize.width, card);
        h = mix(h, cardSize.height, card);
    }
    w = mix(w, prompt.width, open);
    h = mix(h, prompt.height, open);
    let x = source.x + source.width / 2 - w / 2, y = source.y;
    if (bounds) {
        x = Math.max(bounds.x, Math.min(x, bounds.x + bounds.width - w));
        y = Math.max(bounds.y, Math.min(y, bounds.y + bounds.height - h));
    }
    return {x, y, width: w, height: h};
}

const CLOCK_SHARE = {small: 100 / 720, medium: 150 / 720, large: 220 / 720};   // of the screen height

/** Font size in pixels; limited by the width too, for monitors standing upright. */
export function clockSize(name, {width, height}, beside) {
    return Math.round(Math.min(height * CLOCK_SHARE[name], width * (beside ? 0.2 : 0.3)));
}

/**
 * "15:38" or "3∶07 PM" (GNOME uses a ratio sign and direction marks) -> ['15', ':', '38'].
 * Any digits and separator will do; what cannot be split is shown whole.
 */
export function splitTime(text) {
    const plain = text.replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
    const m = plain.match(/(\p{Nd}+)\s*([^\p{Nd}\s])\s*(\p{Nd}+)/u);
    return m ? [m[1], m[2] === '∶' ? ':' : m[2], m[3]] : [plain, '', ''];
}

/**
 * Which digits are new, as {from, to}; null: none. It always reaches one of the ends, so that what
 * stays is one piece. With another number of digits everything is new.
 */
export function changedDigits(before, after) {
    if (before === after)
        return null;
    const a = [...before], b = [...after];
    if (a.length !== b.length)
        return {from: 0, to: Math.max(a.length, b.length)};
    const from = b.findIndex((digit, i) => digit !== a[i]);
    return {from, to: from ? b.length : b.findLastIndex((digit, i) => digit !== a[i]) + 1};
}

/** One thing takes the place of another: `y` is 0 in place, -1 gone upwards, 1 still to come from below. */
export function rollFrame(p) {
    const move = easeInOut(p);
    return {
        out: {y: move ? -move : 0, opacity: 1 - clamp(p * 1.5)},
        in: {y: 1 - move, opacity: clamp(p * 1.5 - 0.5)},
    };
}

/** "%A, %-d %B" -> "%-d %B" */
export function withoutWeekday(format) {
    return format.replace('%A', '').replace(/^[\s,،、]+|[\s,،、]+$/g, '');
}

// The password dots: one falls into the field, they all fall out of it, or run together into a check mark
export const DROP_MS = 260, SCATTER_MS = 600, MERGE_MS = 300;

/** A new dot: `y` is -1 where it starts and 0 in place, which it passes a little before it rests. */
export const dropFrame = p => ({y: spring(p, 0.5) - 1, opacity: clamp(p * 3)});

/**
 * Wrong password. The dot flies sideways by `dx` first and falls by `fall` afterwards, so that it is
 * beside the island, not across GNOME's message, by the time it is as low as that.
 */
export function scatterFrame(p, {dx, fall, hop}) {
    p = clamp(p);
    return {x: dx * easeOut(p * 1.8), y: fall * p * p - hop * 4 * p * (1 - p), opacity: 1 - clamp(p * 2 - 1)};
}

/** Right password: the dots gather and give way to the check mark, which grows into place. */
export function checkFrame(p) {
    return {
        gather: easeInOut(p / 0.55),
        dots: 1 - clamp((p - 0.3) / 0.25),
        check: clamp((p - 0.35) / 0.25),
        scale: 0.4 + 0.6 * spring((p - 0.35) / 0.65, 0.55),
    };
}

/** How much of the check mark is there while unlocking; `left` is how much of the blur is. */
export const checkLeft = left => clamp((left - 0.2) / 0.25);

/** And how much of the island's own content may be back: only once the check mark is gone. */
export const afterCheck = left => clamp((0.2 - left) / 0.15);

/**
 * Which of `count` equally wide characters are inside a field `width` wide, as [first, end), when
 * the text starts at `x0`: a long password is scrolled, and what is out of sight stays so.
 */
export function visibleDots(x0, advance, count, width) {
    const first = Math.max(0, Math.ceil(-x0 / advance - 0.5));
    return [first, Math.max(first, Math.min(count, Math.floor((width - x0) / advance - 0.5) + 1))];
}
