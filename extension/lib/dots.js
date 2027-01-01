// Live password: the dots in GNOME's password field drop in one by one, fall out of the island when
// the password was wrong and run together into a check mark when it was right.
//
// We know only how many characters there are and where GNOME draws its masked dots, never what was
// typed, and we ask for no places while the password is visible. Our dots take the place of GNOME's,
// which turn see-through. In every doubtful case GNOME's are back at once.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import St from 'gi://St';

import * as M from './motion.js';
import {Glide} from './parts.js';

const LIVE = 'lokscrn-live';    // the class that makes GNOME's own dots see-through
const SIZE = 0.8;               // of the room one character takes
const ABOVE = 16;               // in 28ths of the island's height: where a dot may start above the text
const DROP = 12;                // and how far it falls
const MAX_DROPS = 6;            // at once; when a key is held down or something is pasted the rest just appear
const STALL_MS = 34;            // a frame later than this does not make the check mark skip ahead

export class LiveDots {
    /**
     * `prompt` is GNOME's, `pill` our island, which holds it, and `root` the scene, across which the dots
     * fall. `mayMove` says whether anything may be animated now.
     */
    constructor(parts) {
        this._ids = [];
        this._dots = new Map();     // place in the password -> dot; only for those inside the field
        this._safe(() => this._build(parts));
    }

    _build({prompt, pill, root, box, u, scale, speed, accent, settings, mayMove, onFrame}) {
        Object.assign(this, {_prompt: prompt, _pill: pill, _root: root, _box: box, _u: u, _speed: speed, _settings: settings,
            _mayMove: mayMove, _onFrame: onFrame});
        const entry = this._entry = prompt._passwordEntry;
        const text = this._text = entry.clutter_text;
        this._held = null;          // dots of a field that was just cleared: wrong password, or not
        this._answered = false;     // Enter, and nothing changed since
        this._merge = null;         // on the way to the check mark
        this._falling = new Glide(root, speed);
        this._fall = null;
        this._length = this._known = text.get_buffer().get_length();   // those that are there appear in place

        this._layer = new Clutter.Actor({name: 'lokscrnDots', clip_to_allocation: true});
        pill.add_child(this._layer);
        this._check = new St.Icon({
            name: 'lokscrnCheck', style_class: 'lokscrn-live-check', icon_name: 'object-select-symbolic',
            icon_size: Math.round(22 * u / scale), visible: false,
        });
        if (accent)
            this._check.style = `color: ${accent};`;
        this._check.set_pivot_point(0.5, 0.5);
        pill.add_child(this._check);

        const on = (object, signal, work) => this._ids.push([object, object.connect(signal, () => this._safe(work))]);
        on(text.get_buffer(), 'notify::length', () => this._changed());
        for (const [object, signal] of [
            [text, 'cursor-changed'], [text, 'notify::allocation'], [entry, 'notify::allocation'],
            [entry.get_parent(), 'notify::allocation'],
        ])
            on(object, signal, () => this._later());
        on(entry, 'notify::password-visible', () => this._sync());
        on(entry, 'notify::mapped', () => this._sync());
        on(Clutter.Settings.get_default(), 'notify::password-hint-time', () => this._sync());
        on(settings, 'changed::live-password', () => this._sync());
        on(prompt, 'next', () => (this._answered = true));
        on(prompt._userVerifier, 'verification-failed', () => this._scatter());
        on(prompt._userVerifier, 'verification-complete', () => this._arm());
        on(entry, 'destroy', () => this.destroy());
        this._sync();
    }

    _safe(work) {
        if (this._gone)
            return;
        try {
            work();
        } catch (e) {
            logError(e, '[lokscrn] live password');
            this.destroy();
        }
    }

    /** May our dots stand in for GNOME's? Not while anything else than its dots is to be seen. */
    get _ours() {
        return this._settings.get_boolean('live-password') && this._entry.mapped && !this._entry.password_visible &&
            !!this._text.get_password_char() && Clutter.Settings.get_default().password_hint_time <= 0;
    }

    _changed() {
        const length = this._text.get_buffer().get_length();
        if (length === this._length)
            return;
        if (length === 0 && this._answered && this._ours) {     // wrong, if GNOME says so next
            this._dropHeld();
            this._held = [...this._dots.values()];
            this._held.forEach(dot => dot.drop.finish());
            this._dots.clear();
        }
        this._answered = false;
        this._endMerge();
        this._known = Math.min(this._known, length);
        this._length = length;
        this._unscrolled = true;
        this._sync();
    }

    _sync() {
        const ours = this._ours;
        this._layer.visible = ours;
        if (!ours) {
            this._endMerge();
            this._known = this._length;     // whatever is typed unseen does not drop later
        }
        if (!ours || !this._length) {
            this._entry.remove_style_class_name(LIVE);
            this._removeDots();
        }
        this._later();
    }

    /** Places are asked for before the next redraw, when GNOME's field has taken the change in. */
    _later() {
        this._laterId ||= global.compositor.get_laters().add(Meta.LaterType.BEFORE_REDRAW, () => {
            this._laterId = 0;
            this._safe(() => {
                this._dropHeld();
                this._layout();
            });
            return GLib.SOURCE_REMOVE;
        });
    }

    /** Accepted and unlocking: from then on the dots belong to the check mark. */
    get _merging() {
        return !!this._merge && this._merge.last !== null;
    }

    _layout() {
        if (this._merging || !this._length || !this._ours)
            return;
        const t = this._text, n = this._length;
        const [, start] = t.position_to_coords(0), [, end] = t.position_to_coords(n);
        const advance = (end - start) / n;
        // Not laid out, or there is more than dots: an accent that waits for its letter. GNOME's will do.
        if (!(advance > 0) || !(t.width > 0) || t.get_layout().get_character_count() !== n) {
            this._entry.remove_style_class_name(LIVE);
            this._removeDots();
            return;
        }
        this._place();
        const [first, last] = M.visibleDots(start, advance, n, t.width);
        for (const [i, dot] of this._dots) {
            if (i >= first && i < last)
                continue;
            this._removeDot(dot);
            this._dots.delete(i);
        }
        const size = Math.round(advance * SIZE), y = Math.round(ABOVE * this._u + (t.height - size) / 2);
        let dropping = [...this._dots.values()].filter(dot => dot.drop.running).length;
        for (let i = first; i < last; i++) {
            let dot = this._dots.get(i);
            const fresh = !dot && i >= this._known;
            if (!dot) {
                dot = new St.Widget({style_class: 'lokscrn-live-dot'});
                dot.drop = new Glide(this._pill, this._speed);
                this._layer.add_child(dot);
                this._dots.set(i, dot);
            }
            dot.set_size(size, size);
            dot.set_position(Math.round(start + (i + 0.5) * advance - size / 2), y);
            if (fresh && dropping < MAX_DROPS && this._mayMove()) {
                dropping++;
                dot.drop.run(M.DROP_MS, p => this._safe(() => {
                    const f = M.dropFrame(p);
                    dot.translation_y = f.y * DROP * this._u;
                    dot.opacity = 255 * f.opacity;
                }));
            }
        }
        // Right after a change GNOME may not have scrolled a long password yet: what is still past
        // the edge has not been seen, and drops in when it gets there.
        this._known = this._unscrolled ? Math.max(this._known, last) : n;
        this._unscrolled = false;
        this._entry.add_style_class_name(LIVE);
    }

    /** Over the text of the field, which moves with the island. */
    _place() {
        const t = this._text;
        let x = this._box.x, y = this._box.y;
        for (let actor = t; actor && actor !== this._box; actor = actor.get_parent()) {
            const allocation = actor.get_allocation_box();
            x += allocation.x1 + actor.translation_x;
            y += allocation.y1;
        }
        const above = ABOVE * this._u;
        this._layer.set_position(Math.round(x), Math.round(y - above));
        this._layer.set_size(Math.round(t.width), Math.round(t.height + 2 * above));
    }

    /**
     * Called whenever the scene draws: `open` is how far the password field is, `left` how much of
     * the blur, `width` and `height` are the island's.
     */
    place({open, left, width, height}) {
        this._left = left;
        this._safe(() => {
            if (!this._layer.visible)
                return;
            this._place();
            if (this._merging)
                this._drawMerge(width, height);
            else
                this._layer.opacity = 255 * Math.min(1, Math.max(0, open * 2 - 1));
        });
    }

    // ---- wrong ----

    /** GNOME has cleared the field just before: what was in it falls, beside the island and gone. */
    _scatter() {
        const held = this._held?.sort((a, b) => a.x - b.x);
        this._held = null;
        if (!held)          // for instance a finger that was not recognized: the field keeps its text
            return;
        this._falling.finish();
        if (!this._mayMove()) {
            held.forEach(dot => dot.destroy());
            return;
        }
        const u = this._u, layer = this._layer, pill = this._pill;
        const fall = this._fall = new Clutter.Actor({name: 'lokscrnFall'});
        this._root.add_child(fall);
        const paths = held.map((dot, i) => {
            const x = pill.x + layer.x + dot.x, y = pill.y + layer.y + dot.y;
            const fromMiddle = x + dot.width / 2 - (pill.x + pill.width / 2);
            // one half to each side, also when a short password is all on the left of the field
            const side = i < held.length / 2 ? -1 : 1;
            const beside = pill.width / 2 - side * fromMiddle + (8 + Math.random() * 90) * u;
            layer.remove_child(dot);
            fall.add_child(dot);
            dot.set_position(x, y);
            return {
                dot, x, y, path: {
                    dx: side * beside,
                    fall: (130 + Math.random() * 60) * u, hop: (10 + Math.random() * 16) * u,
                },
            };
        });
        // gone within 700 ms however slow the animations are set
        this._falling.run(Math.min(M.SCATTER_MS, 650 * this._speed), p => this._safe(() => {
            for (const {dot, x, y, path} of paths) {
                const f = M.scatterFrame(p, path);
                dot.set_position(x + f.x, y + f.y);
                dot.opacity = 255 * f.opacity;
            }
            if (p >= 1) {
                this._fall?.destroy();
                this._fall = null;
            }
        }));
    }

    // ---- right ----

    /**
     * The password was accepted. Nothing moves yet: the frames of the unlock animation drive it,
     * so that it takes no time of its own and nothing waits for it.
     */
    _arm() {
        if (this._answered && this._dots.size && this._ours && this._mayMove())  // not after a fingerprint
            this._merge = {time: 0, last: null, progress: 0};
    }

    /** One frame of unlocking; true if there is something to draw. */
    advance() {
        const merge = this._merge;
        if (!merge)
            return false;
        this._safe(() => {
            const now = GLib.get_monotonic_time() / 1000;
            if (merge.last === null) {
                this._dots.forEach(dot => {
                    dot.drop.finish();
                    dot.from = {x: dot.x, y: dot.y};
                });
                this._layer.clip_to_allocation = false;
                this._layer.opacity = 255;
                this._check.show();
            } else {
                const ms = M.MERGE_MS / this._speed * St.Settings.get().slow_down_factor;
                merge.progress = Math.min(1, merge.progress + Math.min(now - merge.last, STALL_MS) / ms);
            }
            merge.last = now;
        });
        return true;
    }

    _drawMerge(width, height) {
        const f = M.checkFrame(this._merge.progress), left = M.checkLeft(this._left);
        const layer = this._layer;
        for (const dot of this._dots.values()) {
            dot.set_position(
                M.mix(dot.from.x, width / 2 - layer.x - dot.width / 2, f.gather),
                M.mix(dot.from.y, height / 2 - layer.y - dot.height / 2, f.gather));
            dot.opacity = 255 * f.dots * left;
        }
        const [, , w, h] = this._check.get_preferred_size();
        this._check.set_position(Math.round((width - w) / 2), Math.round((height - h) / 2));
        this._check.opacity = 255 * f.check * left;
        this._check.set_scale(f.scale, f.scale);
    }

    /** 0..1: how far the field has given way to the check mark. */
    get taken() {
        return this._merge ? M.easeOut(this._merge.progress / 0.4) : 0;
    }

    /** 0..1: how much the closed island's content has to stay away, so as not to show through it. */
    get covering() {
        return this._merging ? 1 - M.afterCheck(this._left) : 0;
    }

    _endMerge() {
        if (!this._merge)
            return;
        this._merge = null;
        this._layer.clip_to_allocation = true;
        this._check.hide();
        this._removeDots();
        this._onFrame();
    }

    // ---- end ----

    _removeDot(dot) {
        dot.drop.stop();
        dot.destroy();
    }

    _removeDots() {
        this._dots.forEach(dot => this._removeDot(dot));
        this._dots.clear();
    }

    _dropHeld() {
        this._held?.forEach(dot => dot.destroy());
        this._held = null;
    }

    get _details() {
        return [this._falling, ...[...this._dots.values()].map(dot => dot.drop)];
    }

    /** What is falling jumps to its end. The check mark is part of unlocking and goes on with that. */
    finish() {
        this._safe(() => this._details.forEach(glide => glide.finish()));
    }

    /** Let go of everything without touching an actor: they are going away. */
    stop() {
        if (this._gone)
            return;
        this._gone = true;
        if (this._laterId)
            global.compositor.get_laters().remove(this._laterId);
        this._laterId = 0;
        for (const [object, id] of this._ids) {
            try {
                object.disconnect(id);
            } catch (e) {
                logError(e, '[lokscrn] live password');
            }
        }
        this._ids = [];
        this._falling?.stop();
        this._dots.forEach(dot => dot.drop.stop());
        this._merge = this._held = null;
    }

    /** Give GNOME's own dots back. */
    destroy() {
        if (this._gone)
            return;
        try {
            this._entry?.remove_style_class_name(LIVE);
            const held = this._held;
            this.stop();
            held?.forEach(dot => dot.destroy());
            this._removeDots();
            this._layer?.destroy();
            this._check?.destroy();
            this._fall?.destroy();
            this._fall = null;
        } catch (e) {
            logError(e, '[lokscrn] live password');
        }
    }
}
