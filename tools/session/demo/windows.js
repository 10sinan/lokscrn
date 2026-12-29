// Two made-up windows for the pictures: notes and a chat. usage: gjs -m windows.js
import Gdk from 'gi://Gdk?version=4.0'; import GLib from 'gi://GLib'; import Gtk from 'gi://Gtk?version=4.0';
Gtk.init();
const css = new Gtk.CssProvider();
css.load_from_string(`
window, headerbar { box-shadow: none; border: none; }
.notes, .notes headerbar { background: #ffe8b5; color: #3a2a1a; } .chat, .chat headerbar { background: #33256b; color: #ffffff; }
.h { font-size: 26px; font-weight: 800; color: #d1495b; } .t { font-size: 17px; }
.a { background: #ef476f; } .b { background: #06d6a0; } .c { background: #4f8cff; }
.dot { border-radius: 99px; min-width: 16px; min-height: 16px; }
.in, .out { border-radius: 18px; padding: 12px 18px; font-size: 17px; color: #ffffff; }
.in { background: #5b4aa8; } .out { background: #ff6f91; }`);
Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css, 800);
const label = (text, ...css_classes) => new Gtk.Label({label: text, css_classes, xalign: 0});
const box = (vertical, spacing, ...children) => {
    const b = new Gtk.Box({orientation: vertical ? 1 : 0, spacing});
    children.forEach(c => b.append(c));
    return b;
};
function open(title, name, width, height, content) {
    content.set({margin_start: 28, margin_end: 28, margin_top: 22, margin_bottom: 28});
    new Gtk.Window({title, default_width: width, default_height: height, child: content, css_classes: [name]}).present();
}
const task = (color, text) => {
    const dot = new Gtk.Box({css_classes: ['dot', color], valign: Gtk.Align.CENTER});
    return box(false, 14, dot, label(text, 't'));
};
open('Weekly notes', 'notes', 760, 520, box(true, 18, label('This week', 'h'),
    task('a', 'Monday meeting at 10:30'), task('b', 'Send the draft to the team'), task('c', 'Book the train tickets'),
    label('Private', 'h'), task('a', 'Birthday present: a surprise!'), task('c', 'Door code for the studio'), task('b', 'Call the bank back')));
const say = (mine, text) => {
    const l = label(text, mine ? 'out' : 'in');
    l.halign = mine ? Gtk.Align.END : Gtk.Align.START;
    return l;
};
open('Chat', 'chat', 520, 440, box(true, 14, say(false, 'Are you coming tonight?'), say(true, 'Yes, around eight'),
    say(false, 'Great, bring the photos'), say(true, 'Will do. Do not tell anyone!'), say(false, 'Promise')));
new GLib.MainLoop(null, false).run();
