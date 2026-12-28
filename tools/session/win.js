import Gtk from 'gi://Gtk?version=4.0'; import GLib from 'gi://GLib';
Gtk.init(); const w=new Gtk.Window({title:'Haftalık notlar',default_width:900,default_height:560});
const v=new Gtk.TextView({left_margin:24,top_margin:20,monospace:true}); v.buffer.text=Array.from({length:24},(_,i)=>`${i+1}. satır: gizli kalması gereken örnek yazı, pazartesi toplantısı 10.30`).join('\n');
w.set_child(v); w.present(); new GLib.MainLoop(null,false).run();
