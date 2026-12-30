# "Stay on while charging": lit while plugged in, dark some time after the charger is pulled out
LIT="!Main.screenShield.active"      # GNOME switches the display off only once this is true
set_lokscrn stay-on-charging true; battery 1 50; lock 14
expect "plugged in: lit after 14 s" "locked ours unlock-dialog lit"; expect_js "and the display is not told to switch off" "$LIT"
js 'Main.screenShield._onStatusChanged(3);1'; sleep 1; expect "GNOME's idle time does not matter" "locked ours unlock-dialog lit"; expect_js "no fade has begun" "!Main.screenShield._longLightbox.visible"
battery 2 50; sleep 4; expect "pulled out: lit for the moment" "locked ours unlock-dialog lit"; sleep 7.5
expect "then dark" "locked ours unlock-dialog dark"; expect_js "and the display may go off" "Main.screenShield.active"
unlock; expect "unlocks" "open stock user"
