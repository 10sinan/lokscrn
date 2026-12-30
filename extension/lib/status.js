// What is worth showing while the screen is locked: notifications, the playing song, the battery.
//
// Notifications and players come from GNOME's own (hidden) lock screen box: it knows them all and
// which of them the user allows on the lock screen. If one source fails, only that one is missing.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {batteryView, chargerMoved, pickPlayer, summarize} from './content.js';

const CHARGER_MS = 3000;    // how long plugging in or out is shown
const POSITION_MS = 1000;   // a player that takes longer to say how far the song is does without

export class Status {
    constructor({box, settings, onChange}) {
        this._box = box;
        this._onChange = onChange;
        this._wants = key => settings.get_boolean(key);
        this._players = new Map();      // player -> its message in GNOME's box
        this.news = this.music = this.battery = this._lastKnown = null;
        this.charger = this.between = false;
        this._cancellable = new Gio.Cancellable();
        this.refresh();
        if (this._wants('show-battery'))
            this._watchBattery();
    }

    /** Look again; also called whenever GNOME's box has changed. */
    refresh() {
        if (!this._box)
            return;
        this.news = this._read('show-notifications', () => this._readNews());
        this.between = false;       // the player shown last has stopped, maybe only until its next song
        this.music = this._read('show-music', () => this._readMusic());
        this._onChange();
    }

    _read(setting, read) {
        try {
            return this._wants(setting) ? read() : null;
        } catch (e) {
            logError(e, `[lokscrn] ${setting}`);
            return null;
        }
    }

    _readNews() {
        return summarize([...this._box._sources].filter(([, shown]) => shown.visible).map(([source]) => ({
            icon: source.icon, count: source.unseenCount,
            time: Math.max(0, ...source.notifications.map(n => n.datetime?.to_unix() ?? 0)),
        })));
    }

    _readMusic() {
        for (const [player, message] of this._box._players) {
            const known = this._players.get(player);
            if (known === message)
                continue;
            if (!known)
                player.connectObject('changed', () => this.refresh(), this);
            this._players.set(player, message);     // a player that was away returns with a new message
            message.connectObject('notify::visible', () => this.refresh(), this);   // the user's choice for this app
        }
        const allowed = [...this._box._players].filter(([, message]) => message.visible).map(([player]) => player);
        const player = this._player = pickPlayer(allowed, this._player);
        if (!player) {
            this.between = allowed.includes(this._shown);
            return null;
        }
        this._shown = player;
        const title = player.trackTitle, artists = player.trackArtists.join(', ');
        const metadata = name => player._playerProxy.Metadata?.[name]?.deepUnpack();
        return {
            text: [title, artists].filter(Boolean).join(' – '), title, artists,
            cover: player.trackCoverUrl, playing: player.status === 'Playing',
            track: [player._busName, metadata('mpris:trackid'), title, artists].join('\n'),
            length: Number(metadata('mpris:length')),       // microseconds; NaN if the player does not say
            canNext: !!player.canGoNext, canPrevious: !!player.canGoPrevious,
            toggle: () => player.playPause(), next: () => player.next(), previous: () => player.previous(),
            position: answer => this._askPosition(player, answer),
        };
    }

    /** Players do not announce how far the song is, they have to be asked. Answers in microseconds, NaN if unknown. */
    _askPosition(player, answer) {
        Gio.DBus.session.call(player._busName, '/org/mpris/MediaPlayer2', 'org.freedesktop.DBus.Properties', 'Get',
            new GLib.Variant('(ss)', ['org.mpris.MediaPlayer2.Player', 'Position']), new GLib.VariantType('(v)'),
            Gio.DBusCallFlags.NO_AUTO_START, POSITION_MS, this._cancellable, (bus, result) => {
                let us = NaN;
                try {
                    us = Number(bus.call_finish(result).recursiveUnpack()[0]);
                } catch {
                    // gone, too slow, or it does not know: the card does without the line
                }
                answer(us);
            });
    }

    _watchBattery() {
        Gio.DBusProxy.new_for_bus(Gio.BusType.SYSTEM, Gio.DBusProxyFlags.NONE, null, 'org.freedesktop.UPower',
            '/org/freedesktop/UPower/devices/DisplayDevice', 'org.freedesktop.UPower.Device', this._cancellable, (_o, result) => {
                try {
                    this._power = Gio.DBusProxy.new_for_bus_finish(result);
                } catch (e) {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        logError(e, '[lokscrn] battery');
                    return;
                }
                this._powerId = this._power.connect('g-properties-changed', () => this._readBattery());
                this._readBattery();
            });
    }

    _readBattery() {
        const get = name => this._power.get_cached_property(name)?.unpack();
        const now = batteryView({present: get('IsPresent') ?? false, state: get('State') ?? 0, percent: get('Percentage') ?? 0});
        if (chargerMoved(this._lastKnown, now))
            this._showCharger();
        this.battery = now;
        this._lastKnown = now ?? this._lastKnown;   // the state can be unknown for a moment on the way
        if (!now)
            this.charger = false;
        this._onChange();
    }

    _showCharger() {
        if (this._chargerId)
            GLib.source_remove(this._chargerId);
        this.charger = true;
        this._chargerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, CHARGER_MS, () => {
            this._chargerId = 0;
            this.charger = false;
            this._onChange();
            return GLib.SOURCE_REMOVE;
        });
    }

    destroy() {
        this._onChange = () => {};
        for (const player of this._players.keys())
            player.disconnectObject(this);
        for (const message of this._box._players.values())
            message.disconnectObject(this);
        this._players.clear();
        this._player = this._shown = null;
        this._box = null;
        this._cancellable.cancel();
        if (this._chargerId)
            GLib.source_remove(this._chargerId);
        this._chargerId = 0;
        if (this._powerId)
            this._power.disconnect(this._powerId);
        this._powerId = 0;
        this._power = null;
    }
}
