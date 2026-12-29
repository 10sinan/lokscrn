# Every date position with music, and each part switched off
player song; js 'news("Mail");1'; battery 2 15
for p in island below beside; do set_lokscrn date-position $p; calm; shot $p
expect_js "$p: song and date are both there" "$(slot music)&&$SCENE._dateLabel.opacity===255"; unlock; done
set_lokscrn date-position below; set_lokscrn show-music false; calm; shot dot; expect_js "without music, date below: just the dot" "$(slot date)&&!$SCENE._row._date.visible&&$SCENE._dot.opacity===255"; unlock
set_lokscrn date-position island; set_lokscrn show-notifications false; set_lokscrn show-battery false; calm
expect_js "all off: as before" "$(slot date)&&!$(slot music)&&!$(slot news)&&!$(slot low)"; battery 1 70; sleep .5; expect_js "the charger too" "$(slot date)"
unlock; expect "unlocks" "open stock user"
gsettings set org.gnome.desktop.interface enable-animations false; set_lokscrn show-music true; set_lokscrn show-notifications true; js 'news("Mail");1'; lock 1; keys '~' .4; expect_js "without animations" "$(slot music)&&$(slot news)"; unlock 1.2; expect "unlocks" "open stock user"
