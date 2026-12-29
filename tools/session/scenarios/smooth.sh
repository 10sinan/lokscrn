# Other extensions come back while we unlock and keep GNOME busy: that must not be seen in the animation.
EXTS_BUSY='const {GLib}=imports.gi, now=()=>GLib.get_monotonic_time()/1000, find=(a,n)=>a.name===n?a:a.get_children().reduce((r,c)=>r??find(c,n),null);
globalThis.busy=[]; globalThis.F=[];
const work=()=>{const end=now()+150; while(now()<end);};
Main.sessionMode.connect("updated",()=>{if(Main.sessionMode.currentMode==="user")busy.forEach(t=>GLib.timeout_add(0,t,()=>{work();return false}))});
global.stage.connect("after-paint",()=>{const p=find(Main.screenShield.actor,"lokscrnIsland"); if(p)F.push([now(),p.height])});
// longest time between two frames, from the last one with the island fully open
globalThis.worst=()=>{const top=Math.max(...F.map(f=>f[1])), i=F.findLastIndex(f=>f[1]===top)+1; return i<F.length?Math.round(Math.max(...F.slice(i).map((f,k)=>f[0]-F[i+k-1][0]))):-1};
globalThis.waiting=()=>Main.sessionMode.currentMode==="user"&&find(Main.screenShield.actor,"lokscrnIsland")?.height===Math.max(...F.map(f=>f[1]));
globalThis.jump=()=>Math.round(Math.max(...F.slice(1).map((f,i)=>f[1]-F[i][1])));1'
js "$EXTS_BUSY"
lock; keys '~' .6; js 'busy=[20,220,420]; F.length=0; 1'; keys 'right^' 3; expect "unlocks while extensions load" "open stock user"
expect_js "without a stutter" 'const w=worst(); w>0&&w<100?true:w'; expect_js "the island does not jump meanwhile" 'const j=jump(); j<15?true:j'
lock; keys '~' .6; js 'busy=Array.from({length:20},(_,i)=>20+i*170);1'; keys 'right^' 1.2; js 'busy=[];1'
sleep 3.6; expect "never waits for ever" "open stock user"
lock; keys '~' .6; js 'busy=[20,220,420]; F.length=0; 1'; keys 'right^' .75; js 'globalThis.W=waiting(); Main.screenShield.lock(true);1'; sleep 2.2
expect_js "(that was during the wait)" W; expect "locking again while waiting" "locked ours unlock-dialog"; js 'busy=[];1'; unlock; expect "and unlocking after that" "open stock user"
lock; keys '~' .6; js 'busy=[20,220,420]; F.length=0; 1'; keys 'right^' .75; js 'globalThis.W=waiting(); Main.screenShield._loginManager.emit("prepare-for-sleep", true);1'; sleep .3
expect_js "(that was during the wait)" W; expect "going to sleep while waiting locks again" "locked ours unlock-dialog dark"
js 'busy=[]; Main.screenShield._loginManager.emit("prepare-for-sleep", false);1'; sleep .4; unlock; expect "and unlocking after that" "open stock user"
