// What changes in the island while the screen stays locked makes way for the new instead of jumping.
// The new value is there at once; only a copy of the old one stays for a moment.
import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {fade} from './content.js';
import {rollFrame} from './motion.js';
import {coverIcon, Glide, islandIcon} from './parts.js';
import {RoundedEffect} from './rounded.js';

const SONG_MS = 320, ICON_MS = 160;
const MAX_COVERS = 4;       // on top of each other, when somebody skips one song after the other

/** For a label whose parent leaves its children where they are. With `way` (px) the texts roll, else they fade. */
export class TextChange {
    constructor(label, {host, speed, way = 0, ms = SONG_MS}) {
        this._label = label;
        this._way = way;
        this._ms = ms;
        this._glide = new Glide(host, speed);
        this._old = null;
    }

    /** `up`: -1 makes it roll downwards. Sizes and places are up to the caller, afterwards. */
    set(text, animate, up = 1) {
        const label = this._label;
        if (text === label.text)
            return;
        const seen = label.opacity / 255;       // less than 1 if it was still on its way
        this.finish();
        if (animate) {
            const old = this._old = new St.Label({
                text: label.text, style_class: label.style_class, x: label.x, y: label.y, width: label.width,
            });
            old.clutter_text.ellipsize = label.clutter_text.ellipsize;
            label.get_parent().add_child(old);
            label.text = text;
            this._glide.run(this._ms, p => this._step(p, seen, up));
        } else {
            label.text = text;
        }
    }

    _step(p, seen, up) {
        const label = this._label, f = rollFrame(p), roll = this._way > 0;
        label.opacity = 255 * (roll ? f.in.opacity : fade(p));
        label.translation_y = up * this._way * f.in.y;
        if (p >= 1) {
            this._old?.destroy();
            this._old = null;
        } else {
            this._old.opacity = 255 * seen * (roll ? f.out.opacity : fade(1 - p));
            this._old.translation_y = up * this._way * f.out.y;
        }
    }

    finish() {
        this._glide.finish();
    }

    /** The label is going away. */
    stop() {
        this._glide.stop();
        this._old = null;
    }
}

/** The cover of a song, with round corners: `actor`. */
export class Cover {
    constructor({host, u, scale, size, speed}) {
        this._make = () => {
            const icon = islandIcon({u, scale, size, fallback: 'audio-x-generic-symbolic'});
            icon.add_effect(new RoundedEffect(icon.width));
            return icon;
        };
        this._glide = new Glide(host, speed);
        this._url = '';
        this._icons = [this._make()];       // the newest last
        this._icons[0].gicon = coverIcon('');
        const {width, height} = this._icons[0];
        this.actor = new Clutter.Actor({width, height, y_align: Clutter.ActorAlign.CENTER, y_expand: true});
        this.actor.add_child(this._icons[0]);
    }

    set(url, animate) {
        url ||= '';
        if (url === this._url)
            return;
        this._url = url;
        if (!animate || this._icons.length >= MAX_COVERS)
            this.finish();
        if (!animate) {
            this._icons[0].gicon = coverIcon(url);
            return;
        }
        // an icon of its own: a picture can take a while to load, until then the old one stays below
        const old = this._icons.map(icon => [icon, icon.opacity]), icon = this._make();
        icon.gicon = coverIcon(url);
        this._icons.push(icon);
        this.actor.add_child(icon);
        this._glide.run(SONG_MS, p => {
            icon.opacity = 255 * p;
            for (const [below, seen] of old)
                below.opacity = seen * (url ? 1 : 1 - p);       // nothing may show through a mere symbol
            if (p >= 1) {
                old.forEach(([below]) => below.destroy());
                this._icons = [icon];
            }
        });
    }

    finish() {
        this._glide.finish();
    }

    stop() {
        this._glide.stop();
    }
}

/** An icon that shrinks, becomes another one and grows again. */
export class IconChange {
    constructor(icon, {host, speed}) {
        this._icon = icon;
        this._glide = new Glide(host, speed);
        icon.set_pivot_point(0.5, 0.5);
    }

    set(name, animate) {
        if (name === this._name)
            return;
        this.finish();
        this._name = name;
        const icon = this._icon;
        if (!animate) {
            icon.icon_name = name;
            return;
        }
        this._glide.run(ICON_MS, p => {
            if (p >= 0.5)
                icon.icon_name = name;
            const there = Math.abs(2 * p - 1), size = 0.5 + there / 2;
            icon.opacity = 255 * there;
            icon.set_scale(size, size);
        });
    }

    finish() {
        this._glide.finish();
    }

    stop() {
        this._glide.stop();
    }
}
