# MON=1080x1920
G="gsettings --schemadir $HOME/.local/share/gnome-shell/extensions/lokscrn@10sinan.github.io/schemas set org.gnome.shell.extensions.lokscrn"
$G clock-size large; lock; shot portrait
expect_js "the clock fits" '(()=>{const f=a=>a.name==="lokscrnScene"?a:a.get_children().map(f).find(Boolean);return f(Main.screenShield.actor).get_children().filter(a=>a.style_class==="lokscrn-clock").every(a=>a.x>=0&&a.x+a.width<=1080)})()'
unlock; expect "unlocks" "open stock user"
player song; media song Next; js 'news("A");news("B");news("C");1'; battery 2 9; calm; js 'news("A");1'; sleep .5; shot full
expect_js "a full island fits too" "$(slot music)&&$SCENE._pill.x>=0&&$SCENE._pill.x+$SCENE._pill.width<=1080&&$SCENE._row.width+20<=$SCENE._pill.width"
mouse; point $(where "$SCENE._row._song"); shot card; expect_js "so does the card" "$(card 1)&&$SCENE._pill.x>=0&&$SCENE._pill.x+$SCENE._pill.width<=1080"; unlock; expect "unlocks" "open stock user"
