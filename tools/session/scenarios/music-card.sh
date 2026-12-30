# The island opens into a card with the song under the pointer
R="$SCENE._row"; mouse; player song; calm
AT=$(where "$R._button"); point $AT; expect_js "the pause button stays put under the pointer" "$(card 0)"
click $AT; check "and works at the first click" "$(playing song)" Paused; click $AT; check "twice" "$(playing song)" Playing
A=$(asked song); SONG=$(where "$R._song"); check "closed, nobody asks for the position" "$(sleep 1.5; asked song)" "$A"
js "globalThis.TOPS=new Set();globalThis.AP=global.stage.connect('after-paint',()=>{const c=$CARD;if(c.actor.visible&&c._elapsed.visible)TOPS.add([c._title.y,c._elapsed.y,c._total.x].join())});1"
frames opening 1 300 450 520 600 680; point $SONG; shot card
expect_js "it opens" "$(card 1)&&$CARD._title.text==='Harbour Lights'&&$CARD._artists.text==='The Paper Boats'"
expect_js "with its line and times" "$CARD._fill.visible&&$CARD._fill.width>0&&$CARD._fill.width<$CARD._line.width&&$CARD._total.text==='3:45'"
js "globalThis.THEN=$CARD._elapsed.text;1"; sleep 1.6; expect_js "the time runs" "$CARD._elapsed.text!==THEN"
expect_js "and everything stands where it stood at first" "TOPS.size===1?true:[...TOPS].join(' / ')"; js 'global.stage.disconnect(AP);1'
click $(where "$CARD._toggle"); check "pause" "$(playing song)" Paused; A=$(asked song); sleep 1.6; check "a paused song is not asked again and again" "$(asked song)" "$A"
click $(where "$CARD._toggle"); check "resume" "$(playing song)" Playing
NEXT=$(where "$CARD._next"); js "globalThis.W0=$CARD.size.width;1"
click $NEXT; shot long; expect_js "next: a long title is cut" "$CARD._title.text.startsWith('A Remark')&&$CARD._title.clutter_text.get_layout().is_ellipsized()&&$SCENE._pill.width===W0"
check "the buttons have not moved" "$(where "$CARD._next")" "$NEXT"
click $(where "$CARD._previous"); expect_js "previous" "$CARD._title.text==='Harbour Lights'"
point 300 700; expect_js "it closes when the pointer leaves" "$(card 0)&&$(slot music)"; A=$(asked song); sleep 1.4; check "and the questions stop" "$(asked song)" "$A"
unlock; expect "unlocks" "open stock user"
