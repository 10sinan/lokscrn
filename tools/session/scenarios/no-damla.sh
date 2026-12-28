gsettings set org.gnome.shell enabled-extensions "['driver@test','lokscrn@10sinan.github.io']"; sleep .8
lock; expect "locks without Damla" "locked ours"; shot locked; unlock; expect "unlocks" "open stock user"
gsettings set org.gnome.desktop.interface enable-animations false; sleep .3; lock .8; expect "locks with animations off" "locked ours"
unlock 1.2; expect "unlocks" "open stock user"
