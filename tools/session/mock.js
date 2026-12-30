// Test only: stand-in for GDM, logind and UPower on a private bus. Accepts the password "right".
import Gio from 'gi://Gio'; import GLib from 'gi://GLib'; import Gdm from 'gi://Gdm?version=1.0';
const xml = c => { const s = new GLib.String(''); c.interface_info().generate_xml(0, s); return `<node>${s.str}</node>`; };
const res = n => new TextDecoder().decode(Gio.Resource.load('/usr/share/gnome-shell/gnome-shell-dbus-interfaces.gresource').lookup_data(`/org/gnome/shell/dbus-interfaces/${n}.xml`, 0).get_data());
const bus = Gio.bus_get_sync(Gio.BusType.SYSTEM, null), keep = [], log = m => printerr('[mock] ' + m);
const V = (t, ...a) => new GLib.Variant(t, a);
function verifier(conn) {
    let o; const S = 'gdm-password', em = (n, t, ...a) => o.emit_signal(n, t ? V(t, ...a) : null);
    const ask = () => { em('ConversationStarted', '(s)', S); em('SecretInfoQuery', '(ss)', S, 'Password:'); };
    o = Gio.DBusExportedObject.wrapJSObject(xml(Gdm.UserVerifier), {
        EnableExtensions() {}, BeginVerification() { ask(); }, Cancel() { log('cancel'); },
        BeginVerificationForUser(s) { log('begin ' + s); if (s === S) ask(); else em('ServiceUnavailable', '(ss)', s, ''); },
        AnswerQuery(s, a) { log('answer ' + (a === 'right' ? 'ok' : 'wrong'));
            GLib.timeout_add(0, 150, () => { if (a === 'right') { em('VerificationComplete', '(s)', S); GLib.timeout_add(0, 60, () => { sess.emit_signal('Unlock', null); return false; }); }
                else { em('Problem', '(ss)', S, 'Sorry, that didn’t work. Please try again.'); em('VerificationFailed', '(s)', S); em('ConversationStopped', '(s)', S); } return false; }); },
    });
    o.export(conn, '/org/gnome/DisplayManager/Session'); keep.push(o);
}
const mgr = Gio.DBusExportedObject.wrapJSObject(xml(Gdm.Manager), {
    Version: '50.0', RegisterDisplay() {}, RegisterSession() {}, OpenSession() { return ''; },
    OpenReauthenticationChannel() {
        const srv = Gio.DBusServer.new_sync(`unix:tmpdir=${GLib.getenv('XDG_RUNTIME_DIR')}`, Gio.DBusServerFlags.NONE, Gio.dbus_generate_guid(), null, null);
        srv.connect('new-connection', (_s, c) => { keep.push(c); verifier(c); return true; }); srv.start(); keep.push(srv); return srv.get_client_address();
    }});
mgr.export(bus, '/org/gnome/DisplayManager/Manager');
const SP = '/org/freedesktop/login1/session/t1', UP = '/org/freedesktop/login1/user/_1000';
const login = Gio.DBusExportedObject.wrapJSObject(res('org.freedesktop.login1.Manager'), {
    GetSession() { return SP; }, GetUser() { return UP; }, ListSessions() { return [['t1', 1000, 'test', 'seat0', SP]]; },
    InhibitAsync(_p, inv) { const l = new Gio.UnixFDList(); const [, f] = GLib.file_open_tmp(null); l.append(GLib.open ? 0 : 0); inv.return_value_with_unix_fd_list(new GLib.Variant('(h)', [0]), l); },
    CanSuspend() { return 'yes'; }, CanRebootToBootLoaderMenu() { return 'no'; }});
login.export(bus, '/org/freedesktop/login1');
const sess = Gio.DBusExportedObject.wrapJSObject(res('org.freedesktop.login1.Session'), { Active: true, Class: 'user', Id: 't1', Name: 'test', Remote: false, State: 'active', Type: 'wayland', SetLockedHint(b) { log('LockedHint ' + b); } });
sess.export(bus, SP);
// test.Session.Unlock: unlocked from outside, like `loginctl unlock-session`
const outside = Gio.DBusExportedObject.wrapJSObject('<node><interface name="test.Session"><method name="Unlock"/></interface></node>', {Unlock() { sess.emit_signal('Unlock', null); }});
outside.export(bus, SP);
const usr = Gio.DBusExportedObject.wrapJSObject(res('org.freedesktop.login1.User'), { Display: ['t1', SP], Sessions: [['t1', SP]] }); try { usr.export(bus, UP); } catch (e) { log(e.message); }
// a laptop battery; test.Battery.Set STATE PERCENT changes it (1 charging, 2 running down, 4 full)
const power = {IsPresent: true, State: 2, Percentage: 64}, V2 = (t, v) => new GLib.Variant(t, v);
const battery = Gio.DBusExportedObject.wrapJSObject('<node><interface name="org.freedesktop.UPower.Device"><property name="IsPresent" type="b" access="read"/><property name="State" type="u" access="read"/><property name="Percentage" type="d" access="read"/></interface></node>',
    power), DD = '/org/freedesktop/UPower/devices/DisplayDevice';
battery.export(bus, DD);
const manager = Gio.DBusExportedObject.wrapJSObject('<node><interface name="org.freedesktop.UPower"><property name="OnBattery" type="b" access="read"/></interface></node>', {get OnBattery() { return power.State === 2; }});
manager.export(bus, '/org/freedesktop/UPower');
const setter = Gio.DBusExportedObject.wrapJSObject('<node><interface name="test.Battery"><method name="Set"><arg type="u" direction="in"/><arg type="d" direction="in"/></method></interface></node>', {
    Set(state, percent) { Object.assign(power, {State: state, Percentage: percent}); battery.emit_property_changed('State', V2('u', state)); battery.emit_property_changed('Percentage', V2('d', percent)); battery.flush(); manager.emit_property_changed('OnBattery', V2('b', state === 2)); manager.flush(); }});
setter.export(bus, DD);
for (const n of ['org.gnome.DisplayManager', 'org.freedesktop.login1', 'org.freedesktop.UPower']) Gio.bus_own_name_on_connection(bus, n, 0, null, null);
log('up'); new GLib.MainLoop(null, false).run();
