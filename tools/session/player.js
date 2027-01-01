// Test only: a media player on the private session bus. usage: player.js NAME DESKTOP-ENTRY COVER.png
// Play/pause and next work and are reported like a real player does; the second track has a very long title.
// ToggleCanPlay (test only) makes GNOME drop the player and take it back. Quirk (test only) switches one on or off:
// "radio" has no length, "last" has no next song, "gap" stops for a moment on the way to the next song.
// "seek" jumps to 3:10 once, "file://..." is the cover from now on. Asked (test only) counts how often somebody wanted to know the position.
import Gio from 'gi://Gio'; import GLib from 'gi://GLib'; import GdkPixbuf from 'gi://GdkPixbuf';
const [name, entry, cover] = ARGV, P = 'org.mpris.MediaPlayer2.Player';
const px = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, false, 8, 96, 96); px.fill(0xe0663cff); px.savev(cover, 'png', [], []);
px.fill(0x3c78d8ff); px.savev(`${cover}.2.png`, 'png', [], []);
const xml = `<node><interface name="org.mpris.MediaPlayer2"><method name="Raise"/><property name="Identity" type="s" access="read"/><property name="DesktopEntry" type="s" access="read"/><property name="CanRaise" type="b" access="read"/></interface>
<interface name="${P}"><method name="PlayPause"/><method name="Next"/><method name="Previous"/><method name="ToggleCanPlay"/><method name="Quirk"><arg name="name" type="s" direction="in"/></method><property name="Asked" type="i" access="read"/><property name="Position" type="x" access="read"/><property name="PlaybackStatus" type="s" access="read"/><property name="Metadata" type="a{sv}" access="read"/>
<property name="CanPlay" type="b" access="read"/><property name="CanGoNext" type="b" access="read"/><property name="CanGoPrevious" type="b" access="read"/></interface></node>`;
const [root, player] = Gio.DBusNodeInfo.new_for_xml(xml).interfaces;
const tracks = [['Harbour Lights', 'The Paper Boats'], ['A Remarkably Long Song Title That Goes On And On Until Nobody Remembers How It Began', 'An Equally Long Band Name, With Guests']];
let art = null, track = 0, status = 'Playing', canPlay = true, asked = 0;
const quirks = new Set(), LENGTH = 225e6;
// starts at 1:10; the clock only runs while it plays
let at = 70e6, since = GLib.get_monotonic_time();
const position = () => at + (status === 'Playing' ? GLib.get_monotonic_time() - since : 0);
const mark = where => { at = where; since = GLib.get_monotonic_time(); };
const v = (t, x) => new GLib.Variant(t, x);
const props = {
    Identity: () => v('s', name), DesktopEntry: () => v('s', entry), CanRaise: () => v('b', false),
    PlaybackStatus: () => v('s', status), CanPlay: () => v('b', canPlay), CanGoNext: () => v('b', !quirks.has('last')), CanGoPrevious: () => v('b', true),
    Asked: () => v('i', asked), Position: () => { asked++; return v('x', Math.round(position())); },
    Metadata: () => v('a{sv}', {...quirks.has('radio') ? {} : {'mpris:length': v('x', LENGTH)}, 'mpris:trackid': v('o', `/track/${track}`), 'xesam:title': v('s', tracks[track][0]), 'xesam:artist': v('as', [tracks[track][1]]), 'mpris:artUrl': v('s', art ?? `file://${cover}${track ? '.2.png' : ''}`)}),
};
Gio.bus_own_name(Gio.BusType.SESSION, `org.mpris.MediaPlayer2.${name}`, 0, bus => {
    const call = (_c, _s, _p, _i, method, args, inv) => {
        if (method === 'PlayPause') { mark(position()); status = status === 'Playing' ? 'Paused' : 'Playing'; }
        if (method === 'Next' || method === 'Previous') {
            track = 1 - track; mark(0);
            if (quirks.has('gap')) {
                status = 'Stopped';
                GLib.timeout_add(0, 300, () => { mark(0); status = 'Playing'; report(); return false; });
            }
        }
        if (method === 'ToggleCanPlay') canPlay = !canPlay;
        if (method === 'Quirk') { const [q] = args.deepUnpack(); if (q === 'seek') mark(190e6); else if (q.startsWith('file:')) art = q; else if (!quirks.delete(q)) quirks.add(q); }
        inv.return_value(null);
        report();
    };
    const report = () => {
        bus.emit_signal(null, '/org/mpris/MediaPlayer2', 'org.freedesktop.DBus.Properties', 'PropertiesChanged',
            v('(sa{sv}as)', [P, {PlaybackStatus: props.PlaybackStatus(), Metadata: props.Metadata(), CanPlay: props.CanPlay(), CanGoNext: props.CanGoNext()}, []]));
    };
    for (const i of [root, player]) bus.register_object('/org/mpris/MediaPlayer2', i, call, (_c, _s, _p, _i, prop) => props[prop](), null);
}, null, null);
new GLib.MainLoop(null, false).run();
