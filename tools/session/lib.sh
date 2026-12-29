ev(){ gdbus call --session --timeout 10 -d org.gnome.Shell -o /org/gnome/Shell -m org.gnome.Shell.Eval "$1" 2>&1; }
js(){ ev "$1" >/dev/null; }

# a virtual keyboard; ^ is Enter, ~ is Escape
keyboard(){ js 'const {Clutter,GLib}=imports.gi; globalThis.KB=global.stage.context.get_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE); globalThis.press=k=>{const t=GLib.get_monotonic_time();KB.notify_keyval(t,k,Clutter.KeyState.PRESSED);KB.notify_keyval(t+1,k,Clutter.KeyState.RELEASED)}; globalThis.type=s=>{[...s].forEach((c,i)=>GLib.timeout_add(0,60*i,()=>{press(c==="^"?Clutter.KEY_Return:c==="~"?Clutter.KEY_Escape:c.charCodeAt(0));return false}))}; 1'; }
keys(){ js "type('$1');1"; sleep "${2:-.9}"; }
lock(){ js 'type(" ");Main.screenShield.lock(true);1'; sleep "${1:-2}"; }
unlock(){ keys '~' .5; keys 'right^' "${1:-2.4}"; }      # the fake login service only accepts "right"

# another monitor for a moment, so that the layout really differs
replug(){ js 'const L=Main.layoutManager;L.monitors.push({index:9,x:0,y:0,width:1,height:1,geometryScale:1});L.emit("monitors-changed");L.monitors.pop();1'; }

state(){ ev 'const s=Main.screenShield,has=a=>a.name==="lokscrnScene"||a.get_children().some(has);[s.locked?"locked":"open",has(s.actor)?"ours":"stock",Main.sessionMode.currentMode,s._shortLightbox.active||s._longLightbox.active?"dark":"lit"].join(" ")' | sed -E "s/.*'\"(.*)\"'.*/\1/"; }
# expect "what" "locked ours": the state must start with that, within 2 s
expect(){ local s i; for i in 1 2 3 4 5 6 7 8; do s=$(state); case "$s" in "$2"*) break;; esac; sleep .25; done; case "$s" in "$2"*) echo "ok - $1";; *) echo "NOT OK - $1: wanted '$2', got '$s'";; esac; }
# expect_js "what" "JS expression": must be true
expect_js(){ local r i; for i in 1 2 3 4 5 6 7 8; do r=$(ev "$2"); [ "$r" = "(true, 'true')" ] && break; sleep .25; done; case "$r" in "(true, 'true')") echo "ok - $1";; *) echo "NOT OK - $1: $r";; esac; }

# frames NAME "JS" t1 t2 ...: run JS, save the screen t ms later as NAME-t.png
frames(){ local n=$1 js=$2; shift 2; js "(()=>{const {GLib,Gio,Shell}=imports.gi;const go=t=>GLib.timeout_add(0,t,()=>{const f=Gio.File.new_for_path('$W/$n-'+t+'.png').replace(null,false,0,null);new Shell.Screenshot().screenshot(false,f,(o,r)=>{o.screenshot_finish(r);f.close(null)});return false});[$(IFS=,; echo "$*")].forEach(go);$js;return 1})()"; }
shot(){ frames "$1" 1 1; sleep .4; mv "$W/$1-1.png" "$W/$1.png"; }
