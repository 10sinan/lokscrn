// The content of the closed island: badges on the left (notifications, low battery), then the
// date, the playing song or the charger.
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {Cover, IconChange, TextChange} from './change.js';
import {fade, rowLayout, slots} from './content.js';
import {easeOut, mix} from './motion.js';
import {Glide, islandIcon, mediaButton, playIcon} from './parts.js';

const CHANGE_MS = 320, NEWS_MS = 300;
const SLOTS = ['news', 'low', 'date', 'music', 'power'];
const DOT = 14;     // the dot in front of the date, with its gap

export class IslandRow {
    /**
     * `u` is a 28th of the island's height, `room` the widest a song may be, both in pixels; `host` an actor that
     * is on screen all the time. `mayMove` says whether small changes may be animated now.
     */
    constructor({host, u, scale, room, speed, language, dateInIsland, mayMove, onFrame}) {
        this._u = u;
        this._scale = scale;
        this._moving = {host, speed};
        this._mayMove = mayMove;
        this._room = room;
        this._dateInIsland = dateInIsland;
        this._onFrame = onFrame;
        this._percent = n => (n / 100).toLocaleString(language ?? undefined, {style: 'percent', maximumFractionDigits: 0});
        this.actor = new Clutter.Actor({name: 'lokscrnRow'});
        this._change = new Glide(host, speed);
        this._slots = {};
        for (const name of SLOTS) {
            this._slots[name] = new St.BoxLayout({name: `lokscrn-${name}`, style: `spacing: ${6 * u / scale}px;`, opacity: 0});
            this.actor.add_child(this._slots[name]);
        }
        this._date = this._label(this._slots.date);
        this._date.visible = dateInIsland;
        this._newsIcons = [0, 1, 2].map(() => this._icon(this._slots.news, 'application-x-executable-symbolic'));
        this._newsCount = this._held(this._slots.news);
        this._countChange = new TextChange(this._newsCount, {...this._moving, way: 10 * u, ms: NEWS_MS});
        this._pulsing = new Glide(host, speed);
        this.pulse = 0;         // 0..1, makes the island a little wider when there is news
        this._count = 0;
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

    /** A label in a holder of its own, where the old text can lie on top of the new one. */
    _held(parent) {
        const holder = new Clutter.Actor({y_align: Clutter.ActorAlign.CENTER, y_expand: true});
        parent.add_child(holder);
        return this._label(holder);
    }

    _icon(parent, fallback = null, size = 15) {
        const icon = islandIcon({u: this._u, scale: this._scale, size, fallback});
        parent?.add_child(icon);
        return icon;
    }

    _buildMusic() {
        const box = this._slots.music;
        this._cover = new Cover({...this._moving, u: this._u, scale: this._scale, size: 20});
        box.add_child(this._cover.actor);
        this._song = this._held(box);
        this._songChange = new TextChange(this._song, this._moving);
        this._song.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this._buttonIcon = this._icon(null);
        this._iconChange = new IconChange(this._buttonIcon, this._moving);
        this._button = mediaButton({
            name: 'lokscrnPause', icon: this._buttonIcon, width: 26 * this._u, onClick: () => this._toggle?.(),
        });
        box.add_child(this._button);
    }

    setDate(text) {
        this._date.text = text;
        this._measure();
    }

    /** Show what `status` (see status.js) has; `now`: without a transition. */
    update({news, music, battery, charger}, now) {
        const move = !now && this._mayMove(), count = news?.count ?? 0;
        if (news) {
            this._newsIcons.forEach((icon, i) => {
                icon.visible = i < news.icons.length;
                icon.gicon = news.icons[i] ?? null;
            });
            this._countChange.set(count.toLocaleString(), move && this._on.news === 1, count > this._count ? 1 : -1);
        }
        if (move && count > this._count && !this._pulsing.running)     // more that come meanwhile share it
            this._pulse();
        this._count = count;
        if (battery) {
            this._lowIcon.icon_name = this._powerIcon.icon_name = battery.icon;
            this._lowText.text = this._powerText.text = this._percent(battery.percent);
        }
        if (music) {
            const there = move && this._on.music === 1;
            this._songChange.set(music.text, there);
            this._cover.set(music.cover, there);
            this._iconChange.set(playIcon(music.playing), there);
        }
        this._toggle = music?.toggle ?? null;
        this._target = slots({news, music, battery, charger, dateInIsland: this._dateInIsland});
        this._glide(now);
    }

    _pulse() {
        this._pulsing.run(NEWS_MS, p => {
            this.pulse = p < 1 ? Math.sin(Math.PI * p) : 0;
            this._onFrame();
        });
    }

    _measure() {
        const natural = actor => actor.get_preferred_width(-1)[1], u = this._u;
        this._song.width = -1;
        this._song.width = Math.min(natural(this._song), this._room);
        for (const label of [this._song, this._newsCount])
            label.get_parent().width = natural(label);
        // one that has not been on screen yet does not notice what has changed inside it
        for (const name of SLOTS)
            this._slots[name].queue_relayout();
        const widths = Object.fromEntries(SLOTS.map(name => [name, natural(this._slots[name])]));
        widths.date = this._dateInIsland ? widths.date + DOT * u : 6 * u;
        // what is on its way out keeps its size
        for (const name of SLOTS) {
            if (!this._target[name] && this._widths[name])
                continue;
            this._widths[name] = widths[name];
            if (name === 'music')
                this._songRoom = widths.music;
        }
    }

    _glide(now) {
        const from = {...this._on}, before = {...this._widths};
        this._change.stop();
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
        if (now || same) {
            step(1);
            this._onFrame();
            return;
        }
        this._change.run(CHANGE_MS, p => {
            step(easeOut(p));
            this._onFrame();
        });
    }

    /** How far music has pushed the date out of the island, 0..1. */
    get below() {
        return this._on.below;
    }

    /** Is the pointer on the pause button? */
    get buttonHover() {
        return this._button.reactive && this._button.hover;
    }

    /** Where the cover is, {x, y, side}; null while there is none to be seen. */
    get coverPlace() {
        const slot = this._slots.music, side = this._cover.actor.width;
        return this._on.music >= 1 ? {x: slot.x + this._cover.actor.x, y: (slot.height - side) / 2, side} : null;
    }

    /** Off while the card draws the cover on its way. */
    set coverShown(shown) {
        this._cover.actor.opacity = shown ? 255 : 0;
    }

    get width() {
        return rowLayout(this._on, this._widths, 12 * this._u).width;
    }

    /**
     * Put everything in its place in an island of this height. `closed` fades it out while the
     * password field or the music card opens. Returns where the dot goes: {x, opacity}.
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
        // while the island makes room for another song the button stays at its end
        const more = Math.round(this._widths.music - this._songRoom), song = this._song.get_parent();
        this._button.translation_x = more;
        if (more)
            song.set_clip(0, -height, Math.max(0, song.width + more), 3 * height);
        else
            song.remove_clip();
        this._button.reactive = closed >= 1 && this._on.music >= 1;
        return {x: x.date, opacity: fade(this._on.date)};
    }

    get _details() {
        return [this._countChange, this._songChange, this._cover, this._iconChange, this._pulsing];
    }

    /** Small changes jump to their end. */
    finish() {
        this._details.forEach(change => change.finish());
    }

    destroy() {
        this._change.stop();
        this._details.forEach(change => change.stop());
        this._toggle = null;
        this._onFrame = () => {};
    }
}
