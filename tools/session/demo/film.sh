# Locking, typing the password and unlocking, one picture for every 1/25 s. Time runs SLOW times slower.
source "$T/demo/lib.sh"; SLOW=4
case "$EXTS" in *lokscrn*) wallpaper lagoon;; *) wallpaper dusk;; esac       # EXTS is only set without Damla
windows; sleep 1
film(){ frames "$1" "$2" $(seq 40 $((40 * SLOW)) "$3"); sleep "$(($3 / 1000 + 1))"; }
shot desktop
js "imports.gi.St.Settings.get().slow_down_factor=$SLOW;1"
js 'press(32);1'; sleep .5       # well before locking: a key press opens the password field
film a 'Main.screenShield.lock(true)' 6400; expect "locks" "locked ours"
film b '[..."right"].forEach((c,i)=>GLib.timeout_add(0,i?1100+350*i:1,()=>{press(c.charCodeAt(0));return false}))' 3400
film c 'press(imports.gi.Clutter.KEY_Return)' 5600; expect "unlocks" "open stock"
