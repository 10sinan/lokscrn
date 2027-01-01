# When a new minute must not move: in the dark, without animations; and the other layouts
ROLL="$SCENE._roll"; set_lokscrn clock-size large; set_lokscrn clock-layout stack; calm; fake_time 23:08; slowly 5; shot stack-before
frames stack "tick('23:09')" 60 1000; sleep 2.6; expect_js "stacked: it ends in place" "$ROLL._rolling.length===0&&$SCENE._parts[2].text==='09'"; shot stack-after
js "tick('23:10');1"; sleep .2; js 'Main.screenShield._activateFade(Main.screenShield._longLightbox,300);1'; sleep .1
expect_js "going dark ends it at once" "$ROLL._rolling.length===0"
slowly 1; sleep 1; expect "dark" "locked ours unlock-dialog dark"; slowly 5; js "tick('23:11');1"; expect_js "in the dark it does not move" "$ROLL._rolling.length===0&&$SCENE._parts[2].text==='11'"
slowly 1; keys '~' 1; js "imports.gi.St.Settings.get().inhibit_animations();1"; expect_js "(animations are off)" "!imports.gi.St.Settings.get().enable_animations"
js "tick('23:12');1"; expect_js "without animations neither" "$ROLL._rolling.length===0&&$SCENE._parts[2].text==='12'&&$SCENE._parts[2].opacity===255"
js "imports.gi.St.Settings.get().uninhibit_animations();1"; real_time; unlock; expect "unlocks" "open stock user"
