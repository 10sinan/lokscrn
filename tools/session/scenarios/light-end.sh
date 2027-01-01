# The light from the music when the screen is unlocked in the middle of it, and a cover that comes after its song
mouse; player song; cover blue 3c78d8; cover purple a040e0
art(){ media song Quirk "file://$W/$1.png"; }
# what the picture looks like, before and after the scene is frozen for unlocking
js "globalThis.LOOK=()=>{const g=$GLOW;return JSON.stringify([!!g._effect,g._under.hue,g._over?.hue??null,Math.round(g._radius)])};
globalThis.freezing=()=>{const s=$SCENE,f=s.freeze;s.freeze=()=>{globalThis.MID=[!!s._timeline,!!s._glow._next,s._glow._glide.running];globalThis.BEFORE=LOOK();f.call(s);s.settleDetails();globalThis.AFTER=LOOK()}};1"
slowly 4; lock 2; js 'freezing();1'; unlock_outside .1; slowly 1
expect_js "unlocked while it still locks: the waiting colour does not flash up" "MID[0]&&MID[1]&&BEFORE===AFTER&&!JSON.parse(AFTER)[0]?true:JSON.stringify([MID,BEFORE,AFTER])"
sleep 2; expect "and it is unlocked" "open stock user"
calm; awake; sleep 1; js 'freezing();1'; slowly 4; art purple; sleep 1.6; unlock_outside .1; slowly 1
expect_js "unlocked while it spreads: the picture stays as it is" "MID[2]&&BEFORE===AFTER?true:JSON.stringify([MID,BEFORE,AFTER])"
sleep 2; expect "and it is unlocked" "open stock user"
calm; awake; sleep 1; expect_js "(a colour)" "!!$GLOW._effect&&!$GLOW._over"
js "const g=$GLOW;globalThis.LOW=0;const spread=g._spread;g._spread=t=>{if(!t.strength)LOW++;spread.call(g,t)};g.follow({cover:''},false);1"; sleep .8; awake; art blue; sleep 2
expect_js "a cover that comes after its song: the old colour stays until then" "LOW===0&&Math.round($GLOW._under.hue*360)===217?true:[LOW,$GLOW._under.hue*360]"
awake; js "$GLOW.follow({cover:''},false);1"; sleep 2.8; expect_js "a song without one: no light" "LOW===1&&!$GLOW._effect?true:LOW"
unlock; expect "unlocks" "open stock user"; quiet
