#!/bin/bash
# Runs one scenario in a throwaway GNOME session (own home, session bus and a fake login service).
# Your real session is never touched.
# usage: tools/session/run.sh tools/session/scenarios/NAME.sh
#   DAMLA test with this copy of Damla's extension folder instead of the installed one
#   PACK  test this built package instead of extension/
#   EXTS  enabled extensions, in order    EXTRA  names of installed extensions to copy in    MON  monitor sizes, e.g. "1920x1080 1280x720"
T=$(dirname "$(readlink -f "$0")"); P=$(readlink -f "$T/../.."); S=$(readlink -f "$1"); N=$(basename "$S" .sh)
MON=${MON:-$(sed -n "s/^# MON=//p" "$S")}
W=${OUT:-${XDG_CACHE_HOME:-$HOME/.cache}/lokscrn-tests}/$N; rm -rf "$W"
E=$W/home/.local/share/gnome-shell/extensions; mkdir -p "$E" "$W/rt" "$W/svc"; chmod 700 "$W/rt"
cp -r "$T/driver@test" "$E/"
L=$E/lokscrn@10sinan.github.io
if [ -n "$PACK" ]; then
    unzip -q "$PACK" -d "$L" || { echo "[$N] NOT OK - cannot unpack $PACK"; exit 1; }
else
    cp -r "$P/extension" "$L"; mkdir -p "$L/locale/tr/LC_MESSAGES"; msgfmt -o "$L/locale/tr/LC_MESSAGES/lokscrn.mo" "$P/po/tr.po"
fi
glib-compile-schemas "$L/schemas"
D=damla@10sinan.github.io; DAMLA=${DAMLA:-$HOME/.local/share/gnome-shell/extensions/$D}
[ -d "$DAMLA" ] && cp -rL "$DAMLA" "$E/$D" && glib-compile-schemas "$E/$D/schemas"
for x in $EXTRA; do cp -r "$HOME/.local/share/gnome-shell/extensions/$x" "$E/"; done      # more of your own extensions
service(){ printf '[D-BUS Service]\nName=%s\nExec=%s\n' "$1" "$2" > "$W/svc/$1.service"; }
service ca.desrt.dconf /usr/libexec/dconf-service
service org.gnome.Shell.Screencast "/usr/bin/gjs -m /usr/share/gnome-shell/org.gnome.Shell.Screencast"
service org.gnome.Shell.Extensions "/usr/bin/gjs -m /usr/share/gnome-shell/org.gnome.Shell.Extensions"
cat > "$W/bus.conf" <<XML
<!DOCTYPE busconfig PUBLIC "-//freedesktop//DTD D-Bus Bus Configuration 1.0//EN" "http://www.freedesktop.org/standards/dbus/1.0/busconfig.dtd">
<busconfig><type>session</type><listen>unix:tmpdir=/tmp</listen><servicedir>$W/svc</servicedir>
<policy context="default"><allow send_destination="*" eavesdrop="true"/><allow eavesdrop="true"/><allow own="*"/></policy></busconfig>
XML
timeout -k 3 "${LIMIT:-50}" env -i PATH="$PATH" LANG="${LANG:-C.UTF-8}" USER="$USER" LOGNAME="$USER" HOME="$W/home" \
    XDG_RUNTIME_DIR="$W/rt" XDG_CONFIG_HOME="$W/home/.config" XDG_DATA_HOME="$W/home/.local/share" XDG_CACHE_HOME="$W/home/.cache" \
    XDG_CURRENT_DESKTOP=GNOME XDG_SESSION_TYPE=wayland W="$W" T="$T" EXTS="$EXTS" MON="$MON" \
    dbus-run-session --config-file="$W/bus.conf" -- bash "$T/inner.sh" "$S" > "$W/result.txt" 2>&1
grep -E "^(ok|NOT OK|SHELL)" "$W/result.txt" | sed "s/^/[$N] /"
grep -q '^done' "$W/result.txt" || echo "[$N] NOT OK - did not finish, see $W"
