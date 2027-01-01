# When small changes must not move: while locking and unlocking, in the dark, without animations
mouse; player song; watch
changes(){ js "$SCENE._wall.notify('clock');1"; media song Next; media song PlayPause; media song PlayPause; js "news('Mail');1"; }
# counted apart: the light from the music waits for the end of locking and spreads then, the rest does not move at all
js "globalThis.EARLY=0;const end=Date.now()+2600;GLib.timeout_add(0,8,()=>{const s=$SCENE;if(s?._roll&&s._card&&(!(${STILL/",$SCENE._glow"/})||(s._state.clock!==1||s._timeline)&&s._glow._glide.running))EARLY++;return Date.now()<end});1"
(sleep .5; changes; sleep .3; changes) & lock 2.4; expect_js "while locking" "EARLY===0&&$SCENE._row._count===2?true:EARLY"
keys '~' .6; js "MOVED=0;1"; changes; sleep .6; expect_js "(lit, they do)" "MOVED>5"
js 'Main.screenShield._activateFade(Main.screenShield._longLightbox,100);1'; sleep .5; js "MOVED=0;1"; media song Next; media song PlayPause; sleep .5
expect_js "in the dark" "MOVED===0&&Main.screenShield._longLightbox.active?true:MOVED"
keys '~' 1; js "imports.gi.St.Settings.get().inhibit_animations();MOVED=0;1"; changes; sleep .6
expect_js "without animations" "!imports.gi.St.Settings.get().enable_animations&&MOVED===0?true:MOVED"
js "imports.gi.St.Settings.get().uninhibit_animations();1"; awake; slowly 15
js "const s=$SCENE,f=s.freeze;s.freeze=()=>{globalThis.BEFORE=!($STILL);f.call(s);globalThis.AFTER=$STILL};1"
changes; slowly 1; js "MOVED=0;1"; unlock; expect "unlocks in the middle of it" "open stock user"
expect_js "and everything has jumped to its end" "BEFORE&&AFTER"; quiet
