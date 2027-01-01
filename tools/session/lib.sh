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

# a media player: player NAME [DESKTOP-ENTRY]; media NAME PlayPause|Next|Quirk radio; playing NAME prints its status
player(){ gjs -m "$T/player.js" "$1" "${2:-$1}" "$W/cover-$1.png" >/dev/null 2>&1 & PLAYERS="$PLAYERS $!"; sleep .8; }
media(){ gdbus call --session --timeout 5 -d "org.mpris.MediaPlayer2.$1" -o /org/mpris/MediaPlayer2 -m "org.mpris.MediaPlayer2.Player.$2" "${@:3}" >/dev/null; }
# how often NAME has been asked for the position
asked(){ gdbus call --session --timeout 5 -d "org.mpris.MediaPlayer2.$1" -o /org/mpris/MediaPlayer2 -m org.freedesktop.DBus.Properties.Get org.mpris.MediaPlayer2.Player Asked | grep -oE "[0-9]+" | tail -1; }
playing(){ gdbus call --session --timeout 5 -d "org.mpris.MediaPlayer2.$1" -o /org/mpris/MediaPlayer2 -m org.freedesktop.DBus.Properties.Get org.mpris.MediaPlayer2.Player PlaybackStatus | grep -oE 'Playing|Paused'; }
# check "what" "got" "wanted"
check(){ [ "$2" = "$3" ] && echo "ok - $1" || echo "NOT OK - $1: wanted '$3', got '$2'"; }

# a virtual mouse: click X Y. It moves first: a pointer that has been still is not over anything yet
mouse(){ js 'const {Clutter,GLib}=imports.gi; globalThis.GLib=GLib; globalThis.MS=global.stage.context.get_backend().get_default_seat().create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE); globalThis.click=(x,y)=>{const now=()=>GLib.get_monotonic_time(),at=(ms,f)=>GLib.timeout_add(0,ms,()=>{f();return false});[[0,-40],[150,-10],[300,0]].forEach(([ms,d])=>at(ms,()=>MS.notify_absolute_motion(now(),x+d,y)));at(500,()=>MS.notify_button(now(),Clutter.BUTTON_PRIMARY,Clutter.ButtonState.PRESSED));at(580,()=>MS.notify_button(now(),Clutter.BUTTON_PRIMARY,Clutter.ButtonState.RELEASED))}; 1'; }
click(){ js "click($1,$2);1"; sleep "${3:-1.2}"; }
# the pointer goes to X Y in small steps and stays there
point(){ js "[[0,-12],[60,-6],[120,-3],[180,0],[300,1],[420,0],[540,1]].forEach(([ms,d])=>GLib.timeout_add(0,ms,()=>{MS.notify_absolute_motion(GLib.get_monotonic_time(),$1+d,$2);return false}));1"; sleep "${3:-1.2}"; }
# where X,Y of the centre of an actor found by a JS expression
where(){ ev "(()=>{const a=$1;if(!a)return 'none';const e=a.get_transformed_extents();return [Math.round(e.origin.x+e.size.width/2),Math.round(e.origin.y+e.size.height/2)].join(' ')})()" | grep -oE '[0-9]+ [0-9]+' || echo "5 500"; }

# the laptop battery: battery STATE PERCENT (1 charging, 2 running down, 4 full)
battery(){ gdbus call --system --timeout 5 -d org.freedesktop.UPower -o /org/freedesktop/UPower/devices/DisplayDevice -m test.Battery.Set "$1" "$2" >/dev/null; }
# unlocked from outside, without the password field
unlock_outside(){ gdbus call --system --timeout 5 -d org.freedesktop.login1 -o /org/freedesktop/login1/session/t1 -m test.Session.Unlock >/dev/null; sleep "${1:-2.4}"; }
# our scene and the content of its island; slot NAME is a JS expression: is it on screen?
SCENE='Main.extensionManager.lookup("lokscrn@10sinan.github.io").stateObj._hooks._scene'
slot(){ echo "($SCENE._row._slots.$1.visible&&$SCENE._row._slots.$1.opacity===255)"; }
CARD="$SCENE._card"
card(){ echo "($CARD.progress===$1&&$CARD.actor.visible===($1===1))"; }      # card 1: open, card 0: closed
set_lokscrn(){ gsettings --schemadir "$HOME/.local/share/gnome-shell/extensions/lokscrn@10sinan.github.io/schemas" set org.gnome.shell.extensions.lokscrn "$@"; sleep .2; }
calm(){ lock "${1:-2}"; keys '~' .8; }     # locked, with the password field closed again
# the clock shows what we say: tick 9:59. Put it back with real_time before the scene goes away
fake_time(){ js "const s=$SCENE;globalThis.WALL=s._wall;s._wall={clock:'$1',disconnect(){},run_dispose(){}};s._updateTime();s._render();globalThis.tick=t=>{s._wall.clock=t;s._updateTime(s._mayMove);s._render()};1"; }
real_time(){ js "if($SCENE)$SCENE._wall=WALL;1"; }
awake(){ js "MS.notify_absolute_motion(GLib.get_monotonic_time(),300+Math.random()*50,700);1"; sleep .4; }      # needs mouse; in the dark nothing moves
# small changes: STILL is true while none of them moves; watch counts how often one did, in MOVED (needs mouse)
STILL="[...$SCENE._row._details,...$SCENE._card._details,$SCENE._roll,$SCENE._glow,...($SCENE._live?._details??[])].every(d=>!d||!(d._glide??d).running&&!d._waiting)"
watch(){ js "globalThis.MOVED=0;GLib.timeout_add(0,8,()=>{const s=$SCENE;if(s?._roll&&s._card&&!($STILL))MOVED++;return true});1"; }
# our code has not complained in the session's log
quiet(){ if grep -E "\[lokscrn\]|already (been )?disposed|lokscrn@10sinan.*(change|digits|dots|row|card|scene|parts|glow)\.js" "$W/shell.log" >/dev/null; then echo "NOT OK - errors in the log, see $W/shell.log"; else echo "ok - no errors in the log"; fi; }
slowly(){ js "imports.gi.St.Settings.get().slow_down_factor=$1;1"; }      # everything takes this many times as long
# The light from the music. cover NAME RRGGBB makes $W/NAME.png
cover(){ js "const p=imports.gi.GdkPixbuf.Pixbuf.new(0,false,8,96,96);p.fill(0x$2ff);p.savev('$W/$1.png','png',[],[]);1"; }
GLOW="$SCENE._glow"
RESTS="!$GLOW._glide.running&&!$GLOW._probe&&!$GLOW._next"
# the screen without clock and island, as NAME.png
bare(){ js "$SCENE._root.opacity=0;1"; shot "$1"; js "$SCENE._root.opacity=255;1"; }
# bare NAME as soon as the new colour has come PX far
midway(){ js "const s=$SCENE;s._root.opacity=0;const {GLib,Gio,Shell}=imports.gi;GLib.timeout_add(0,4,()=>{if(!(s._glow._radius>$2))return true;const f=Gio.File.new_for_path('$W/$1.png').replace(null,false,0,null);new Shell.Screenshot().screenshot(false,f,(o,r)=>{o.screenshot_finish(r);f.close(null);s._root.opacity=255});return false});1"; }
# reading pictures in the shell: PIC(name), AT(pic,x,y), APART(a,b,x,y), HUE(rgb) -> [degrees, saturation], LIGHT(a,b)
pictures(){ js "
globalThis.PIC=n=>{const p=imports.gi.GdkPixbuf.Pixbuf.new_from_file('$W/'+n+'.png');return {d:p.get_pixels(),s:p.rowstride,c:p.n_channels}};
globalThis.AT=(p,x,y)=>[0,1,2].map(k=>p.d[y*p.s+x*p.c+k]);
globalThis.APART=(a,b,x,y)=>Math.max(...AT(a,x,y).map((v,k)=>Math.abs(v-AT(b,x,y)[k])));
globalThis.HUE=c=>{const [r,g,b]=c,M=Math.max(...c),d=M-Math.min(...c);return [Math.round(((M===r?(g-b)/d+6:M===g?(b-r)/d+2:(r-g)/d+4)%6)*60),d/M]};
globalThis.Y=([r,g,b],lin)=>{const f=v=>lin?(v/255<=0.04045?v/255/12.92:((v/255+0.055)/1.055)**2.4):v/255;return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)};
globalThis.LIGHT=(a,b)=>{const A=PIC(a),B=PIC(b),out={};for(const lin of [true,false]){let all=0,was=0,worst=0;
for(let ty=420;ty<660;ty+=40)for(let tx=700;tx<1220;tx+=40){let s=0,t=0;for(let y=ty;y<ty+40;y++)for(let x=tx;x<tx+40;x++){s+=Y(AT(A,x,y),lin);t+=Y(AT(B,x,y),lin)}all+=s;was+=t;worst=Math.max(worst,s/t)}
out[lin?'luminance':'luma']=[+(all/was).toFixed(3),+worst.toFixed(3)]}return out};1"; }
# live password (dots*.sh). FIELD_ is GNOME's entry, LIVE our part of the scene
FIELD_='Main.screenShield._dialog._authPrompt._passwordEntry'
LIVE="$SCENE._live"
# every frame goes into S: the island, our dots and the check mark
sample(){ js 'const {GLib}=imports.gi; globalThis.find=(a,n)=>a.name===n?a:a.get_children().reduce((r,c)=>r??find(c,n),null); globalThis.S=[];
global.stage.connect("after-paint",()=>{const a=Main.screenShield.actor,p=find(a,"lokscrnIsland");if(!p)return;const d=find(a,"lokscrnDots"),f=find(a,"lokscrnFall"),c=find(a,"lokscrnCheck"),s='"$SCENE"';
const prompt=Main.screenShield._dialog?._authPrompt,m=prompt?._message;let msg=null;if(m?.mapped&&m.text&&m.opacity){const e=m.get_transformed_extents();msg=[e.origin.x,e.origin.y,e.size.width,e.size.height]}
S.push({t:GLib.get_monotonic_time()/1000,w:p.width,msg,
up:d?d.get_children().filter(x=>x.translation_y<-3).length:0,moving:d?d.get_children().filter(x=>x.translation_y!==0).length:0,
fall:f?f.get_children().filter(x=>x.opacity>20).map(x=>[x.x,x.y,x.width]):[],
check:c?.visible&&c.scale_x>0.85?c.opacity:0,inner:c?.visible&&s?Math.max(s._row.actor.opacity*s._row.actor.get_children().some(x=>x.visible),s._dot.opacity):0})});1'; }
# the dots are where GNOME draws its own, and only inside the field
PLACED='(()=>{const l='"$LIVE"',t=l._text,n=t.get_buffer().get_length(),a=(t.position_to_coords(n)[1]-t.position_to_coords(0)[1])/n,x0=t.position_to_coords(0)[1];return l._dots.size>0&&[...l._dots].every(([i,d])=>Math.abs(d.x+d.width/2-x0-(i+.5)*a)<1.5&&d.x+d.width/2>=0&&d.x+d.width/2<=t.width)})()'
# ours "what" true|false: do our dots stand in for GNOME's (which are see-through then)?
ours(){ if [ "$2" = true ]; then expect_js "$1" "$FIELD_.has_style_class_name('lokscrn-live')&&$FIELD_.get_theme_node().get_foreground_color().alpha===0&&$LIVE._dots.size>0";
    else expect_js "$1" "!$FIELD_.has_style_class_name('lokscrn-live')&&$FIELD_.get_theme_node().get_foreground_color().alpha===255"; fi; }
key(){ js "press(imports.gi.Clutter.KEY_$1);1"; sleep "${2:-.4}"; }
paste(){ js "$FIELD_.clutter_text.insert_text('$1'.repeat($2),-1);1"; sleep "${3:-.6}"; }
