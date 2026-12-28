js 'global.stage.paint_to_content=()=>{throw new Error("forced: picture")};1'; lock
expect "no picture: wallpaper instead" "locked ours"; unlock; expect "unlocks" "open stock user"; js 'delete global.stage.paint_to_content;1'
js 'Object.defineProperty(Main.panel,"height",{get(){throw new Error("forced: start")},configurable:true});1'; lock; js 'delete Main.panel.height;1'
expect "error at the start: GNOME's screen" "locked stock"; unlock; expect "unlocks" "open stock user"
js 'const H=Main.extensionManager.lookup("lokscrn@10sinan.github.io").stateObj._hooks,b=H._begin.bind(H);H._begin=()=>{b();H._scene._takePrompt=()=>{throw new Error("forced: half way")}};1'; lock
expect "error half way: GNOME's screen" "locked stock"; unlock; expect "unlocks" "open stock user"
js 'delete Main.extensionManager.lookup("lokscrn@10sinan.github.io").stateObj._hooks._begin;1'
js 'const G=Main.extensionManager.lookup("lokscrn@10sinan.github.io").stateObj._hooks,c=G._begin.bind(G);G._begin=()=>{c();G._scene.unlock=()=>{throw new Error("forced: unlock")}};1'; lock
unlock; expect "error while unlocking still unlocks" "open stock user"
