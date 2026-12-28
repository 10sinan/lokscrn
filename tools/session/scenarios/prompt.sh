PILL='(()=>{const f=a=>a.name==="lokscrnIsland"?a:a.get_children().map(f).find(Boolean);return f(Main.screenShield.actor)})()'
FITS="(()=>{const p=$PILL,b=Main.screenShield._dialog._promptBox;return b.y+b.height<=p.height+1&&b.height>30})()"
lock; keys 'a' .8; expect_js "the field fits" "$FITS"
js 'Main.screenShield._dialog._authPrompt.setMessage("kisa",0);1'; sleep .4; js 'Main.screenShield._dialog._authPrompt.setMessage("A long message that needs several lines, one after the other, because the fingerprint reader or the account has a lot to say about what went wrong this time.",0);1'; sleep .4
expect_js "a longer message fits too" "$FITS"; shot message; unlock; expect "unlocks" "open stock user"
# withdrawn, unlocked with GNOME's screen, and locked again before its curtain is gone
lock; js 'Main.layoutManager.emit("monitors-changed");1'; sleep .4
js 'const s=Main.screenShield,o=s._continueDeactivate;s._continueDeactivate=a=>{s._continueDeactivate=o;o.call(s,a);imports.gi.GLib.timeout_add(0,100,()=>{s.lock(true);return false})};1'
keys '~' .5; keys 'dogru^' 3; expect "locked again while GNOME's curtain rises" "locked ours"
unlock; expect "and it still takes the password" "open stock user"
# panel at the bottom, without Damla
gsettings set org.gnome.shell enabled-extensions "['driver@test','lokscrn@10sinan.github.io']"; sleep .6
js 'Main.layoutManager.panelBox.y=Main.layoutManager.primaryMonitor.height-Main.panel.height;1'; sleep .3; lock; keys 'a' .8; shot bottom
expect_js "on screen with a bottom panel" "(()=>{const p=$PILL;return p.y+p.height<=1080&&p.y>900})()"; unlock; expect "unlocks" "open stock user"
