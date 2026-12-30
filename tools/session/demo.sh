#!/bin/bash
# Makes the pictures in docs/img/ (needs ffmpeg and ImageMagick). Everything is filmed in throwaway
# sessions with made-up wallpapers and windows: your own desktop is never in them.
# usage: tools/session/demo.sh
T=$(dirname "$(readlink -f "$0")"); I=$T/../../docs/img; mkdir -p "$I"
O=${OUT:-${XDG_CACHE_HOME:-$HOME/.cache}/lokscrn-tests}; export LANG=en_US.UTF-8
R=$({ OUT=$O/damla "$T/run.sh" "$T/demo/film.sh" &
    OUT=$O/plain EXTS="['driver@test','lokscrn@10sinan.github.io']" "$T/run.sh" "$T/demo/film.sh" &
    LIMIT=90 OUT=$O "$T/run.sh" "$T/demo/stills.sh" & wait; })
echo "$R"; grep -q "NOT OK\|SHELL" <<< "$R" && exit 1

# gif FOLDER NAME WIDTH: put the film together
gif(){
    local F=$O/$1/film
    list(){ ls "$F" | grep "^$1-" | sort -t- -k2 -n | sed "s|^|$F/|"; }
    # the pictures of one part, the last one for longer
    part(){ list "$1" | sed "s/.*/file '&'\nduration 0.04/"; echo "file '$(list "$1" | tail -1)'"; echo "duration $2"; }
    { echo "file '$F/desktop.png'"; echo "duration 0.8"; part a 0.9; part b 0.3; part c 0.8; } > "$F/film.txt"
    ffmpeg -v error -y -f concat -safe 0 -i "$F/film.txt" -vf "fps=25,scale=$3:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle" "$I/$2.gif"
}
gif damla demo 960 & gif plain panel 640 &
S=$O/stills
for n in below beside stacked large; do magick "$S/$n.png" -resize 960x -strip -quality 88 "$I/$n.jpg" & done
for n in island open wrong news charger music; do magick "$S/$n.png" -gravity north -crop 420x100+0+0 +repage -strip "$I/$n.png" & done
magick "$S/card.png" -gravity north -crop 420x150+0+0 +repage -strip "$I/card.png" &
wait; ls -l "$I"
