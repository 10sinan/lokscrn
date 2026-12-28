FIELD='Main.screenShield._dialog._authPrompt._passwordEntry.clutter_text.has_key_focus()'
lock; keys 'ya' .8; js 'Main.layoutManager.emit("monitors-changed");1'; sleep .5; keys 'b' .6
expect "a monitor change gives GNOME's screen" "locked stock"; expect_js "the field keeps the keyboard" "$FIELD"
unlock; expect "and it unlocks" "open stock user"
lock; gsettings set org.gnome.shell enabled-extensions "['driver@test','damla@10sinan.github.io']"; sleep 1.7
expect "turned off while locked" "locked stock"; expect_js "the field keeps the keyboard" "$FIELD"
unlock; expect "and it unlocks" "open stock user"
