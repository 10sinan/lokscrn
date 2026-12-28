js 'type(" ");Main.screenShield.lock(true);1'; sleep .1; js 'Main.screenShield._loginManager.emit("prepare-for-sleep", true);1'; sleep .1
expect "asleep: locked and dark at once" "locked ours unlock-dialog dark"
js 'Main.screenShield._loginManager.emit("prepare-for-sleep", false);1'; sleep .4; keys 'y'; shot awake; unlock; expect "unlocks after sleep" "open stock user"
js 'Main.screenShield._activateFade(Main.screenShield._longLightbox, 300);1'; sleep .8; js 'Main.screenShield.lock(false);1'; sleep .4
expect "idle lock" "locked ours unlock-dialog dark"; keys 'y'; shot idle; unlock; expect "unlocks after idle" "open stock user"
lock 5; expect "stays lit at first" "locked ours unlock-dialog lit"; sleep 8.5; expect "dark after 10 s without input" "locked ours unlock-dialog dark"
unlock; expect "unlocks from dark" "open stock user"
