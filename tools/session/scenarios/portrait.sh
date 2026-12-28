# MON=1080x1920
G="gsettings --schemadir $HOME/.local/share/gnome-shell/extensions/lokscrn@10sinan.github.io/schemas set org.gnome.shell.extensions.lokscrn"
$G clock-size large; lock; shot portrait
expect_js "the clock fits" '(()=>{const f=a=>a.name==="lokscrnScene"?a:a.get_children().map(f).find(Boolean);return f(Main.screenShield.actor).get_children().filter(a=>a.style_class==="lokscrn-clock").every(a=>a.x>=0&&a.x+a.width<=1080)})()'
unlock; expect "unlocks" "open stock user"
