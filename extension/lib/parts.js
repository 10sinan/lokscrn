// Small pieces that both the closed island (row.js) and the music card (card.js) are made of.
// Also the clockwork for everything that moves while the screen stays locked.
// `u` is a 28th of the island's height in pixels, `scale` GNOME's scale factor.
import Atk from 'gi://Atk';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

export function islandIcon({u, scale, size = 15, fallback = null}) {
    const iconSize = Math.round(size * u / scale), side = iconSize * scale;
    return new St.Icon({
        icon_size: iconSize, style_class: 'lokscrn-island-icon',
        width: side, height: side,      // it has no size of its own before it has been on screen
        y_align: Clutter.ActorAlign.CENTER, y_expand: true, fallback_icon_name: fallback,
    });
}

/**
 * A gesture rather than St.Button: that would let the click through to GNOME's dialog,
 * which opens the password field. No keyboard focus: keys belong to the password.
 */
export function mediaButton({name, icon, width, onClick}) {
    const button = new St.Bin({
        name, style_class: 'lokscrn-media', reactive: true, track_hover: true,
        accessible_role: Atk.Role.PUSH_BUTTON, y_expand: true, width: Math.round(width), child: icon,
    });
    const click = new Clutter.ClickGesture();
    click.connect('recognize', onClick);
    button.add_action(click);
    return button;
}

/**
 * One short animation at a time, with a timeline of its own: the scene's must run to its end
 * undisturbed, since GNOME waits for it. `actor` has to be on screen, or no frames come.
 */
export class Glide {
    constructor(actor, speed) {
        this._actor = actor;
        this._speed = speed;
    }

    get running() {
        return !!this._timeline;
    }

    /** Calls `step` with 0..1, always ending with 1. One that is still running is dropped where it is. */
    run(ms, step) {
        this.stop();
        const {enable_animations: animate, slow_down_factor: slow} = St.Settings.get();
        if (!animate || !ms) {
            step(1);
            return;
        }
        this._step = step;
        step(0);
        this._timeline = new Clutter.Timeline({actor: this._actor, duration: ms / this._speed * slow});
        this._timeline.connect('new-frame', t => {
            if (t.get_progress() < 1)       // the end comes once, from finish()
                step(t.get_progress());
        });
        this._timeline.connect('completed', () => this.finish());
        this._timeline.start();
    }

    /** Jump to the end, if it is running. */
    finish() {
        const step = this._step;
        this.stop();
        step?.(1);
    }

    /** Drop it where it is. */
    stop() {
        this._timeline?.stop();
        this._timeline = this._step = null;
    }
}

export const coverIcon = url => url ? new Gio.FileIcon({file: Gio.File.new_for_uri(url)})
    : new Gio.ThemedIcon({name: 'audio-x-generic-symbolic'});

export const playIcon = playing => playing ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
