# Live password when in doubt: GNOME's own dots are back, and nothing falls or is ticked off that should not
mouse; lock; sample
PROMPT=Main.screenShield._dialog._authPrompt
keys 'abc' .8; ours "(our dots)" true
js 'imports.gi.Clutter.Settings.get_default().password_hint_time=600;1'; sleep .3; ours "a password hint: GNOME's dots" false
js 'imports.gi.Clutter.Settings.get_default().password_hint_time=0;1'; sleep .3; ours "(and back)" true
set_lokscrn live-password false; ours "turned off in the settings: at once" false; set_lokscrn live-password true; ours "on again" true
js "$FIELD_.clutter_text.set_preedit_string('^',null,1);1"; sleep .3; ours "an accent waiting for its letter: GNOME's dots" false
js "$FIELD_.clutter_text.set_preedit_string(null,null,0);1"; sleep .3; ours "and ours again" true
js "imports.gi.St.Settings.get().inhibit_animations();S.length=0;1"; keys 'de' .5
expect_js "without animations they are just there" "$LIVE._dots.size===5&&S.every(s=>!s.moving)"
js 'S.length=0;1'; keys '^' .8; expect_js "and just go" "$LIVE._dots.size===0&&S.every(s=>!s.fall.length)"
js "imports.gi.St.Settings.get().uninhibit_animations();1"
keys 'abc' .6; js "S.length=0;$PROMPT.emit('next');$PROMPT.clear();1"; sleep .4
expect_js "another question after Enter: they simply go" "$LIVE._dots.size===0&&S.every(s=>!s.fall.length)"
keys 'abc' .6; js "S.length=0;$PROMPT._userVerifier.emit('verification-failed','gdm-fingerprint',true);1"; sleep .4
expect_js "a finger not recognized: the typed dots stay" "$LIVE._dots.size===3&&S.every(s=>!s.fall.length)"
keys '~' .5; keys 'abc' .6; slowly 5; js 'S.length=0;1'; keys '^' .7
expect_js "(they are falling)" "Main.screenShield._dialog.get_parent()&&S.at(-1).fall.length>0"
js 'Main.screenShield._activateFade(Main.screenShield._longLightbox,100);1'; sleep .3
expect_js "going dark while they fall ends it" "$STILL&&!$SCENE._root.get_children().some(a=>a.name==='lokscrnFall')"
slowly 1; awake; keys 'abc' .6
js "S.length=0;$PROMPT._userVerifier.emit('verification-complete');1"; unlock_outside 2
expect "unlocked from outside with characters typed" "open stock user"
expect_js "no check mark: not for a finger either" 'S.length>5&&S.every(s=>!s.check)'
lock; keys 'abc' .6; replug; sleep .5
expect "monitor change while typing" "locked stock"; ours "GNOME's dots are back" false; unlock; expect "and it unlocks" "open stock user"
lock; keys 'abc' .6; gsettings set org.gnome.shell enabled-extensions "['driver@test']"; sleep 1.5
expect "turned off while typing" "locked stock"; ours "GNOME's dots are back then too" false; unlock; expect "and it unlocks" "open stock user"
quiet
