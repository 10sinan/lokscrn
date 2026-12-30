#!/bin/bash
# inside the private session bus; $1 = scenario
dbus-daemon --session --nofork --print-address=3 3>"$W/sysaddr" >/dev/null 2>&1 & SB=$!
for i in $(seq 50); do [ -s "$W/sysaddr" ] && break; sleep .05; done
export DBUS_SYSTEM_BUS_ADDRESS=$(head -1 "$W/sysaddr") XDG_SESSION_ID=t1 WAYLAND_DISPLAY=lokscrn-test
gjs -m "$T/mock.js" 2>"$W/mock.log" & MK=$!
for i in $(seq 60); do grep -q up "$W/mock.log" && break; sleep .05; done
gsettings set org.gnome.shell enabled-extensions "${EXTS:-['driver@test','damla@10sinan.github.io','lokscrn@10sinan.github.io']}"
gsettings set org.gnome.shell disable-user-extensions false
gsettings set org.gnome.shell welcome-dialog-last-shown-version '99'
gsettings set org.gnome.desktop.interface clock-format 24h
gnome-shell --headless --no-x11 --wayland-display lokscrn-test $(for m in ${MON:-1920x1080}; do echo --virtual-monitor $m; done) \
    --force-animations >"$W/shell.log" 2>&1 & GS=$!
source "$T/lib.sh"
for i in $(seq 100); do ev 1 | grep -q '^(true' && break; kill -0 $GS 2>/dev/null || { echo "SHELL DIED"; exit 1; }; sleep .15; done
gjs -m "$T/win.js" >/dev/null 2>&1 & WN=$!
sleep 1.8; ev 'Main.overview.hide();1' >/dev/null; sleep .7; keyboard
source "$1"
echo done
kill $PLAYERS $WN $GS $MK $SB 2>/dev/null; wait $GS 2>/dev/null
