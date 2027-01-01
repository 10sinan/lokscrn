# News while the screen is locked: a pulse and a rolling number; not in the dark, not without animations
R="$SCENE._row"; mouse; js 'news("Mail");1'; calm; expect_js "nothing moves while locking" "$R.pulse===0&&$R._count===1"; slowly 5; awake
js "globalThis.W0=$SCENE._pill.width;globalThis.PULSES=0;globalThis.L=0;globalThis.AP=global.stage.connect('after-paint',()=>{const p=$SCENE?._row?.pulse??0;if(p>0&&!L)PULSES++;L=p>0});1"
js 'news("Mail");1'; sleep .5; shot news-early; js "globalThis.P=$R.pulse;globalThis.O=$R._countChange._old;1"; js 'news("Mail");1'; sleep 2.2
expect_js "a pulse while the number rolls" "P>0&&!!O"; expect_js "two at a time share it" "PULSES===1&&$R._newsCount.text==='3'"
expect_js "and the island is back to its size" "$R.pulse===0&&Math.abs($SCENE._pill.width-W0)<8"
awake; js 'noNews("Mail");news("Chat");1'; sleep 2; js "globalThis.N0=PULSES;1"; awake; js 'news("Chat");1'; sleep .3
slowly 1; js "$SCENE.settleDetails();1"; expect_js "all settled at once" "$R.pulse===0&&$R._countChange._old===null&&$R._newsCount.opacity===255"
slowly 5; js 'Main.screenShield._activateFade(Main.screenShield._longLightbox,100);1'; sleep .9; js 'news("Chat");globalThis.Q=0;1'
expect_js "in the dark it does not move" "$R._newsCount.text==='3'&&$R._countChange._old===null"
slowly 1; keys '~' 1; js "imports.gi.St.Settings.get().inhibit_animations();1"; expect_js "(animations are off)" "!imports.gi.St.Settings.get().enable_animations"
js 'news("Chat");1'; sleep .2; expect_js "without animations neither" "$R._newsCount.text==='4'&&$R._countChange._old===null&&$R.pulse===0"
js "imports.gi.St.Settings.get().uninhibit_animations();global.stage.disconnect(AP);1"; unlock; expect "unlocks" "open stock user"
