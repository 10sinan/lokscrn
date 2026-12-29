#!/bin/bash
# Makes the pictures in docs/img/ (needs ffmpeg and ImageMagick). Everything is filmed in a throwaway
# session with a made-up wallpaper and window: your own desktop is never in them.
# usage: tools/session/demo.sh
if [ -z "$W" ]; then        # started by hand: run this same file as a scenario, then put the film together
    T=$(dirname "$(readlink -f "$0")"); I=$T/../../docs/img; mkdir -p "$I"
    export LANG=tr_TR.UTF-8 OUT=${OUT:-${XDG_CACHE_HOME:-$HOME/.cache}/lokscrn-tests}; F=$OUT/demo
    "$T/run.sh" "$0" | tee /dev/stderr | grep -q "NOT OK\|SHELL" && exit 1
    list(){ ls "$F" | grep "^$1-" | sort -t- -k2 -n | sed "s|^|$F/|"; }
    # the pictures of one part, the last one for longer
    part(){ list "$1" | sed "s/.*/file '&'\nduration 0.04/"; echo "file '$(list "$1" | tail -1)'"; echo "duration $2"; }
    { echo "file '$F/desktop.png'"; echo "duration 0.8"; part a 0.9; part b 0.3; part c 0.8; } > "$F/film.txt"
    ffmpeg -v error -y -f concat -safe 0 -i "$F/film.txt" -vf "fps=25,scale=840:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle" "$I/demo.gif"
    for n in locked password; do magick "$F/$n.png" -resize 1280x -strip "$I/$n.png"; done
    ls -l "$I"; exit
fi

# time runs SLOW times slower, so that there is a picture for every 1/25 s of the film
SLOW=4
magick -size 1920x1080 xc: -sparse-color barycentric '0,0 #ff9a6b 1920,0 #c2569b 0,1080 #3b5bdb 1920,1080 #1b1f5e' "$W/wall.png"
for k in picture-uri picture-uri-dark; do gsettings set org.gnome.desktop.background $k "file://$W/wall.png"; done
sleep 1.5
film(){ frames "$1" "$2" $(seq 40 $((40 * SLOW)) "$3"); sleep "$(($3 / 1000 + 1))"; }
shot desktop
js "imports.gi.St.Settings.get().slow_down_factor=$SLOW;1"
js 'press(32);1'; sleep .5       # well before locking: a key press opens the password field
film a 'Main.screenShield.lock(true)' 6400; expect "locks" "locked ours"
shot locked
film b '[..."dogru"].forEach((c,i)=>GLib.timeout_add(0,i?1100+350*i:1,()=>{press(c.charCodeAt(0));return false}))' 3400
shot password
film c 'press(imports.gi.Clutter.KEY_Return)' 5600; expect "unlocks" "open stock"
