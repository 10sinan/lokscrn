// Is the computer running on mains power? UPower knows; without it the answer is no.
import Gio from 'gi://Gio';

export class Charger {
    constructor(onChange) {
        this._cancellable = new Gio.Cancellable();
        Gio.DBusProxy.new_for_bus(Gio.BusType.SYSTEM, Gio.DBusProxyFlags.NONE, null, 'org.freedesktop.UPower',
            '/org/freedesktop/UPower', 'org.freedesktop.UPower', this._cancellable, (_o, result) => {
                try {
                    this._proxy = Gio.DBusProxy.new_for_bus_finish(result);
                } catch (e) {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        logError(e, '[lokscrn] charger');
                    return;
                }
                this._id = this._proxy.connect('g-properties-changed', () => onChange());
                onChange();
            });
    }

    get plugged() {
        return this._proxy?.get_cached_property('OnBattery')?.unpack() === false;
    }

    destroy() {
        this._cancellable.cancel();
        if (this._id)
            this._proxy.disconnect(this._id);
        this._proxy = null;
    }
}
