# Shared by film.sh and stills.sh, on top of ../lib.sh

# wallpaper NAME: hills under a sun, drawn here so that the pictures contain nobody else's work
wallpaper(){
    local sky1 sky2 sun h1 h2 h3 h4
    case $1 in
        dusk)   read -r sky1 sky2 sun h1 h2 h3 h4 <<< "#3b2a7a #ff8a5c #ffe29a #c9527f #8f3b86 #55307d #2a1f56";;
        lagoon) read -r sky1 sky2 sun h1 h2 h3 h4 <<< "#0f7c8f #b8f2d0 #fff6c2 #4cc3a5 #1f9a94 #13697d #0b3f5c";;
        dawn)   read -r sky1 sky2 sun h1 h2 h3 h4 <<< "#6aa8f7 #ffd9c7 #ffffff #f7a8b8 #c583c9 #7f6bc4 #45469a";;
        night)  read -r sky1 sky2 sun h1 h2 h3 h4 <<< "#0b1040 #5a3fb0 #f4f0ff #4a3aa8 #33308c #1f2268 #10133f";;
        ember)  read -r sky1 sky2 sun h1 h2 h3 h4 <<< "#7a1f3d #ffb347 #fff1c1 #f2703f #c7403f #842a45 #451a38";;
    esac
    cat > "$W/$1.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="$sky1"/><stop offset=".75" stop-color="$sky2"/></linearGradient></defs>
<rect width="1920" height="1080" fill="url(#s)"/><circle cx="1330" cy="430" r="130" fill="$sun"/>
<path fill="$h1" d="M0 640 C300 480 520 560 800 640 S1400 720 1920 500 V1080 H0Z"/><path fill="$h2" d="M0 760 C360 820 620 600 980 720 S1620 860 1920 680 V1080 H0Z"/>
<path fill="$h3" d="M0 860 C260 760 640 900 960 860 S1560 760 1920 880 V1080 H0Z"/><path fill="$h4" d="M0 960 C420 900 760 1010 1100 960 S1660 920 1920 1000 V1080 H0Z"/></svg>
SVG
    magick "$W/$1.svg" "$W/$1.png"
    for k in picture-uri picture-uri-dark; do gsettings set org.gnome.desktop.background $k "file://$W/$1.png"; done
}

# our own windows instead of the one of the tests, side by side; no notice about the tests' unsafe mode
windows(){
    gsettings --schemadir "$HOME/.local/share/gnome-shell/extensions/damla@10sinan.github.io/schemas" set org.gnome.shell.extensions.damla language en 2>/dev/null; sleep 1
    js 'Main.messageTray.getSources().forEach(s=>s.destroy());1'
    kill $WN 2>/dev/null; gjs -m "$T/demo/windows.js" >/dev/null 2>&1 & WN=$!; sleep 1.5
    js 'global.get_window_actors().map(a=>a.meta_window).forEach(w=>w.title==="Chat"?w.move_frame(true,1130,420):w.move_frame(true,250,200));1'; sleep .4
}
