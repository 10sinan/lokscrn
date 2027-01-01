# Live password takes no time: from Enter to unlocked is as long as without it. And at half speed the
# wrong password's dots are still gone quickly.
mouse
TIMED='const {GLib}=imports.gi;globalThis.T=0;const t0=GLib.get_monotonic_time();press(imports.gi.Clutter.KEY_Return);GLib.timeout_add(0,5,()=>{const has=a=>a.name==="lokscrnScene"||a.get_children().some(has);if(Main.screenShield.locked||has(Main.screenShield.actor))return true;T=Math.round((GLib.get_monotonic_time()-t0)/1000);return false});1'
ms(){ lock 1.8; keys 'right' .7; js "$TIMED"; for _ in 1 2 3 4; do sleep 1; T=$(ev T | grep -oE '[0-9]+' | head -1); [ "$T" != 0 ] && break; done; echo "$T"; }
ON="$(ms) $(ms)"; set_lokscrn live-password false; OFF="$(ms) $(ms)"; set_lokscrn live-password true
best(){ printf '%s\n' "$@" | sort -n | head -1; }
A=$(best $ON); B=$(best $OFF)
if [ "$A" -gt 500 ] && [ $((A - B)) -lt 100 ]; then echo "ok - unlocking takes no longer: $ON ms with, $OFF ms without"; else echo "NOT OK - unlocking: $ON ms with, $OFF ms without"; fi
set_lokscrn animation-speed 50; lock; sample; keys 'abcdef' 1.2; keys '^' 2
expect_js "half speed: gone within 700 ms" 'const f=S.filter(s=>s.fall.length),ms=f.length?Math.round(f.at(-1).t-f[0].t):0;ms>300&&ms<700?true:ms'
expect_js "a short password falls to both sides of the island" 'const d=S.filter(s=>s.fall.length).at(-1).fall,p='"$SCENE"'._pill;d.filter(([x,,w])=>x+w<p.x).length===3&&d.filter(([x])=>x>p.x+p.width).length===3?true:JSON.stringify([p.x,p.width,d])'
expect_js "and not across the message either" 'S.some(s=>s.msg&&s.fall.length)&&S.every(s=>!s.msg||s.fall.every(([x,y,w])=>x+w<s.msg[0]||x>s.msg[0]+s.msg[2]||y+w<s.msg[1]||y>s.msg[1]+s.msg[3]))'
quiet
# an error of ours only loses our dots
unlock; lock; keys 'ab' .6; js "$LIVE._place=()=>{throw new Error('forced: dots')};1"; keys 'c' .6; ours "an error: GNOME's dots" false
expect "and the scene stays" "locked ours"
