# GNOME's own media controls are not drawn, so they must not react either
player quiet; mouse; lock
BOX='Main.screenShield._dialog._notificationsBox'
AT=$(where "[...$BOX._players.values()][0]?._playPauseButton"); echo "GNOME's button is at $AT"
expect_js "GNOME knows the player" "$BOX._players.size===1"
click $AT; check "a click on GNOME's invisible button does nothing" "$(playing quiet)" Playing
expect_js "and it opens the password field instead" "Main.screenShield._dialog._activePage===Main.screenShield._dialog._promptBox"
expect_js "the keyboard cannot reach it" "!$BOX.mapped"
media quiet Next; js 'news("Chat");1'; sleep .5; expect_js "still hidden after news" "!$BOX.mapped"
unlock; expect "unlocks" "open stock user"
# turned off while locked: GNOME's own controls come back
lock; js 'Main.extensionManager.disableExtension("lokscrn@10sinan.github.io");1'; sleep 1.5
expect "GNOME's screen" "locked stock"; expect_js "GNOME's controls are back" "$BOX.mapped&&$BOX.opacity===255"; unlock
gnome-extensions enable lokscrn@10sinan.github.io; sleep 1
# a notification still wakes a dark screen, if the user wants banners at all
wake(){ js 'const d=Main.screenShield._dialog;globalThis.WOKEN=0;d._wakeId??=d.connect("wake-up-screen",()=>WOKEN++);news("Mail");1'; sleep .5; }
gsettings set org.gnome.desktop.notifications show-banners true; lock; expect "locked again" "locked ours"
wake; expect_js "a notification still wakes the screen" "WOKEN>0"
gsettings set org.gnome.desktop.notifications show-banners false; wake; expect_js "not without banners" "WOKEN===0"
unlock; expect "unlocks" "open stock user"
