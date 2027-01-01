# GNOME's own lock screen takes over while small changes are under way
mouse; player song
moving(){ awake; slowly 15; js "$SCENE._wall.notify('clock');$SCENE._roll.start($SCENE._parts.slice(0,1).map(label=>({label,before:'77',widthBefore:1,width:1})));news('Mail');1"; media song Next; media song PlayPause; sleep .2; expect_js "(they are)" "!($STILL)&&$SCENE._roll._rolling.length===1"; }
calm; moving; replug; slowly 1; expect "a monitor change" "locked stock"; sleep .5; quiet; unlock; expect "unlocks" "open stock user"
calm; moving; js 'Main.extensionManager.disableExtension("lokscrn@10sinan.github.io");1'; slowly 1; expect "turned off" "locked stock"; sleep .5; quiet; unlock; expect "unlocks" "open stock user"
