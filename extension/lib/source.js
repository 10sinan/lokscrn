// Looks at the live desktop right before it is locked: where the island (Damla's, or
// the plain panel clock) is, and a picture of the screen. Everything here is synchronous,
// so locking never waits.
import Clutter from 'gi://Clutter';
import Mtk from 'gi://Mtk';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

function find(actor, styleClass) {
    if (actor.has_style_class_name?.(styleClass))
        return actor;
    for (const child of actor.get_children()) {
        const hit = find(child, styleClass);
        if (hit)
            return hit;
    }
    return null;
}

function rectOf(actor) {
    const e = actor.get_transformed_extents();
    return {x: e.origin.x, y: e.origin.y, width: e.size.width, height: e.size.height};
}

const css = c => `rgba(${c.red}, ${c.green}, ${c.blue}, ${(c.alpha / 255).toFixed(3)})`;

const PLAIN = {background: 'rgba(0, 0, 0, 1)', border: 'rgba(255, 255, 255, 0.12)'};

/** Accent colour and language of Damla, which GNOME turns off while the screen is locked. {} without it. */
function damlaStyle() {
    try {
        const style = Main.extensionManager.lookup('damla@10sinan.github.io')?.stateObj?.lockScreenStyle?.();
        if (style?.version !== 1)
            return {};
        return {
            accent: /^#[0-9a-f]{6}$/i.test(style.accent) ? style.accent : null,
            language: /^[a-z]{2,3}$/.test(style.language) ? style.language : null,
        };
    } catch (e) {
        logError(e, "[lokscrn] cannot read Damla's style");
        return {};
    }
}

/** Damla's centre island as it is on screen right now: {rect, clock, hit, pill, clockActor}, or null. */
export function liveIsland() {
    const hit = Main.layoutManager.uiGroup.get_children()
        .find(a => a.mapped && a.has_style_class_name?.('di-hitbox-center'));
    const pill = hit && find(hit, 'di-island-center');
    if (!pill)
        return null;
    const clockActor = find(hit, 'di-clock');
    return {rect: rectOf(pill), clock: clockActor?.mapped ? rectOf(clockActor) : null, hit, pill, clockActor};
}

/**
 * Island to start from: {rect, clock, colors, actors to hide}. Never null.
 * With `follow` it keeps Damla's look: colours, accent and language.
 */
export function findIsland(follow = true) {
    const compact = Math.max(18, Main.panel.height - 4);
    const live = liveIsland();
    if (live) {
        const {rect, clock, hit, pill, clockActor} = live, node = pill.get_theme_node();
        return {
            rect, clock, clockActor,
            height: Math.min(compact, pill.height),
            actor: hit,
            colors: follow ? {background: css(node.get_background_color()), border: css(node.get_border_color(0))} : PLAIN,
            ...follow ? damlaStyle() : {},
        };
    }
    // no island: grow out of the panel clock
    const box = Main.panel.statusArea.dateMenu?.container;
    const m = Main.layoutManager.primaryMonitor;
    const r = box?.mapped && box.width > 0 ? rectOf(box) : {x: m.x + m.width / 2 - 50, y: m.y, width: 100, height: compact + 4};
    const label = box?.mapped ? Main.panel.statusArea.dateMenu._clockDisplay : null;
    return {
        rect: {x: r.x, y: r.y + 2, width: r.width, height: compact},
        height: compact,
        clock: label?.mapped ? rectOf(label) : null,
        clockActor: label,
        actor: box ?? null,
        colors: PLAIN,
        ...follow ? damlaStyle() : {},     // Damla may be on without its island on screen
    };
}

/** Run `paint` with some actors invisible; nothing reaches the screen in between. */
function without(actors, paint) {
    const saved = actors.filter(Boolean).map(a => [a, a.opacity]);
    try {
        for (const [a] of saved)
            a.opacity = 0;
        return paint();
    } finally {
        for (const [a, opacity] of saved)
            a.opacity = opacity;
    }
}

function paint(x, y, width, height) {
    const scale = Math.max(...Main.layoutManager.monitors.map(m => m.geometryScale ?? 1));
    return global.stage.paint_to_content(new Mtk.Rectangle({x, y, width, height}),
        scale, null, Clutter.PaintFlag.NO_CURSORS);
}

/**
 * Picture of the whole desktop without the island, plus the island with (still) and
 * without (face) its clock. `covers` are the dimming layers GNOME may already have put over the screen.
 */
export function capture(island, covers) {
    const {rect} = island;
    const box = {
        x: Math.floor(rect.x), y: Math.floor(rect.y),
        width: Math.ceil(rect.width), height: Math.ceil(rect.height),
    };
    const face = without([...covers, island.clockActor], () => paint(box.x, box.y, box.width, box.height));
    const still = without(covers, () => paint(box.x, box.y, box.width, box.height));
    const desktop = without([...covers, island.actor],
        () => paint(0, 0, global.stage.width, global.stage.height));
    return {desktop, face, still, faceBox: box};
}
