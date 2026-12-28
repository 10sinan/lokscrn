// Test only: a session manager that says "do not go idle", as a playing video does.
import Gio from 'gi://Gio'; import GLib from 'gi://GLib';
const o = Gio.DBusExportedObject.wrapJSObject('<node><interface name="org.gnome.SessionManager"><property name="InhibitedActions" type="u" access="read"/></interface></node>', {InhibitedActions: 8});
const bus = Gio.bus_get_sync(Gio.BusType.SESSION, null); o.export(bus, '/org/gnome/SessionManager');
Gio.bus_own_name_on_connection(bus, 'org.gnome.SessionManager', 0, null, null);
setTimeout(() => o.emit_property_changed('InhibitedActions', new GLib.Variant('u', 8)), 300);
new GLib.MainLoop(null, false).run();
