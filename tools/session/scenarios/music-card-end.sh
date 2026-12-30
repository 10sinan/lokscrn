# Everything that ends the music card
G=org.gnome.desktop.notifications; mouse; player song
open(){ point 300 700 .7; point $(where "$SCENE._row._song") 1.3; expect_js "$1: the card is open" "$(card 1)"; }
calm; open "stop between songs"; media song Quirk gap; js "globalThis.LOW=1;globalThis.AP=global.stage.connect('after-paint',()=>{LOW=Math.min(LOW,$CARD.progress)});1"
media song Next; sleep 1.5; expect_js "it stays open" "LOW===1&&$(card 1)&&$CARD._title.text.startsWith('A Remark')"; js 'global.stage.disconnect(AP);1'; media song Quirk gap
keys 'r' .8; shot typing; expect_js "a key opens the password field instead" "$SCENE._open===1&&$(card 0)"
keys '~' .8; expect_js "and it does not come back by itself" "$SCENE._open===0&&$(card 0)"
open "hidden app"; gsettings set $G show-in-lock-screen false; sleep .7; expect_js "music kept off the lock screen goes at once" "$(card 0)&&!$(slot music)"
gsettings set $G show-in-lock-screen true; sleep .6; open "charger"; battery 1 64; sleep .6; shot charger; expect_js "the charger waits below it" "$(card 1)"
point 300 700; sleep 2.5
open "dark"; js 'const s=Main.screenShield;s._activateFade(s._shortLightbox,300);s._activateFade(s._longLightbox,300);1'; sleep 1; expect_js "it closes in the dark" "$(card 0)"
A=$(asked song); sleep 1.3; check "and nobody asks any more" "$(asked song)" "$A"
open "unlocked from outside"; js "globalThis.SEEN=0;globalThis.AP=global.stage.connect('after-paint',()=>{const s=$SCENE;if(s?._card)SEEN++});1"
unlock_outside 3; expect "unlocks from outside" "open stock user"; expect_js "with the card on screen" "SEEN>5"; js 'global.stage.disconnect(AP);1'
gsettings set org.gnome.desktop.interface enable-animations false; lock 1; keys '~' .4; open "no animations"
kill $PLAYERS; PLAYERS=; sleep .5; expect_js "the player quits" "$(card 0)&&!$(slot music)"; unlock 1.2; expect "unlocks" "open stock user"
