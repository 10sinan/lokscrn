gjs -m "$T/inhibit.js" & IN=$!; sleep 1
js 'globalThis.plain=0;Main.screenShield.idleMonitor.add_idle_watch(4000,()=>{plain++});1'
lock 5; expect "lit at first" "locked ours unlock-dialog lit"; sleep 9
expect_js "(idle really is inhibited)" 'plain===0'; expect "dark after 10 s even while a video plays" "locked ours unlock-dialog dark"
unlock; expect "unlocks" "open stock user"; kill $IN
