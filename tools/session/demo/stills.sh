# The locked screen with different settings.
source "$T/demo/lib.sh"
set_(){ gsettings --schemadir "$HOME/.local/share/gnome-shell/extensions/lokscrn@10sinan.github.io/schemas" set org.gnome.shell.extensions.lokscrn "$@"; }
# still NAME PALETTE SIZE LAYOUT DATE
still(){
    wallpaper "$2"; set_ clock-size "$3"; set_ clock-layout "$4"; set_ date-position "$5"; js 'press(32);1'; sleep 1
    js 'Main.screenShield.lock(true);1'; sleep 2; expect "$1: locks" "locked ours"; shot "$1"
}
windows
still island dusk medium row island
keys 'r' .8; keys 'igh' .5; shot open; js 'press(imports.gi.Clutter.KEY_Return);1'; sleep 1.6; shot wrong; unlock 1.6
js 'news("Mail");news("Mail");news("Chat","user-available-symbolic");1'; still news lagoon medium row island; unlock 1.6; js 'noNews("Mail");noNews("Chat");1'
wallpaper dawn; js 'Main.screenShield.lock(true);1'; sleep 2.2; battery 1 64; sleep .8; shot charger; unlock 1.6
player song; still music ember medium row island; mouse; point $(where "$SCENE._row._song"); shot card; unlock 1.6; kill $PLAYERS; sleep .5
still below lagoon medium row below; unlock 1.6
still beside dawn medium row beside; unlock 1.6
still stacked night large stack island; unlock 1.6
still large ember large row below; unlock 1.6; expect "unlocks" "open stock"
