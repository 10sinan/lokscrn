# Apps kept off the lock screen in GNOME's settings, and no animations
G=org.gnome.desktop.notifications; player song
calm; js 'news("Mail");1'; expect_js "music" "$(slot music)"; gsettings set $G show-in-lock-screen false; sleep .6
expect_js "a player kept off the lock screen goes at once" "$(slot date)&&!$(slot music)"; unlock; calm; expect_js "and stays away" "!$(slot music)"
unlock; gsettings set $G show-in-lock-screen true
gsettings set org.gnome.desktop.interface enable-animations false; lock 1; keys '~' .4; js 'news("Mail");1'; expect_js "without animations" "$(slot music)&&$(slot news)"; unlock 1.2; expect "unlocks" "open stock user"
# the same for one app only, which has to be a real one
gsettings set org.gnome.desktop.interface enable-animations true; kill $PLAYERS; PLAYERS=; player files org.gnome.Nautilus
APP=org.gnome.desktop.notifications.application:/org/gnome/desktop/notifications/application/org-gnome-nautilus/
if [ "$(ev '!!imports.gi.Shell.AppSystem.get_default().lookup_app("org.gnome.Nautilus.desktop")')" = "(true, 'true')" ]; then
calm; expect_js "the player belongs to an app" "[...Main.screenShield._dialog._notificationsBox._players.keys()][0].app?.id==='org.gnome.Nautilus.desktop'&&$(slot music)"
gsettings set $APP show-in-lock-screen false; sleep .6; expect_js "that app's music goes at once" "!$(slot music)"
unlock; calm; expect_js "and stays away" "!$(slot music)"; unlock; expect "unlocks" "open stock user"
else echo "ok - skipped: Files is not installed"; fi
