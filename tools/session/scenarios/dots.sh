# Live password: our dots in the field, falling when it was wrong, a check mark when it was right
mouse; lock; sample
keys 'a' .8; ours "typed characters are our dots" true
js 'S.length=0;1'; keys 'bcd' .8
expect_js "a typed dot drops in" 'S.some(s=>s.up>0)'
expect_js "where GNOME draws its own" "$LIVE._dots.size===4&&$PLACED"
keys 'efgh' .8; key BackSpace; key BackSpace
expect_js "deleting takes them away" "$LIVE._dots.size===6&&$PLACED"
js 'globalThis.W=S.at(-1).w; S.length=0;1'; paste x 300; keys 'yz' .6
expect_js "only a few drop at once" 'const n=Math.max(...S.map(s=>s.moving));n>0&&n<=6?true:n'
expect_js "a long password: only what is inside the field" "$LIVE._dots.size<25&&$PLACED"
expect_js "the island keeps its width while typing" 'S.length>5&&S.every(s=>s.w===W)?true:JSON.stringify([W,...new Set(S.map(s=>s.w))])'
sleep .3; js 'S.length=0;1'; keys 'k' .5; expect_js "past the edge of the field they drop in too" 'S.some(s=>s.up>0)'
fake_time 9:41; sleep .5; js 'S.length=0;1'; sleep 1; check "nothing is drawn while nothing changes" "$(ev S.length)" "(true, '0')"; real_time
key Home; expect_js "scrolled to the start" "$LIVE._dots.has(0)&&$PLACED"; key End
expect_js "and to the end" "$LIVE._dots.has(308)&&$PLACED"
js "$FIELD_.clutter_text.set_selection(0,-1);1"; sleep .4; ours "a selection keeps our dots" true; shot selection
js "const t=$FIELD_.clutter_text,f=t.position_to_coords;globalThis.ASKED=0;t.position_to_coords=i=>{ASKED++;return f.call(t,i)};$FIELD_.password_visible=true;1"; sleep .5
ours "the peek button: GNOME's text" false
keys 'q' .5; expect_js "no dots then, and no places asked" "$LIVE._dots.size===0&&ASKED===0?true:ASKED"
js "delete $FIELD_.clutter_text.position_to_coords;$FIELD_.password_visible=false;1"; sleep .5; ours "hidden again: our dots" true
expect_js "nothing moves or waits while nothing changes" "$STILL&&!$LIVE._laterId"
keys 'abc' .5; js 'S.length=0;1'; keys '~' .6
expect_js "Escape only clears" 'S.every(s=>!s.fall.length)&&'"$LIVE"'._dots.size===0'
keys 'a' .6; paste x 60 .5; js 'S.length=0;1'; keys '^' 1.6; shot wrong
expect_js "wrong: they fall, only those that were inside the field" 'const n=Math.max(...S.map(s=>s.fall.length));n>5&&n<25?true:n'
expect_js "below the field" 'const f=S.filter(s=>s.fall.length);Math.max(...f.flatMap(s=>s.fall.map(d=>d[1])))-f[0].fall[0][1]>60'
expect_js "and never across the message" 'S.some(s=>s.msg&&s.fall.length)&&S.every(s=>!s.msg||s.fall.every(([x,y,w])=>x+w<s.msg[0]||x>s.msg[0]+s.msg[2]||y+w<s.msg[1]||y>s.msg[1]+s.msg[3]))'
expect_js "gone within 700 ms" 'const f=S.filter(s=>s.fall.length),ms=Math.round(f.at(-1).t-f[0].t);ms>150&&ms<700?true:ms'
keys 'right' .8; js 'S.length=0;1'; keys '^' 2.4; expect "right password unlocks" "open stock user"
expect_js "a check mark, clearly there for a quarter of a second" 'const c=S.filter(s=>s.check>230),ms=c.length?Math.round(c.at(-1).t-c[0].t):0;ms>=250?true:ms'
echo "ok - check mark seen for $(ev 'const c=S.filter(s=>s.check>230);Math.round(c.at(-1).t-c[0].t)' | grep -oE '[0-9]+' | head -1) ms"
expect_js "nothing of the closed island shows through it" 'S.every(s=>s.check<20||s.inner<8)?true:JSON.stringify(S.filter(s=>s.check>=20&&s.inner>=8).slice(0,3).map(s=>[s.check,s.inner]))'
quiet
