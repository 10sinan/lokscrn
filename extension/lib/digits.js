// A new minute: the digits that changed move up and fade, the new ones come from below.
//
// Every copy holds the whole text and shows only its own columns. That way the shadow is the one the
// whole text casts, and nothing changes at the moment the copies come and go.
import St from 'gi://St';

import {changedDigits, rollFrame} from './motion.js';
import {Glide} from './parts.js';

const ROLL_MS = 400;
const WAY = 0.28;       // how far a digit moves, as a share of the font size
const FAR = 10000;      // clipped only between digits: the shadow reaches far beyond the text

export class DigitRoll {
    constructor({host, size, speed, onFrame}) {
        this._size = size;
        this._onFrame = onFrame;
        this._glide = new Glide(host, speed);
        this._rolling = [];
        this._done = 1;
    }

    /** `parts`: [{label, before, widthBefore, width}], labels that already show the new text, at full size. */
    start(parts) {
        this._clear();
        for (const {label, before, widthBefore, width} of parts) {
            let range = changedDigits(before, label.text);
            if (!range)
                continue;
            const count = [...label.text].length;
            if (Math.abs(width - widthBefore) >= 1)     // no columns to speak of
                range = {from: 0, to: count};
            const whole = range.from === 0 && range.to >= count;
            const copy = text => {
                const made = new St.Label({text, style_class: label.style_class, style: label.style, opacity: 0});
                label.get_parent().insert_child_above(made, label);
                return made;
            };
            const out = copy(before), come = copy(label.text);
            if (!whole) {
                const at = Math.round(width * (range.from || range.to) / count);
                const [left, right] = [[-FAR, at + FAR], [at, FAR]];
                const clip = (actor, [x, w]) => actor.set_clip(x, -FAR, w, 2 * FAR);
                clip(out, range.from ? right : left);
                clip(come, range.from ? right : left);
                clip(label, range.from ? left : right);
            }
            this._rolling.push({label, out, come, whole, shift: (width - widthBefore) / 2});
        }
        this._glide.run(ROLL_MS, p => {
            this._done = p;
            if (p >= 1)
                this._clear();
            this._onFrame();
        });
    }

    /** How far the change has come, 0..1. */
    get done() {
        return this._done;
    }

    /** Put the copies where their label is now; call it whenever the labels have been placed. */
    place() {
        const f = rollFrame(this._done), way = WAY * this._size;
        for (const {label, out, come, whole, shift} of this._rolling) {
            out.set_position(label.x + Math.round(shift), label.y + f.out.y * way);
            come.set_position(label.x, label.y + f.in.y * way);
            out.opacity = label.opacity * f.out.opacity;
            come.opacity = label.opacity * f.in.opacity;
            if (whole)
                label.opacity = 0;
        }
    }

    _clear() {
        for (const {label, out, come} of this._rolling) {
            out.destroy();
            come.destroy();
            label.remove_clip();
        }
        this._rolling = [];
    }

    finish() {
        this._glide.finish();
    }

    /** The labels are going away. */
    stop() {
        this._glide.stop();
        this._rolling = [];
    }
}
