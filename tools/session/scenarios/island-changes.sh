# Sources that change under way: a player taken away and back, an uncertain battery, unlocking from outside
G=org.gnome.desktop.notifications; player song
calm; expect_js "music" "$(slot music)"
media song ToggleCanPlay; sleep .6; expect_js "a player that cannot play is gone" "!$(slot music)"
media song ToggleCanPlay; sleep .6; expect_js "and comes back" "$(slot music)"
gsettings set $G show-in-lock-screen false; sleep .6; expect_js "it still obeys the user's choice" "!$(slot music)"
battery 0 64; sleep .3; battery 1 64; sleep .6; expect_js "the charger is noticed after an unknown state" "$(slot power)"; sleep 3
# GNOME leaves the lock screen mode while our picture is still there
js "globalThis.SEEN=0;globalThis.N=0;globalThis.AP=global.stage.connect('after-paint',()=>{const s=$SCENE;if(s?._row){N++;if(s._row._slots.music.visible)SEEN++}});1"
unlock_outside; expect "unlocks from outside" "open stock user"
expect_js "a player kept off the lock screen is not seen on the way out" "N>5&&SEEN===0?true:SEEN+' of '+N"
js 'global.stage.disconnect(AP);1'; calm; expect "locks again" "locked ours"; unlock; expect "unlocks" "open stock user"
