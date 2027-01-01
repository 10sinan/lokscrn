# A new minute: only the digits that changed move
ROLL="$SCENE._roll"; mouse; calm; fake_time 09:58; shot before; slowly 5
js "globalThis.AT=$SCENE._parts.map(p=>p.x);1"
frames roll "tick('09:59')" 100 700 1000 1300 1900; sleep .9
expect_js "one part rolls, the text is already the new one" "$ROLL._rolling.length===1&&!$ROLL._rolling[0].whole&&$SCENE._parts[2].text==='59'"
expect_js "nothing else moves" "$SCENE._parts.every((p,i)=>p.x===AT[i])"
sleep 1.6; expect_js "then it is over" "$ROLL._rolling.length===0&&$SCENE._parts.every(p=>p.opacity===255&&!p.has_clip)"; shot after
js "tick('10:00');1"; sleep .9; expect_js "on the hour hours and minutes roll" "$ROLL._rolling.length===2&&$ROLL._rolling.every(r=>r.whole)"
js "tick('10:01');1"; sleep .2; expect_js "the next minute cuts it short" "$ROLL._rolling.length===1&&$SCENE._parts[0].opacity===255&&$SCENE._parts[0].text==='10'"; sleep 2.4
awake; js "tick('9:59');1"; sleep 2.6; js "globalThis.X=$SCENE._parts[2].x;tick('10:00');1"; sleep .1
expect_js "with one digit more the clock glides to its new place" "const x=$SCENE._parts[2].x;x-X<30?true:x+' '+X"; sleep 2.6; shot ten
expect_js "and stands centred" "const p=$SCENE._parts,m=Main.layoutManager.primaryMonitor;Math.abs(p[0].x+(p[2].x+p[2].width)-2*m.x-m.width)<=2"
awake; js "tick('10:01');1"; sleep .3; real_time; slowly 1; unlock; expect "unlocks in the middle of it" "open stock user"; quiet
