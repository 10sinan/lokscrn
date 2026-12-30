# The music card with a click beside its buttons, the last song and a radio station
mouse; player song; calm; point $(where "$SCENE._row._song"); expect_js "open" "$(card 1)"; NEXT=$(where "$CARD._next")
click $(where "$CARD._title"); expect_js "a click beside the buttons does nothing" "$SCENE._open===0&&$(card 1)"
media song Quirk last; sleep .4; click $NEXT; shot last; expect_js "no next song: the button is dim and does nothing" "$CARD._title.text==='Harbour Lights'&&$SCENE._open===0&&!$CARD._next.reactive"; media song Quirk last
media song Quirk radio; sleep .4; shot radio; expect_js "without a length there is no line" "$(card 1)&&!$CARD._line.visible&&!$CARD._elapsed.visible"; media song Quirk radio
unlock; expect "unlocks" "open stock user"
