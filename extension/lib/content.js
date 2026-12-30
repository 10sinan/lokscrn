// Decides what the island shows while locked. No GNOME imports, unit-tested in tests/.

export const LOW_PERCENT = 20;
export const MAX_APPS = 3;

// UPower's Device.State
const CHARGING = 1, DISCHARGING = 2, FULL = 4, PENDING_CHARGE = 5;
const plugged = state => [CHARGING, FULL, PENDING_CHARGE].includes(state);

/** Newest apps first, at most three icons, and how many notifications there are in all. null: none. */
export function summarize(sources) {
    const waiting = sources.filter(s => s.count > 0).sort((a, b) => b.time - a.time);
    if (!waiting.length)
        return null;
    return {icons: waiting.slice(0, MAX_APPS).map(s => s.icon), count: waiting.reduce((n, s) => n + s.count, 0)};
}

/**
 * The player to show: one that plays, the current one first. One that was paused while it was
 * shown stays, so that it can be resumed; one that was paused all along never appears.
 */
export function pickPlayer(players, current) {
    const playing = players.filter(p => p.status === 'Playing');
    if (playing.length)
        return playing.includes(current) ? current : playing[0];
    return players.includes(current) && current.status === 'Paused' ? current : null;
}

/** Reading of the battery -> what to show; null without one. */
export function batteryView({present, state, percent}) {
    if (!present || !state)
        return null;
    const level = Math.max(0, Math.min(100, Math.floor(percent / 10) * 10));
    const full = state === FULL || (state === CHARGING && level === 100);
    return {
        percent: Math.round(percent), plugged: plugged(state),
        low: state === DISCHARGING && percent <= LOW_PERCENT,
        icon: full ? 'battery-level-100-charged-symbolic' : `battery-level-${level}${state === CHARGING ? '-charging' : ''}-symbolic`,
    };
}

/** True when the charger has just been plugged in or pulled out. */
export function chargerMoved(before, now) {
    return !!before && !!now && before.plugged !== now.plugged;
}

/**
 * Which slots are filled (0 or 1). Badges stand on the left; the middle shows one thing only.
 * `below`: music has pushed the date out of the island.
 */
export function slots({news, battery, music, charger, dateInIsland}) {
    const main = charger ? 'power' : music ? 'music' : 'date';
    return {
        news: news ? 1 : 0, low: battery?.low && !charger ? 1 : 0,
        date: main === 'date' ? 1 : 0, music: main === 'music' ? 1 : 0, power: main === 'power' ? 1 : 0,
        below: music && dateInIsland ? 1 : 0,
    };
}

/**
 * Places the slots next to each other. `on` says how much of each is there (0..1), so a slot that
 * comes or goes pushes the others smoothly. Those in the middle share one place.
 */
export function rowLayout(on, widths, gap) {
    const x = {};
    let at = 0;
    for (const badge of ['news', 'low']) {
        x[badge] = at;
        at += on[badge] * (widths[badge] + gap);
    }
    const main = ['date', 'music', 'power'].reduce((sum, name) => sum + on[name] * widths[name], 0);
    for (const name of ['date', 'music', 'power'])
        x[name] = at + (main - widths[name]) / 2;
    return {x, width: at + main};
}

/** Fades in during the second half, so that two things never lie on top of each other. */
export const fade = on => Math.min(1, Math.max(0, on * 2 - 1));

const DAY = 24 * 3600 * 1e6;

/** Microseconds, as players count, -> "1:12" or "1:02:03" */
export function formatTime(us) {
    const s = Math.floor(us / 1e6), two = n => String(n).padStart(2, '0');
    const [hours, minutes, seconds] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
    return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** How far the song is; null if the player does not know, as with radio (some then report an absurd length). */
export function progress(position, length) {
    if (!Number.isFinite(position) || !Number.isFinite(length) || length <= 0 || length > 10 * DAY)
        return null;
    const at = Math.max(0, Math.min(position, length));
    return {share: at / length, elapsed: formatTime(at), total: formatTime(length)};
}
