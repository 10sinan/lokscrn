# Apps kept off the lock screen in GNOME's settings, and no animations
G=org.gnome.desktop.notifications; player song
calm; js 'news("Mail");1'; expect_js "music" "$(slot music)"; gsettings set $G show-in-lock-screen false; sleep .6
expect_js "a player kept off the lock screen goes at once" "$(slot date)&&!$(slot music)"; unlock; calm; expect_js "and stays away" "!$(slot music)"
unlock; gsettings set $G show-in-lock-screen true
gsettings set org.gnome.desktop.interface enable-animations false; lock 1; keys '~' .4; js 'news("Mail");1'; expect_js "without animations" "$(slot music)&&$(slot news)"; unlock 1.2; expect "unlocks" "open stock user"
