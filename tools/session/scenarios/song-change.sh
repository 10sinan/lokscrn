# The next song, pause and seeking: in the closed island and in the card
R="$SCENE._row"; mouse; player song; js 'news("Mail");1'; calm; slowly 5; awake
js "globalThis.T0=$R._buttonIcon.icon_name;1"; media song Next; sleep .5; shot row-early; sleep .1
expect_js "row: the new song is there, the old one still leaving" "$R._songChange._old!==null&&$R._cover._icons.length===2&&$R._song.text.startsWith('A Remark')"
media song Next; media song Next; media song Next; sleep .2; expect_js "skipping fast leaves one old text" "$R._song.get_parent().get_n_children()===2&&$R._cover._icons.length<=4"
sleep 2; awake; expect_js "then all is over" "$R._songChange._old===null&&$R._cover._icons.length===1&&$R._song.opacity===255&&$R._button.translation_x===0&&!$R._song.get_parent().has_clip"
media song PlayPause; sleep .2; js "globalThis.S=$R._buttonIcon.scale_x;1"; sleep 1; expect_js "the pause button shrinks and grows" "S<1&&$R._buttonIcon.scale_x===1&&$R._buttonIcon.opacity===255&&$R._buttonIcon.icon_name!==T0"
media song PlayPause; slowly 1; sleep .5; point $(where "$R._song"); expect_js "the card is open" "$(card 1)"; slowly 5
js "globalThis.B=$CARD._next.x+' '+$CARD._next.y;1"; media song Next; sleep .6; shot card-early
expect_js "card: the same" "$CARD._titleChange._old!==null&&$CARD._cover._icons.length===2&&$CARD._next.x+' '+$CARD._next.y===B"
sleep 1.6; js "globalThis.F0=$CARD._fill.width;1"; media song Quirk seek; sleep .4
js "globalThis.F1=$CARD._fill.width;1"; sleep 1.9; expect_js "seeking: the line glides" "const f=$CARD._fill.width,l=$CARD._line.width;F1>F0&&F1<f-20&&Math.abs(f/l-192/225)<.03?true:[F0,F1,f,l].join()"
media song Next; sleep .2; slowly 1; unlock; expect "unlocks in the middle of it" "open stock user"; quiet
