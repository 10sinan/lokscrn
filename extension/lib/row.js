// The content of the closed island: badges on the left (notifications, low battery), then the
// date, the playing song or the charger. Content changes have a timeline of their own: the scene's
// must run to its end undisturbed, since GNOME waits for it.
import Atk from 'gi://Atk';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {fade, rowLayout, slots} from './content.js';
import {easeOut, mix} from './motion.js';
import {RoundedEffect} from './rounded.js';

const CHANGE_MS = 320;
const SLOTS = ['news', 'low', 'date', 'music', 'power'];
const DOT = 14;     // the dot in front of the date, with its gap

export class IslandRow {
    /** `u` is a 28th of the island's height, `room` the widest a song may be, both in pixels. */
    constructor({u, scale, room, language, dateInIsland, onFrame}) {
        this._u = u;
        this._scale = scale;
        this._room = room;
        this._dateInIsland = dateInIsland;
        this._onFrame = onFrame;
        this._percent = n => (n / 100).toLocaleString(language ?? undefined, {style: 'percent', maximumFractionDigits: 0});
        this.actor = new Clutter.Actor({name: 'lokscrnRow'});
        this._slots = {};
        for (const name of SLOTS) {
            this._slots[name] = new St.BoxLayout({name: `lokscrn-${name}`, style: `spacing: ${6 * u / scale}px;`, opacity: 0});
            this.actor.add_child(this._slots[name]);
        }
        this._date = this._label(this._slots.date);
        this._date.visible = dateInIsland;
        this._newsIcons = [0, 1, 2].map(() => this._icon(this._slots.news, 'application-x-executable-symbolic'));
        this._newsCount = this._label(this._slots.news);
        [this._lowIcon, this._lowText] = [this._icon(this._slots.low), this._label(this._slots.low)];
        this._slots.low.add_style_class_name('lokscrn-low');
        [this._powerIcon, this._powerText] = [this._icon(this._slots.power), this._label(this._slots.power)];
        this._buildMusic();

        this._on = {news: 0, low: 0, date: 1, music: 0, power: 0, below: 0};
        this._target = this._on;
        this._widths = Object.fromEntries(SLOTS.map(name => [name, 0]));
    }

    _label(parent) {
        const label = new St.Label({style_class: 'lokscrn-island-text', y_align: Clutter.ActorAlign.CENTER, y_expand: true});
        parent.add_child(label);
        return label;
    }

    _icon(parent, fallback = null, size = 15) {
        const iconSize = Math.round(size * this._u / this._scale), side = iconSize * this._scale;
        const icon = new St.Icon({
            icon_size: iconSize, style_class: 'lokscrn-island-icon',
            width: side, height: side,      // it has no size of its own before it has been on screen
            y_align: Clutter.ActorAlign.CENTER, y_expand: true, fallback_icon_name: fallback,
        });
        parent?.add_child(icon);
        return icon;
    }

    _buildMusic() {
        const box = this._slots.music;
        this._cover = this._icon(box, 'audio-x-generic-symbolic', 20);
        this._cover.add_effect(new RoundedEffect(this._cover.icon_size * this._scale));
        this._song = this._label(box);
        this._song.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        // A gesture rather than St.Button: that would let the click through to GNOME's dialog,
        // which opens the password field. No keyboard focus: keys belong to the password.
        this._button = new St.Bin({
            name: 'lokscrnPause', style_class: 'lokscrn-pause', reactive: true, track_hover: true,
            accessible_role: Atk.Role.PUSH_BUTTON, y_expand: true, width: Math.round(26 * this._u),
        });
        this._buttonIcon = this._icon(null);
        this._button.child = this._buttonIcon;
        const click = new Clutter.ClickGesture();
        click.connect('recognize', () => this._toggle?.());
        this._button.add_action(click);
        box.add_child(this._button);
    }

    setDate(text) {
        this._date.text = text;
        this._measure();
    }

    /** Show what `status` (see status.js) has; `now`: without a transition. */
    update({news, music, battery, charger}, now) {
        if (news) {
            this._newsIcons.forEach((icon, i) => {
                icon.visible = i < news.icons.length;
                icon.gicon = news.icons[i] ?? null;
            });
            this._newsCount.text = news.count.toLocaleString();
        }
        if (battery) {
            this._lowIcon.icon_name = this._powerIcon.icon_name = battery.icon;
            this._lowText.text = this._powerText.text = this._percent(battery.percent);
        }
        if (music) {
            this._song.text = music.text;
            if (music.cover !== this._coverUrl) {
                this._coverUrl = music.cover;
                this._cover.gicon = music.cover ? new Gio.FileIcon({file: Gio.File.new_for_uri(music.cover)})
                    : new Gio.ThemedIcon({name: 'audio-x-generic-symbolic'});
            }
            this._buttonIcon.icon_name = music.playing ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
        }
        this._toggle = music?.toggle ?? null;
        this._target = slots({news, music, battery, charger, dateInIsland: this._dateInIsland});
        this._glide(now);
    }

    _measure() {
        const natural = actor => actor.get_preferred_width(-1)[1], u = this._u;
        this._song.width = -1;
        this._song.width = Math.min(natural(this._song), this._room);
        const widths = Object.fromEntries(SLOTS.map(name => [name, natural(this._slots[name])]));
        widths.date = this._dateInIsland ? widths.date + DOT * u : 6 * u;
        // what is on its way out keeps its size
        for (const name of SLOTS) {
            if (this._target[name] || !this._widths[name])
                this._widths[name] = widths[name];
        }
    }

    _glide(now) {
        const from = {...this._on}, before = {...this._widths};
        this._stop();
        this._measure();
        const to = {...this._widths}, target = {...this._target};
        for (const name of SLOTS) {
            if (!from[name])
                before[name] = to[name];        // new here: nothing to grow from
        }
        const step = p => {
            for (const key in target)
                this._on[key] = mix(from[key], target[key], p);
            for (const name of SLOTS)
                this._widths[name] = mix(before[name], to[name], p);
        };
        const same = Object.keys(target).every(k => from[k] === target[k]) && SLOTS.every(n => before[n] === to[n]);
        if (now || same || !St.Settings.get().enable_animations) {
            step(1);
            this._onFrame();
            return;
        }
        step(0);
        this._timeline = new Clutter.Timeline({actor: this.actor, duration: CHANGE_MS * St.Settings.get().slow_down_factor});
        this._timeline.connect('new-frame', t => {
            step(easeOut(t.get_progress()));
            this._onFrame();
        });
        this._timeline.connect('completed', () => {
            this._stop();
            step(1);
            this._onFrame();
        });
        this._timeline.start();
    }

    _stop() {
        this._timeline?.stop();
        this._timeline = null;
    }

    /** How far music has pushed the date out of the island, 0..1. */
    get below() {
        return this._on.below;
    }

    get width() {
        return rowLayout(this._on, this._widths, 12 * this._u).width;
    }

    /**
     * Put everything in its place in an island of this height. `closed` fades it out while the
     * password field opens. Returns where the dot goes: {x, opacity}.
     */
    place(height, closed) {
        const {x} = rowLayout(this._on, this._widths, 12 * this._u);
        for (const name of SLOTS) {
            const slot = this._slots[name], on = fade(this._on[name]);
            slot.visible = on > 0 && closed > 0;
            slot.opacity = 255 * on;
            slot.set_position(Math.round(x[name] + (name === 'date' ? DOT * this._u : 0)), 0);
            slot.height = height;
        }
        this._button.reactive = closed >= 1 && this._on.music >= 1;
        return {x: x.date, opacity: fade(this._on.date)};
    }

    destroy() {
        this._stop();
        this._toggle = null;
        this._onFrame = () => {};
    }
}
