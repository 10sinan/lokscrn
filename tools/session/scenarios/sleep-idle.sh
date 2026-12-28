js 'type(" ");Main.screenShield._loginManager.emit("prepare-for-sleep", true);1'; sleep .15
expect "going to sleep: locked at once" "locked ours unlock-dialog lit"; expect_js "sleep is still held back" '!Main.screenShield.active'; shot falling
sleep .8; expect "then dark" "locked ours unlock-dialog dark"; expect_js "and sleep may go on" 'Main.screenShield.active'
js 'Main.screenShield._loginManager.emit("prepare-for-sleep", false);1'; sleep .4; keys 'y'; shot awake; unlock; expect "unlocks after sleep" "open stock user"
js 'Main.screenShield._activateFade(Main.screenShield._longLightbox, 300);1'; sleep .8; js 'Main.screenShield.lock(false);1'; sleep .4
expect "idle lock" "locked ours unlock-dialog dark"; keys 'y'; shot idle; unlock; expect "unlocks after idle" "open stock user"
lock 5; expect_js "the display is not told to switch off yet" "!Main.screenShield.active"; expect "stays lit at first" "locked ours unlock-dialog lit"; sleep 8.5; expect "dark after 10 s without input" "locked ours unlock-dialog dark"
unlock; expect "unlocks from dark" "open stock user"
lock 3; expect_js "waiting for inactivity" '!Main.screenShield.active'; js 'Main.screenShield._loginManager.emit("prepare-for-sleep", true);1'
expect "sleep during the wait: dark" "locked ours unlock-dialog dark"; expect_js "and sleep may go on" 'Main.screenShield.active'
js 'Main.screenShield._loginManager.emit("prepare-for-sleep", false);1'; sleep .4; unlock; expect "unlocks" "open stock user"
