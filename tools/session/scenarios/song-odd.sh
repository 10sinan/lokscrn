# A cover that loads slowly, changes that cut each other short, a song that goes away while it changes
R="$SCENE._row"; mouse; player song; calm; awake; mkfifo "$W/slow.png"
media song Quirk "file://$W/slow.png"; sleep .7; expect_js "the old cover stays until the new one is there" "$R._cover._icons.length===2&&$R._cover._icons[0].opacity===255&&!!$R._cover._waiting"
(timeout 3 cat "$W/cover-song.png" > "$W/slow.png" &) ; sleep 1.2; expect_js "then it takes its place" "$R._cover._icons.length===1&&$R._cover._icons[0].opacity===255"
media song Quirk "file://$W/none.png"; sleep 2.3; expect_js "one that never comes is not waited for" "$R._cover._icons.length===1&&!$R._cover._waiting"
# seen: how opaque the best cover with a picture is; the wait for the late one ends after 1.6 s
media song Quirk "file://$W/cover-song.png"; sleep 2; awake; slowly 3
js "const c=$R._cover;globalThis.LOW=255;const end=GLib.get_monotonic_time()+2.2e6;const seen=()=>Math.max(0,...c.actor.get_children().filter(i=>i.get_first_child()?.content).map(i=>i.opacity));GLib.timeout_add(0,8,()=>{LOW=Math.min(LOW,seen());return GLib.get_monotonic_time()<end});
c.set('file://$W/cover-song.png.2.png',true);GLib.timeout_add(0,120,()=>{c.set('file://$W/never.png',true);return false});1"; sleep 3; slowly 1
expect_js "two covers in a row, the second one late: the first does not fade away meanwhile" "LOW>=250?true:LOW"
awake; keys 'x' .7; media song Next; sleep .3; js "globalThis.HID=[$SCENE._open,$R._cover._icons.length,!!$R._cover._waiting].join();1"; expect_js "behind the password field the cover changes at once" "HID==='1,1,false'?true:HID"; keys '~' .8; media song Next; sleep .8
slowly 5; awake; js "const c=$R._songChange;c.set('One',true);GLib.timeout_add(0,500,()=>{const a=c._old.opacity;c.set('Two',true);globalThis.CUT=[a,c._old.opacity,c._old.text];return false});1"; sleep .8
expect_js "cut short, the text that can be seen goes on leaving" "CUT[0]>50&&Math.abs(CUT[0]-CUT[1])<=2&&CUT[2].startsWith('Harbour')?true:CUT.join()"; sleep 1.5
slowly 1; media song Next; sleep .8; slowly 5; awake; media song Next; sleep .4
js "const r=$R;globalThis.JUMP=[r._button.translation_x];r.update({news:null,music:null,battery:null,charger:false},false);JUMP.push(r._button.translation_x);1"
expect_js "a song that goes away while it changes does not snap" "JUMP[0]!==0&&Math.abs(JUMP[0]-JUMP[1])<=2?true:JUMP.join()"
slowly 1; unlock; expect "unlocks" "open stock user"; quiet
