# The music card with a click beside its buttons, the last song and a radio station
mouse; player song; calm; point $(where "$SCENE._row._song"); expect_js "open" "$(card 1)"; NEXT=$(where "$CARD._next")
click $(where "$CARD._title"); expect_js "a click beside the buttons does nothing" "$SCENE._open===0&&$(card 1)"
media song Quirk last; sleep .4; click $NEXT; shot last; expect_js "no next song: the button is dim and does nothing" "$CARD._title.text==='Harbour Lights'&&$SCENE._open===0&&!$CARD._next.reactive"; media song Quirk last
media song Quirk radio; sleep .4; shot radio; expect_js "without a length there is no line" "$(card 1)&&!$CARD._line.visible&&!$CARD._elapsed.visible"; media song Quirk radio
# a closed island that is wider than the card usually is: the card must not shrink away from the pointer
point 300 700; media song Next; js 'news("Mail");news("Chat");1'; battery 2 9; sleep 3.6; shot wide
point $(where "$SCENE._row._slots.news"); shot wide-left; expect_js "it stays open at the left end" "$(card 1)&&$SCENE._pill.hover"
point 300 700; read -r X Y <<< "$(where "$SCENE._row._button")"; point $((X-18)) $Y; expect_js "and at the right end" "$(card 1)&&$SCENE._pill.hover"
unlock; expect "unlocks" "open stock user"
