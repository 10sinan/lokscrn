// The music card: what the island opens into while the pointer is on it and a song is shown.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {Cover, IconChange, TextChange} from './change.js';
import {fade, progress} from './content.js';
import {easeInOut, easeOut, mix} from './motion.js';
import {Glide, islandIcon, mediaButton, playIcon} from './parts.js';

const OPEN_MS = 280, SEEK_MS = 320;
const ASK_MS = 1000;        // how often a playing song is asked how far it is
const BETWEEN_MS = 800;     // some players stop for a moment on the way to the next song
const SEEK_PX = 3;          // the line glides if it has further to go than this

// in 28ths of the island's height
const WIDTH = 320, HEIGHT = 124, PAD = 14, COVER = 48, TIME = 48;
const LINE = {y: 78, height: 3}, BUTTONS = {y: 90, width: 38, height: 26, step: 46};

export class MusicCard {
    /**
     * `room` is the widest it may be, in pixels; `host` an actor that is on screen all the time.
     * `mayMove` says whether small changes may be animated now.
     */
    constructor({host, u, scale, room, speed, accent, mayMove, onFrame}) {
        this._u = u;
        this._mayMove = mayMove;
        this._onFrame = onFrame;
        this._room = room;
        this.size = {width: 0, height: Math.round(HEIGHT * u)};
        this.progress = 0;          // 0 closed, 1 open
        this._wanted = false;       // open, or on its way there
        this._music = this._position = null;

        this.actor = new Clutter.Actor({name: 'lokscrnCard', reactive: true, visible: false});
        this._opening = new Glide(host, speed);
        // a click that misses a button must not open the password field
        this.actor.add_action(new Clutter.ClickGesture());

        this._texts = new Clutter.Actor();
        this.actor.add_child(this._texts);
        this._title = this._label('lokscrn-island-text');
        this._artists = this._label('lokscrn-card-small');
        this._elapsed = this._label('lokscrn-card-small lokscrn-card-time');
        this._total = this._label('lokscrn-card-small lokscrn-card-time');
        this._titleChange = new TextChange(this._title, {host, speed});
        this._artistsChange = new TextChange(this._artists, {host, speed});
        this._seeking = new Glide(host, speed);
        this._filled = null;        // how long the line is, in pixels; null: not shown
        this._line = new St.Widget({style_class: 'lokscrn-line'});
        this._fill = new St.Widget({style_class: 'lokscrn-line-fill'});
        if (accent)
            this._fill.style = `background-color: ${accent};`;
        this._texts.add_child(this._line);
        this._texts.add_child(this._fill);

        const button = (name, icon, onClick) => {
            const made = mediaButton({
                name, width: BUTTONS.width * u, onClick,
                icon: islandIcon({u, scale, size: 17}),
            });
            made.child.icon_name = icon;
            made.height = Math.round(BUTTONS.height * u);
            this._texts.add_child(made);
            return made;
        };
        this._previous = button('lokscrnPrevious', 'media-skip-backward-symbolic', () => this._music?.previous());
        this._toggle = button('lokscrnToggle', playIcon(true), () => this._music?.toggle());
        this._toggleChange = new IconChange(this._toggle.child, {host, speed});
        this._next = button('lokscrnNext', 'media-skip-forward-symbolic', () => this._music?.next());

        this._cover = new Cover({host, u, scale, size: COVER, speed});
        this.actor.add_child(this._cover.actor);
        this._resize(0);
    }

    /**
     * At least as wide as the closed island, or it would shrink away from a pointer near its end.
     * Fixed while it is open, whatever the song: the buttons stay under the pointer.
     */
    _resize(closedWidth) {
        const u = this._u;
        this.size.width = Math.round(Math.min(this._room, Math.max(WIDTH * u, closedWidth)));
        this.actor.set(this.size);
        this._texts.set(this.size);
        [this._previous, this._toggle, this._next].forEach((button, i) => button.set_position(
            Math.round(this.size.width / 2 + ((i - 1) * BUTTONS.step - BUTTONS.width / 2) * u), Math.round(BUTTONS.y * u)));
    }

    _label(styleClass) {
        const label = new St.Label({style_class: styleClass});
        label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this._texts.add_child(label);
        return label;
    }

    get wanted() {
        return this._wanted;
    }

    /** `music` and `between` as in status.js. */
    update({music, between}) {
        if (!music) {
            if (!between || !this._wanted)
                this.close();
            else
                this._betweenId ||= this._after(BETWEEN_MS, () => {
                    this._betweenId = 0;
                    this.close();
                });
            return;
        }
        this._betweenId = this._cancel(this._betweenId);
        if (music.track !== this._music?.track)
            this._position = null;
        this._music = music;
        const move = this.progress > 0 && this._mayMove();
        this._cover.set(music.cover, move);
        this._titleChange.set(music.title, move);
        this._artistsChange.set(music.artists, move);
        this._toggleChange.set(playIcon(music.playing), move);
        for (const [button, on] of [[this._previous, music.canPrevious], [this._next, music.canNext]]) {
            button.reactive = on;
            button.opacity = on ? 255 : 90;
        }
        if (this._wanted) {
            this._layout();
            this._ask();
            this._keepAsking();
        }
    }

    /** `closedWidth` is that of the island right now. */
    open(closedWidth) {
        if (this._wanted || !this._music)
            return;
        if (this.progress === 0)
            this._resize(closedWidth);
        this._wanted = true;
        this._position = null;
        this._layout();
        this._ask();
        this._keepAsking();
        this._glide(1);
    }

    close() {
        this._betweenId = this._cancel(this._betweenId);
        this._askId = this._cancel(this._askId);
        if (!this._wanted)
            return;
        this._wanted = false;
        this._glide(0);
    }

    /** From now on only `progress` changes, set from outside: the screen is being unlocked. */
    freeze() {
        this._opening.stop();
        this._betweenId = this._cancel(this._betweenId);
        this._askId = this._cancel(this._askId);
        this._wanted = false;
        this._music = null;
    }

    // ---- how far the song is ----

    _keepAsking() {
        if (!this._music.playing)
            this._askId = this._cancel(this._askId);
        else
            this._askId ||= GLib.timeout_add(GLib.PRIORITY_DEFAULT, ASK_MS, () => {
                this._ask();
                return GLib.SOURCE_CONTINUE;
            });
    }

    /** One question at a time, however slow the player is. */
    _ask() {
        if (this._asking)
            return;
        this._asking = true;
        const {track} = this._music;
        this._music.position(us => {
            this._asking = false;
            if (!this._wanted || !this._music)
                return;
            if (track !== this._music.track) {      // about the song before
                this._ask();
                return;
            }
            this._position = us;
            this._layoutLine();
        });
    }

    // ---- drawing ----

    _layout() {
        const u = this._u, left = Math.round((PAD + COVER + 12) * u);
        const labels = [this._title, this._artists].filter(label => (label.visible = !!label.text));
        for (const label of [...labels, this._elapsed, this._total])
            label.ensure_style();       // not on screen yet, it would be measured in the wrong font
        const heights = labels.map(label => label.get_preferred_height(-1)[1]);
        let y = (PAD + COVER / 2) * u - heights.reduce((a, b) => a + b, 0) / 2;
        labels.forEach((label, i) => {
            label.set_position(left, Math.round(y));
            label.width = this.size.width - left - Math.round(PAD * u);
            y += heights[i];
        });
        this._layoutLine();
    }

    _layoutLine() {
        const at = progress(this._position, this._music.length), u = this._u;
        for (const actor of [this._line, this._fill, this._elapsed, this._total])
            actor.visible = !!at;
        if (!at) {
            this._seeking.stop();
            this._filled = null;
            return;
        }
        const {width} = this.size, height = Math.max(2, Math.round(LINE.height * u)), y = Math.round(LINE.y * u);
        this._elapsed.text = at.elapsed;
        this._total.text = at.total;
        for (const label of [this._elapsed, this._total]) {
            const [, , w, h] = label.get_preferred_size();
            label.set_position(Math.round(label === this._elapsed ? PAD * u : width - PAD * u - w), Math.round(y + (height - h) / 2));
        }
        const x = Math.round((PAD + TIME) * u), length = width - 2 * x;
        this._line.set({x, y, width: length, height});
        this._fill.set({x, y, height});
        this._fillTo(length * at.share);
    }

    /** Every second it moves by less than a pixel; only when somebody seeks there is a way to go. */
    _fillTo(to) {
        const from = this._filled, far = Math.abs(to - (this._seeking.running ? this._fillEnd : from)) > SEEK_PX;
        const fill = width => (this._fill.width = Math.round(this._filled = width));
        this._fillEnd = to;
        if (from !== null && far && this._mayMove())
            this._seeking.run(SEEK_MS, p => fill(mix(from, this._fillEnd, easeOut(p))));
        else if (!this._seeking.running)
            fill(to);
    }

    /**
     * `closed` fades it out while the password field opens. The cover starts from the one in the
     * closed island, `from`: {x, y, side} in our coordinates; null if there is none to be seen.
     */
    place(closed, from) {
        const p = this.progress, u = this._u, shown = 255 * closed;
        this.actor.visible = p > 0 && closed > 0;
        if (!this.actor.visible)
            return;
        this._texts.opacity = shown * fade(p);
        const cover = this._cover.actor, to = {x: PAD * u, y: PAD * u, side: cover.width};
        cover.opacity = shown * (from ? 1 : fade(p));
        const at = key => mix((from ?? to)[key], to[key], p);
        const scale = at('side') / to.side;
        cover.set_scale(scale, scale);
        cover.set_position(p < 1 ? at('x') : Math.round(to.x), p < 1 ? at('y') : Math.round(to.y));
    }

    _glide(to) {
        const from = this.progress;
        this._opening.run(from === to ? 0 : OPEN_MS, p => {
            this.progress = mix(from, to, easeInOut(p));
            this._onFrame();
        });
    }

    // ---- timers ----

    _after(ms, work) {
        return GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            work();
            return GLib.SOURCE_REMOVE;
        });
    }

    _cancel(id) {
        if (id)
            GLib.source_remove(id);
        return 0;
    }

    get _details() {
        return [this._titleChange, this._artistsChange, this._cover, this._toggleChange, this._seeking];
    }

    /** Small changes jump to their end. */
    finish() {
        this._details.forEach(change => change.finish());
    }

    destroy() {
        this.freeze();
        this._details.forEach(change => change.stop());
        this._onFrame = () => {};
    }
}
