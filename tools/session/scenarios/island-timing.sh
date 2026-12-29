# News at the worst moments: GNOME must always get to the end of locking and unlocking
at(){ js "[$1].forEach(t=>imports.gi.GLib.timeout_add(0,t,()=>{$2;return false}));1"; }
player song; W0=$(ev "globalThis.wide=()=>{const f=a=>a.name==='lokscrnIsland'?a:a.get_children().map(f).find(Boolean);return Math.round(f(Main.screenShield.actor)?.width??-1)};1")
at 100,400,700,1000,1300 'news("Mail")'; for t in 1 1 1; do (sleep .$((RANDOM%9)); media song Next; battery 1 5$t; battery 2 15) & done; lock 2.2
expect "events while locking" "locked ours unlock-dialog"; expect_js "locking has ended" "Main.screenShield._lockScreenState===2&&!$SCENE._timeline"
keys '~' .7; expect_js "everything has arrived" "$(slot music)&&$SCENE._row._newsCount.text==='5'"
at 700,800,900,1000,1200,1500 'news("Mail")'; (sleep .9; media song PlayPause; battery 1 50; sleep .3; media song Next) & unlock 3
expect "events while unlocking" "open stock user"
# the island lands exactly on Damla's
js 'globalThis.LAST=0;globalThis.AP=global.stage.connect("after-paint",()=>{const w=wide();if(w>0)LAST=w});1'; media song PlayPause; lock
js "globalThis.FROM=Math.round($SCENE._island.rect.width);1"; unlock 3
expect_js "it shrinks back to where it came from" "Math.abs(LAST-FROM)<=2?true:LAST+' '+FROM"; js 'global.stage.disconnect(AP);1'
# the player quits, the app takes its notifications back
calm; expect_js "there again" "$(slot music)&&$(slot news)"; kill $PLAYERS; js 'noNews("Mail");1'; sleep .8
expect_js "gone again" "$(slot date)&&!$(slot music)&&!$(slot news)&&$SCENE._dateLabel.opacity===0"
js 'const b=Main.screenShield._dialog._notificationsBox;b._sources={};news("Mail");1' ; sleep .5; expect "a broken source does not matter" "locked ours"
unlock; expect "unlocks" "open stock user"
