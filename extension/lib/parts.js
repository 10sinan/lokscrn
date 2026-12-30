// Small pieces that both the closed island (row.js) and the music card (card.js) are made of.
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

export const coverIcon = url => url ? new Gio.FileIcon({file: Gio.File.new_for_uri(url)})
    : new Gio.ThemedIcon({name: 'audio-x-generic-symbolic'});

export const playIcon = playing => playing ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
