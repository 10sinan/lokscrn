# Damla's accent colour and language on the lock screen; needs a Damla that has lockScreenStyle()
DS="gsettings --schemadir $HOME/.local/share/gnome-shell/extensions/damla@10sinan.github.io/schemas set org.gnome.shell.extensions.damla"
SCENE='Main.extensionManager.lookup("lokscrn@10sinan.github.io").stateObj._hooks._scene'
DOT="$SCENE._dot.get_theme_node().get_background_color().to_string().slice(0,7)"
LOKS='gsettings --schemadir '$HOME'/.local/share/gnome-shell/extensions/lokscrn@10sinan.github.io/schemas set org.gnome.shell.extensions.lokscrn'
DE='Main.extensionManager.lookup("damla@10sinan.github.io").stateObj'
if [ "$(ev "typeof $DE?.lockScreenStyle")" != "(true, '\"function\"')" ]; then echo "ok - skipped: this Damla has no lockScreenStyle()"; return; fi
$DS accent-color '#ff8a5c'; $DS language tr; sleep 1.2; lock; shot tr
expect_js "the dot has Damla's colour" "$DOT==='#ff8a5c'"
expect_js "the date is in Damla's language" "$SCENE._row._date.text===new Date().toLocaleDateString('tr',{weekday:'long',day:'numeric',month:'long'})"
unlock; expect "unlocks" "open stock user"
$LOKS follow-damla false; sleep .3; lock; shot plain
expect_js "not if the user does not want it: colour" "$DOT==='#6ee09a'"
expect_js "not if the user does not want it: language" "$SCENE._row._date.text.startsWith(new Date().toLocaleDateString('en',{weekday:'long'}))"
unlock; $LOKS follow-damla true
js "$DE.lockScreenStyle=()=>{throw new Error('forced')};1"; lock; expect "an error in Damla does not matter" "locked ours"; expect_js "own colour then" "$DOT==='#6ee09a'"; unlock
js "$DE.lockScreenStyle=()=>({version:2,accent:1});1"; lock; expect "nor a newer version" "locked ours"; unlock
js "$DE.lockScreenStyle=undefined;1"; lock; expect "nor an old Damla" "locked ours"; unlock; expect "unlocks" "open stock user"
# also when Damla's island is not on screen
js "delete $DE.lockScreenStyle;1"; $DS center-enabled false; sleep 1.2; lock
expect_js "without Damla's island: colour" "$DOT==='#ff8a5c'"
expect_js "without Damla's island: language" "$SCENE._row._date.text===new Date().toLocaleDateString('tr',{weekday:'long',day:'numeric',month:'long'})"
unlock; expect "unlocks" "open stock user"
