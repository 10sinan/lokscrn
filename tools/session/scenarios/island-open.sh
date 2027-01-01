# Locked while Damla's island is open under the pointer: unlocking ends at the closed island it comes back as
mouse
js 'globalThis.find=(a,n)=>a.name===n||a.has_style_class_name?.(n)?a:a.get_children().reduce((r,c)=>r??find(c,n),null);
globalThis.box=a=>{const e=a.get_transformed_extents();return [e.origin.x,e.origin.y,e.size.width,e.size.height]};
globalThis.damla=n=>{const h=Main.layoutManager.uiGroup.get_children().find(a=>a.mapped&&a.has_style_class_name?.("di-hitbox-center"));return h&&find(h,n)};
globalThis.F=[];
global.stage.connect("after-paint",()=>{const p=find(Main.screenShield.actor,"lokscrnIsland"),d=damla("di-island-center"),c=damla("di-clock");
if(p&&d&&Main.sessionMode.currentMode==="user")F.push({ours:box(p),damla:box(d),clock:box('"$SCENE"'._parts[1]),target:c?.mapped?box(c):null})});
globalThis.near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=3);
globalThis.mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];1'
for where in "on it" "elsewhere"; do
    point 960 15 1.5; expect_js "$where: Damla is open" 'box(damla("di-island-center"))[3]>100'
    lock; [ "$where" = elsewhere ] && point 300 700 .7
    keys '~' .6; js 'F.length=0;1'; keys 'right^' 2.6; expect "$where: unlocks" "open stock user"
    expect_js "$where: the island only closes" 'const h=F.map(f=>f.ours[3]),r=Math.max(...h.slice(1).map((v,i)=>v-h[i])),n=h.at(-1);F.length>10&&r<6&&n<40?true:JSON.stringify([F.length,r,n])'
    expect_js "$where: it ends as Damla's" 'const f=F.at(-1);near(f.ours,f.damla)?true:JSON.stringify(f)'
    expect_js "$where: so does the clock" 'const f=F.at(-1);f.target&&near(mid(f.clock),mid(f.target))?true:JSON.stringify(f)'
    point 300 700 1.2
done
