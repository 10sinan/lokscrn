# The other layouts, and a minute that ends while the screen goes dark
ROLL="$SCENE._roll"; set_lokscrn clock-size large; set_lokscrn clock-layout stack; calm; fake_time 23:08; slowly 5; shot stack-before
frames stack "tick('23:09')" 60 1000; sleep 2.6; expect_js "stacked: it ends in place" "$ROLL._rolling.length===0&&$SCENE._parts[2].text==='09'"; shot stack-after
js "tick('23:10');globalThis.BEFORE=$ROLL._rolling.length;Main.screenShield._activateFade(Main.screenShield._longLightbox,300);globalThis.AFTER=$ROLL._rolling.length;1"
expect_js "going dark ends it at once" "BEFORE===1&&AFTER===0?true:BEFORE+' '+AFTER"
slowly 1; real_time; unlock; expect "unlocks" "open stock user"; quiet
