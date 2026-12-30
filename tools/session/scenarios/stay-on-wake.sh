# "Stay on while charging" after the screen has been dark, and switched off again
LIT="!Main.screenShield.active"; SLEEP='Main.screenShield._loginManager.emit("prepare-for-sleep"'
set_lokscrn stay-on-charging true; battery 1 50; lock 3; js "$SLEEP, true);1"
expect "going to sleep: dark all the same" "locked ours unlock-dialog dark"; expect_js "and sleep may go on" "Main.screenShield.active"
js "$SLEEP, false);1"; sleep .6; expect "awake: lit" "locked ours unlock-dialog lit"; expect_js "and stays so" "$LIT"
battery 2 50; sleep 11; expect "on battery: dark" "locked ours unlock-dialog dark"; keys 'y'; expect_js "touched: lit, but not for long" "Main.screenShield.active&&!Main.screenShield._shortLightbox.active"
battery 1 50; sleep .5; expect_js "plugged in: stays lit" "$LIT"; sleep 11; expect "still" "locked ours unlock-dialog lit"
set_lokscrn stay-on-charging false; sleep 11; expect "switched off: dark" "locked ours unlock-dialog dark"
unlock; expect "unlocks" "open stock user"
