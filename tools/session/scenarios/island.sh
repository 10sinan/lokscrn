# What the island shows while locked; percentages as Damla's language writes them
R="$SCENE._row"; mouse
look(){ js "MS.notify_absolute_motion(GLib.get_monotonic_time(),300+Math.random()*50,700);1"; sleep .5; shot "$1"; }      # awake
calm; look date; expect_js "just the date" "$(slot date)&&!$(slot news)&&!$(slot low)&&!$(slot music)&&!$(slot power)"
AT=$(where "$SCENE._pill"); click $AT; expect_js "a click on the island opens the password field" "$SCENE._open===1"; keys '~' .8
js 'news("Mail");news("Mail");news("Chat","user-available-symbolic");news("Hidden","dialog-error-symbolic",false);1'; sleep .6; look news
expect_js "notifications: two apps, three in all, the hidden app left out" "$(slot news)&&$R._newsCount.text==='3'&&$R._newsIcons.filter(i=>i.visible).length===2"
expect_js "no words from them" "!JSON.stringify((f=>f(f,Main.screenShield.actor))((f,a)=>[a.mapped&&a.text||'',a.get_children().map(c=>f(f,c))])).includes('Secret')"
battery 1 64; sleep .7; look charger; expect_js "charger plugged in" "$(slot power)&&!$(slot date)&&['64%','%64'].includes($R._powerText.text)"
sleep 3; expect_js "and the date is back" "$(slot date)&&!$(slot power)"
battery 2 18; sleep .7; expect_js "pulled out" "$(slot power)&&!$(slot low)"; sleep 3; look low; expect_js "low battery stays" "$(slot low)&&$(slot date)&&['18%','%18'].includes($R._lowText.text)"
player song; sleep .6; look music; expect_js "music takes the middle" "$(slot music)&&!$(slot date)&&$R._song.text==='Harbour Lights – The Paper Boats'"
expect_js "and the date moves below the clock" "$SCENE._dateLabel.opacity===255&&$SCENE._dateLabel.y>$SCENE._parts[0].y"
click $(where "$R._button"); check "the button pauses" "$(playing song)" Paused; look paused
expect_js "without opening the password field" "$SCENE._open===0"; expect_js "the song stays" "$(slot music)"
click $(where "$R._button"); check "and resumes" "$(playing song)" Playing
media song Next; sleep .6; look long; expect_js "a long title is cut" "$SCENE._pill.width<900&&$R._song.clutter_text.get_layout().is_ellipsized()"
AT=$(where "$R._button"); click 300 700; expect_js "a click next to the island opens the password field" "$SCENE._open===1&&!$R._button.mapped"
click $AT; check "where the button was, nothing reacts" "$(playing song)" Playing
unlock; expect "unlocks" "open stock user"
