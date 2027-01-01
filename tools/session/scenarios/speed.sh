# The speed setting also counts for what moves in the island
mouse; player song
# how long the card takes to open and the row to make room, in ms
js "globalThis.now=()=>imports.gi.GLib.get_monotonic_time()/1000;globalThis.took=(run,at)=>{let a=0;globalThis.MS_=0;const id=global.stage.connect('after-paint',()=>{const p=at();if(p>0&&!a)a=now();if(p>=1){MS_=now()-a;global.stage.disconnect(id)}});run()};1"
for s in 200 50; do set_lokscrn animation-speed $s; calm 4
js "took(()=>$CARD.open(0),()=>$CARD.progress);1"; sleep 1.2; js "globalThis.CARD_$s=MS_;1"
js "$SCENE.closeCard();1"; sleep .9; js "took(()=>news('Mail'),()=>$SCENE._row._on.news);1"; sleep 1.2; js "globalThis.ROW_$s=MS_;noNews('Mail');1"; unlock 3.5; done
expect_js "the card takes 140 ms at double speed, 560 at half" "const a=CARD_200,b=CARD_50;a>90&&a<220&&b>480&&b<680?true:a+' '+b"
expect_js "the row 160 and 640" "const a=ROW_200,b=ROW_50;a>100&&a<240&&b>550&&b<760?true:a+' '+b"
calm; expect_js "and so does everything else" "[...$SCENE._row._details,...$SCENE._card._details,$SCENE._roll].every(d=>(d._glide??d)._speed===.5)"; unlock 3.5
expect "unlocks" "open stock user"
