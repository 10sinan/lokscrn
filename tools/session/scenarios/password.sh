lock; expect "locks with our screen" "locked ours unlock-dialog lit"; shot locked
keys 'yanlis^' 2; expect "wrong password stays locked" "locked ours"; shot wrong
unlock; expect "right password unlocks" "open stock user"
lock; unlock; expect "second time works too" "open stock user"
lock; keys '~' .5; keys 'dogru^' 1; js 'Main.screenShield.lock(true);1'; sleep 2
expect "locking again while unlocking" "locked ours unlock-dialog"; unlock; expect "and unlocking after that" "open stock user"
