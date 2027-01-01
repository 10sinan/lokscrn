# The light from the music: it spreads out of the island, the next song's colour over it,
# and leaves the same way; without it nothing is different
mouse; player song; media song ToggleCanPlay; pictures
cover grey 808080; cover yellow f5d020; cover cream f0e0a0; cover cyan 1ec8e0      # nearly opposite to the orange of the first song
calm; awake; bare plain
expect_js "without music there is no effect" "!$GLOW._effect&&$SCENE._tinted.get_effects().length===0"
slowly 2; midway spreading 600; media song ToggleCanPlay; sleep 2.6; awake
expect_js "it spreads: new near the island, not yet there far away" "const a=PIC('spreading'),b=PIC('plain'),[h,s]=HUE(AT(a,960,300)),far=Math.max(...[40,300,1600,1880].map(x=>APART(a,b,x,1050)));Math.abs(h-16)<8&&s>0.25&&far<=2?true:[h,s,far].join()"
bare orange
expect_js "then it is everywhere" "const a=PIC('orange'),b=PIC('plain'),[h]=HUE(AT(a,560,790));Math.abs(h-16)<8&&APART(a,b,560,790)>20&&APART(a,b,1850,1050)>4?true:[h,APART(a,b,560,790),APART(a,b,1850,1050)].join()"
midway next 600; media song Quirk "file://$W/cyan.png"; sleep 2.6; awake
expect_js "the next song spreads over it: cyan near the island, orange far away" "const a=PIC('next'),[h]=HUE(AT(a,960,300)),[f]=HUE(AT(a,560,790));Math.abs(h-187)<12&&Math.abs(f-16)<12?true:[h,f].join()"
expect_js "and no ring in a third colour in between" "const a=PIC('next'),off=(h,to)=>Math.abs((h-to+540)%360-180);let worst=0;for(let y=290;y<=800;y+=5)for(let x=560;x<=960;x+=40){const [h,s]=HUE(AT(a,x,y));if(off(h,16)>25&&off(h,187)>25)worst=Math.max(worst,s)}worst<0.25?true:worst"
slowly 1; media song Quirk "file://$W/grey.png"; sleep 1.8; awake; bare gone
expect_js "a grey cover: the plain picture again, without an effect" "const a=PIC('gone'),b=PIC('plain');!$GLOW._effect&&[[960,300],[560,790],[40,1050]].every(([x,y])=>APART(a,b,x,y)<=1)"
for c in yellow cream; do media song Quirk "file://$W/$c.png"; sleep 1.5; awake; bare $c; sleep .3
js "globalThis.L=LIGHT('$c','plain');1"; echo "# under the clock, $c [mean, worst tile]: $(ev 'JSON.stringify(L)')"
expect_js "$c: tinted, and no brighter under the clock" "const [,s]=HUE(AT(PIC('$c'),800,500));s>0.2&&L.luminance[1]<=1.03&&L.luma[1]<=1.03?true:[s,JSON.stringify(L)].join()"; done
shot cream-seen
fake_time 9:41; sleep .5        # a new minute would be painted
js "globalThis.PAINTS=0;globalThis.ID=global.stage.connect('after-paint',()=>PAINTS++);1"; sleep 1.5
expect_js "at rest nothing is painted and no timer runs" "global.stage.disconnect(ID);PAINTS<=1&&!$GLOW._betweenId&&!$GLOW._lateId&&$RESTS?true:PAINTS"; real_time
awake; media song ToggleCanPlay; sleep 2; expect_js "the music goes, the light with it" "!$GLOW._effect&&$RESTS"
media song ToggleCanPlay; sleep .6; unlock; expect "unlocks" "open stock user"
set_lokscrn ambient-light false; calm; awake; expect_js "switched off there is nothing of it" "!$SCENE._glow&&$SCENE._tinted.get_effects().length===0&&$SCENE._row._song.text.length>0"
unlock; expect "unlocks again" "open stock user"; quiet
