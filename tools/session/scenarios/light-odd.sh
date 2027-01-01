# The light from the music when things get in its way: a colour that comes while the screen locks, skipping,
# a cover that is missing or late, a player between songs, the dark, unlocking, no animations, an error
mouse; player song; cover blue 3c78d8; cover green 30c050; cover purple a040e0;
art(){ media song Quirk "file://$W/$1.png"; }
# the next look at a cover's colour takes this many ms longer
late(){ js "const g=$GLOW,read=g._read;g._read=(p,c)=>GLib.timeout_add(0,$1,()=>{g._read=read;if(g._probe===p)g._read(p,c);return false});1"; }
hue="Math.round($GLOW._under.hue*360)"
# LATE: one more colour, sent when the clock has arrived but locking has not ended; HELD: a colour waited for the lock; EARLY: something showed before the end; OVER: the colours that spread
# ODD: the picture took a colour that had not spread over it; SPREAD: frames of spreading
js "globalThis.LATE=0,globalThis.HELD=0,globalThis.EARLY=0,globalThis.SPREAD=0,globalThis.OVER=[],globalThis.ODD=0;let g,u,o;GLib.timeout_add(0,8,()=>{const s=$SCENE;if(!s?._glow)return true;
if(s._timeline&&s._state.clock===1&&!LATE){LATE=1;s._glow._load('file://$W/green.png')}
if(s._state.clock!==1||s._timeline){if(s._glow._next)HELD++;if(s._glow._effect)EARLY++}
if(g===s._glow){if(s._glow._under!==u&&s._glow._under!==o)ODD++;if(s._glow._over&&s._glow._over!==o)OVER.push(Math.round(s._glow._over.hue*360))}
if(s._glow._glide.running)SPREAD++;g=s._glow;u=g._under;o=g._over;return true});1"
slowly 1.5; lock 4.4
expect_js "a colour that comes while locking waits, then spreads" "LATE===1&&HELD>0&&EARLY===0&&SPREAD>9&&!!$GLOW._effect&&$hue===133?true:[LATE,HELD,EARLY,SPREAD,$hue]"
keys '~' .5; awake; slowly 3; js "OVER.length=0;ODD=0;1"; art blue; sleep .6; art green; sleep .3; art purple; sleep .3
expect_js "skipping: one spreads, the latest one waits" "$GLOW._glide.running&&Math.round($GLOW._next.hue*360)===276"
sleep 5.6; awake; expect_js "only those two were spread, none jumped" "OVER.join()==='217,276'&&ODD===0&&$hue===276&&$RESTS?true:[OVER,ODD,$hue]"
slowly 1; art none; sleep .5; expect_js "a missing cover is waited for" "!!$GLOW._effect&&$hue===276"
sleep 2; expect_js "but not for ever: no light" "!$GLOW._effect&&!$GLOW._lateId"
awake; late 1700; art blue; sleep 3; expect_js "one that comes late still counts" "!!$GLOW._effect&&$hue===217"
awake; art green; sleep 1.3; media song Quirk gap; js "globalThis.LOW=1;globalThis.ID=GLib.timeout_add(0,8,()=>{const g=$GLOW;if(!g._effect||g._over?.strength===0||g._next?.strength===0)LOW=0;return true});1"; media song Next; media song PlayPause; media song PlayPause; sleep .8
expect_js "a player between two songs, or paused, keeps it" "GLib.source_remove(ID);LOW===1"
js "$GLOW.follow(null,true);1"; sleep 1.9; expect_js "a pause between songs that lasts does not" "!$GLOW._effect&&!$GLOW._betweenId"
awake; slowly 15; art purple; sleep .4
js 'Main.screenShield._activateFade(Main.screenShield._longLightbox,100);1'; sleep .3
expect_js "going dark: what spreads is there at once" "!$GLOW._glide.running&&$hue===276"
art blue; sleep .5; expect_js "in the dark it is simply there" "!$GLOW._glide.running&&$hue===217"
keys '~' .5; js "imports.gi.St.Settings.get().inhibit_animations();SPREAD=0;1"; art green; sleep .5
expect_js "without animations too" "SPREAD===0&&$hue===133"
js "imports.gi.St.Settings.get().uninhibit_animations();const s=$SCENE,f=s.freeze;s.freeze=()=>{const g=s._glow;globalThis.BEFORE=g._glide.running;f.call(s);globalThis.AFTER=!g._glide.running&&Math.round(g._under.hue*360)===276};1"
awake; art purple; sleep .4; slowly 1; unlock; expect "unlocks in the middle of it" "open stock user"
expect_js "and it had jumped to its end" "BEFORE&&AFTER"
# locked without an animation, and the colour comes when the screen is lit again
js "const H=Main.extensionManager.lookup('lokscrn@10sinan.github.io').stateObj._hooks,b=H._begin.bind(H);H._begin=()=>{b();const s=H._scene,build=s._buildGlow.bind(s);s._buildGlow=st=>{build(st);const g=s._glow,read=g._read.bind(g);g._read=(p,c)=>GLib.timeout_add(0,1100,()=>{if(g._probe===p)read(p,c);return false})}};1"
slowly 1; js "SPREAD=0;Main.screenShield.lock(false);1"; sleep .2; awake
expect_js "locked without animation it is simply there" "SPREAD===0&&!!$GLOW._effect&&$hue===276&&!Main.screenShield._longLightbox.visible?true:[SPREAD,!!$GLOW._effect,$hue]"
quiet
js "$GLOW._draw=()=>{throw new Error('forced: light')};1"; art blue; sleep .8
expect "an error takes only the light" "locked ours"; expect_js "and its effect" "$SCENE._tinted.get_effects().length===0"
unlock; expect "unlocks" "open stock user"
