# The first time something shows up it already has its right width
fits(){ echo "Math.abs($SCENE._row._widths.$1-$SCENE._row._slots.$1.get_preferred_width(-1)[1])<1||[$SCENE._row._widths.$1,$SCENE._row._slots.$1.get_preferred_width(-1)[1]].join()"; }
calm; expect_js "an icon counts before it has ever been shown" "$SCENE._row._widths.low>$SCENE._row._lowIcon.icon_size"
battery 1 64; sleep .8; expect_js "charger" "$(slot power)&&($(fits power))"; unlock
battery 2 70; calm; battery 2 15; sleep .8; expect_js "low battery" "$(slot low)&&($(fits low))"; js 'news("Mail");1'; sleep .8; expect_js "notification" "$(slot news)&&($(fits news))"
player song; sleep .6; expect_js "music" "$(slot music)&&($(fits music))"; unlock; expect "unlocks" "open stock user"
