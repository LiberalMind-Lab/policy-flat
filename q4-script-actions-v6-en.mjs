import {objectEntries} from './q4-run-utilities-v1-en.mjs';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function play(script,signal,{report,photo,trace,target,phase=async()=>{}}){
 const r=window.echoDirectRig,t=r.tools;
 const activity={set textContent(text){report(text)}};
 const ru={sponge:'sponge',plate:'plate',cup:'cup',fruit:'fruit',vacuum:'vacuum',dumbbell:'dumbbell',mop:'mop'};
 const check=()=>signal.throwIfAborted(),token=r.begin();
 const lookup=name=>r.worldMap().find(o=>o.name.toLowerCase()===name.toLowerCase());
 async function walk(goal,{outdoor=false}={}){
   if(!goal)throw Error('No approach point found');
   for(let tries=0;tries<3;tries++){
    check();const route=echoGroundRig.searchMap({outdoor}).route(r.pose(),goal);
    if(!route)throw Error('The route is blocked');
    try{for(const p of route){check();await echoGroundRig.searchStep(outdoor?{...p,outdoor:true}:p,signal)}break}
    catch(e){if(!/blocked by an obstacle/.test(e.message)||tries===2)throw e}
   }
   const pos=r.pose();
   if(Math.hypot(pos.x-goal.x,pos.z-goal.z)>.03||pos.level!==goal.level)throw Error('Target not reached');
   if(Number.isFinite(goal.yaw))await echoGroundRig.searchStep(outdoor?{...goal,outdoor:true}:goal,signal);
   t.carry();
 }
 async function move(dq,base=[0,0,0]){
   check();const result=await r.apply(token,{status:'move',base,dq},r.pose(),signal);if(result.blocked)throw Error('Obstacle detected');t.sync();
 }
 async function joints(target){
   for(let i=0;i<24;i++){
    const current=r.state().q;
    const diffs=Object.entries(target).map(([k,v])=>[k,v-current[k]]);
    const m=Math.max(...diffs.map(([,v])=>Math.abs(v)));
    if(m<.002)return;
    const scale=Math.min(1,.17/m);
    await move(Object.fromEntries(diffs.map(([k,v])=>[k,v*scale])));
   }
   throw Error('Joint limit reached');
 }
 async function approach(at){
   const [x,y,z,a]=t.spots[at],level=+(y>3);
   for(let d=.31;d<=.56;d+=.015){
    const goal={x:x+.196*Math.cos(a)+d*Math.sin(a),z:z-.196*Math.sin(a)+d*Math.cos(a),level,yaw:a};
    if(t.valid(goal.x,goal.z,level)&&echoGroundRig.searchMap().route(r.pose(),goal))return walk(goal);
   }
   throw Error('No clear approach to '+at);
 }
 async function reach(at,h,offset=0){
   const [x,y,z,a]=t.spots[at],target=[x+offset*Math.cos(a),y+h,z-offset*Math.sin(a)];
   const solution=t.solve(target);
   await joints(solution.q);
   const p=t.point().toArray(),gap=Math.hypot(...p.map((v,i)=>v-target[i]));
   trace(at+' · Δ '+(gap*100).toFixed(1)+' cm\n'+Object.entries(solution.q).map(([k,v])=>k+' '+v.toFixed(2)).join('  '));
   if(gap>.058)throw Error('Hand did not reach · '+(100*gap).toFixed(1)+' cm');
 }
 const fingers=v=>joints(Object.fromEntries([1,3,4].map(n=>['r_finger'+n,v])));

 const homes={sponge:'rack',plate:'sink',cup:'island',fruit:'board',vacuum:'dock',dumbbell:'dumbbell_home',mop:'mop_home'};
 const free=spot=>!Object.values(t.items).some(a=>a.at===spot);
 async function place(at){
   const key=t.held();if(!key)throw Error('ECHO is not holding an object');
   if((key==='vacuum')!==(at==='dock')||(key==='mop')!==(at==='mop_home')||!t.spots[at])throw Error('This object needs a compatible surface');
   if(!free(at))throw Error('Spot already occupied · '+at);
   const h=t.items[key].h;await approach(at);
   await reach(at,h+.075);await reach(at,h);await fingers(0);t.put(at);await reach(at,h+.09);
 }
 async function stow(){
   if(t.barState?.().held){await phase('Returning the barbell to the rack first');await bar(false);await phase('Barbell racked. Both hands are free.');}
   const key=t.held();if(!key)return;
   const options=(key==='vacuum'||key==='mop'||key==='dumbbell'?[homes[key]]:[homes[key],'rest','island','table','rack']).filter(a=>a&&t.spots[a]&&free(a));
   if(!options.length)throw Error('No free surface for '+(ru[key]||key));
   await phase('Freeing a hand by putting down the held object');
   let last=null;
   for(const at of new Set(options)){
     if(!t.held())break;
     activity.textContent='Placing the object on a clear surface · '+(ru[key]||key);
     try{await place(at)}catch(e){check();if(t.held())last=e;else break}
   }
   if(t.held())throw last||Error('Couldn’t free the hand');
   await phase('Object placed. Hands free.');
 }
 async function take(k){
   if(t.held()===k)return;
   await stow();if(!t.items[k])throw Error('Object not found in the scene');const {at,h}=t.items[k];
   activity.textContent='Taking the object · '+ru[k];
   await approach(at);await fingers(0);await reach(at,h);await fingers(-.72);
   if(k==='vacuum'&&t.trainGrasp){
     if(!t.trainGrasp(k)||t.held()!==k)throw Error('Grip on the stick-vacuum handle was not confirmed');
   }else t.hold(k);
   try{await reach(at,h+(k==='vacuum'?.02:.14))}finally{t.save()}
 }
 async function deliver(k,at){
   if(!t.items[k]||!t.spots[at])throw Error('Object or surface unavailable');
   if(t.items[k].at===at)return;
   if(!free(at)){
    await stow();const other=Object.keys(t.items).find(n=>t.items[n].at===at);
    if(other){await take(other);await place(['rest','table','rack','island'].find(x=>x!==at&&free(x))||'rest')}
   }
   await take(k);await place(at);
 }
 async function contact(target){
   const sol=t.solve(target);if(sol.gap>.05)throw Error('Adjustment knob out of reach');
   await joints(sol.q);
   if(Math.hypot(...t.point().toArray().map((x,i)=>x-target[i]))>.052)throw Error('Contact lost');
 }
 async function telescope(degrees){
   await stow();const a=t.angle();
   const [x,y,z]=t.scopePoint((a+degrees)/2);
   let candidate=null;
   for(const yaw of [-Math.PI/2,Math.PI,-2.16,-2.6,-1.85,2.77]){
    for(let d=.33;d<=.54;d+=.018){
     const g={x:x+.196*Math.cos(yaw)+d*Math.sin(yaw),z:z-.196*Math.sin(yaw)+d*Math.cos(yaw),yaw,level:1};
     if(t.valid(g.x,g.z,1)&&echoGroundRig.searchMap().route(r.pose(),g)){candidate=g;break}
    }if(candidate)break;
   }
   if(!candidate)throw Error('Telescope control is out of reach');
   activity.textContent='Walking upstairs to the telescope';await walk(candidate);
   await fingers(0);await contact(t.scopePoint());await fingers(-.65);
   try{
    const n=Math.max(8,Math.ceil(Math.abs(degrees-a)*1.5));
    for(let i=1;i<=n;i++){
      check();const angle=a+(degrees-a)*i/n;
      await contact(t.scopePoint(angle));t.tilt(angle);
      activity.textContent='Holding the adjuster · angle '+angle.toFixed(1)+'°';await sleep(115);
    }
    if(Math.abs(t.angle()-degrees)>.1)throw Error('Target angle not reached');
   }finally{if(!signal.aborted)await fingers(0)}
 }
 async function review(op,perform){
   const key=op==='WASH'?'clean':'vacuumed';
   for(let i=0;i<70&&t.remaining(op);i++){
     check();
     report((op==='WASH'?'Washing the plate':'Vacuuming')+' · remaining '+t.remaining(op));
     await perform();
   }
   if(t.remaining(op))throw Error('Cleaning incomplete: dirt remains');
   t.flags[key]=true;
 }
 async function wash(){
   if(!t.remaining('WASH'))return;
   await phase('Getting the plate and sponge ready');
   await deliver('plate','sink');await take('sponge');await approach('sink');
   await reach('sink',.14);t.wash(true);await phase('Water is on; sponge is above the plate');
   let n=0;
   try{
    await review('WASH',async()=>{
      await reach('sink',.093,.066*Math.sin(n++*Math.PI/2));t.save();
      if(!t.scrub())throw Error('Sponge is not touching the plate');
      if([6,12,18].includes(n))await phase('Scrubbing the plate in sections · pass '+Math.ceil(n/6)+' of 3');
      await sleep(535);
    });
   }finally{t.wash(false);if(!signal.aborted){await reach('sink',.17);t.save()}}
 }
 async function vacuumFloor(){
   const initial=t.remaining('VACUUM');
   if(!initial){await phase('The downstairs floor is already clear');return;}
   await take('vacuum');
   if(t.held()!=='vacuum')throw Error('The stick vacuum is not in ECHO’s hand');
   t.save();t.sync();
   await phase('Stick vacuum lifted from its dock; starting a floor pass');
   const vacuumGoal=(point,curr)=>{
     const [fx,,fz]=t.foot(),dx=fx-curr.x,dz=fz-curr.z;
     const c0=Math.cos(curr.yaw),s0=Math.sin(curr.yaw);
     const lx=dx*c0-dz*s0,lz=dx*s0+dz*c0;
     const map=echoGroundRig.searchMap();
     const angles=[curr.yaw,curr.yaw+.55,curr.yaw-.55,curr.yaw+1.1,curr.yaw-1.1,...Array.from({length:12},(_,i)=>i*Math.PI/6)];
     for(const angle of angles){
       const yaw=Math.atan2(Math.sin(angle),Math.cos(angle)),c=Math.cos(yaw),n=Math.sin(yaw);
       const goal={x:point[0]-(c*lx+n*lz),z:point[2]-(-n*lx+c*lz),level:0,yaw};
       if(t.valid(goal.x,goal.z,0)&&map.route(r.pose(),goal))return goal;
     }
     return null;
   };
   for(let pass=0;pass<initial+6&&t.remaining('VACUUM');pass++){
     check();
     const before=t.remaining('VACUUM'),dirt=t.crumb();
     if(!dirt||t.held()!=='vacuum'||r.pose().level!==0)throw Error('Stick-vacuum position was not confirmed');
     t.sweep();
     if(t.remaining('VACUUM')<before)continue;
     const goal=vacuumGoal(dirt,r.pose());
     if(!goal)throw Error('No safe route for the vacuum head');
     await walk(goal);
     t.sync();t.sweep();
     if(t.remaining('VACUUM')>=before){
       const p=r.pose(),[fx,,fz]=t.foot(),dx=dirt[0]-fx,dz=dirt[2]-fz,d=Math.hypot(dx,dz);
       if(d>.005&&d<.30){
         const q=Math.min(1,.11/d),c=Math.cos(p.yaw),n=Math.sin(p.yaw);
         await move({},[-(dx*n+dz*c)*q,(dx*c-dz*n)*q,0]);
         t.sweep();
       }
     }
     const remaining=t.remaining('VACUUM');
     if(remaining>=before)throw Error('The vacuum head did not collect the debris');
     report('Stick vacuum: '+(initial-remaining)+' of '+initial+' debris particles collected');
     if(pass===0||pass===2||remaining===0)await phase('Vacuuming by hand; debris left: '+remaining);
     await sleep(220);
   }
   if(t.remaining('VACUUM'))throw Error('Debris remains on the downstairs floor');
   t.flags.vacuumed=true;
   await phase('Downstairs floor is clear; returning the stick vacuum to its dock');
   await place('dock');
   if(t.held()||t.items.vacuum.at!=='dock')throw Error('The vacuum was not returned to its dock');
   await phase('Stick vacuum docked; both hands are free');
 }

 async function nearObject(name,target,show){
   const entry=objectEntries(r).find(e=>e.name===name)??target;
   if(!entry)throw Error('Named object is not in this scene: '+name);
   if(entry.item&&t.held()===entry.item){report('ECHO is already holding '+name);return;}
   await phase('Finding a clear place to stand beside '+name);
   const p=r.pose(),[tx,ty,tz]=entry.contact||entry.xyz;
   const outside=(x,z)=>x<=-8.73||x>=8.73||z<=-5.75||z>=5.7;
   const outdoor=entry.level===0&&outside(tx,tz)||p.level===0&&outside(p.x,p.z);
   const map=echoGroundRig.searchMap({outdoor}),startAngle=Math.atan2(p.x-tx,p.z-tz);
   const radiusNow=Math.hypot(p.x-tx,p.z-tz);
   const nearFloor=entry.fixture&&entry.fixture.startsWith('floor_');
   let goal=null;
   if(p.level===entry.level&&radiusNow>=.37&&radiusNow<.78)
     goal={x:p.x,z:p.z,level:p.level,yaw:startAngle};
   if(!goal&&entry.fixture)goal=t.houseStand?.(entry.fixture);
   if(!goal&&entry.skill==='mower')goal=t.skillPose?.('mower',0,0);
   if(!goal){
     const radii=entry.contact?[.56,.68,.82,1,1.22]:[.5,.67,.85,1.07,1.32,1.62,1.92];
     const angles=[startAngle,...Array.from({length:12},(_,i)=>i*Math.PI/6)];
     outer:for(const d of radii)for(const yaw of angles){
       check();
       const x=tx+Math.sin(yaw)*d,z=tz+Math.cos(yaw)*d;
       if(!t.valid(x,z,entry.level))continue;
       const candidate={x,z,level:entry.level,yaw};
       if(map.route(p,candidate)){goal=candidate;break outer;}
     }
   }
   if(!goal)throw Error('No accessible spot near '+name);
   if(!nearFloor)goal={...goal,yaw:Math.atan2(goal.x-tx,goal.z-tz)};
   await walk(goal,{outdoor});
   check();
   const after=r.pose(),gap=Math.hypot(after.x-tx,after.z-tz);
   if(after.level!==entry.level||Math.hypot(after.x-goal.x,after.z-goal.z)>.035)throw Error('Arrival beside '+name+' was not confirmed');
   if(!nearFloor){
     const yawError=Math.abs(Math.atan2(Math.sin(after.yaw-goal.yaw),Math.cos(after.yaw-goal.yaw)));
     if(yawError>.06)throw Error('Facing '+name+' was not confirmed');
   }
   const detail={name,level:after.level+1,distance:gap,motion:Math.hypot(after.x-p.x,after.z-p.z),fromLevel:p.level+1};
   window.dispatchEvent(new CustomEvent('echo:approach-verified',{detail}));
   trace('Reached '+name+' · Level '+(after.level+1)+' · '+gap.toFixed(2)+' m from its scene point');
   report((show?'Camera facing ':'Arrived beside ')+name+'.');
   await phase(show?'Camera view of '+name:'Arrival confirmed beside '+name);
 }

 async function toward(name){
   const entry=lookup(name);
   if(!entry)throw Error('Object not found in the scene: '+name);
   const p=r.destination(entry.name)?.dest;
   if(!p)throw Error('No route to '+name);
   await walk(p);
 }
 async function push(target,activate,seed){
   await stow();
   const [x,y,z]=target,level=Number(y>3);
   const positions=[];
   if(seed)positions.push({...seed,level,yaw:0});
   for(const a of [0,.5,-.5,1.05,-1.05,1.57,-1.57,2.1,-2.1,Math.PI])
     for(const d of [.35,.46,.58,.67]){
       const off=.19;
       const X=x+d*Math.sin(a)+off*Math.cos(a),Z=z+d*Math.cos(a)-off*Math.sin(a);
       if(t.valid(X,Z,level))positions.push({x:X,z:Z,level,yaw:a});
     }
   for(const p of positions){
     check();
     if(!echoGroundRig.searchMap().route(r.pose(),p))continue;
     try{await walk(p)}catch(e){check();continue}
     const sol=t.solve(target);
     if(sol.gap>.037)continue;
     await joints(sol.q);
     if(t.point().distanceTo({x,y,z})<=.055&&activate())return;
   }
   throw Error('ECHO couldn’t reach the switch');
 }
 async function bar(lift){
   const held=t.barState().held;
   if(lift===held)return;
   if(t.held())await stow();
   const origin=[-2.31,.91,-4.18],center=origin,offset=.21;
   const targets=h=>[[center[0]+offset,h,center[2]],[center[0]-offset,h,center[2]]];
   const drive=async h=>{
     const [a,b]=targets(h),left=t.solve(a,'left'),right=t.solve(b,'right');
     if(left.gap>.059||right.gap>.059)throw Error('Couldn’t reach the barbell');
     await joints({...left.q,...right.q});
   };
   const fingers=v=>Object.fromEntries(['l','r'].flatMap(k=>[1,3,4].map(n=>[k+'_finger'+n,v])));
   let ok=false;
   for(const d of [.29,.32,.36,.4,.46]){
     const p={x:center[0],z:center[2]+d,yaw:0,level:0};
     if(!t.valid(p.x,p.z,0)||!echoGroundRig.searchMap().route(r.pose(),p))continue;
     try{await walk(p)}catch(e){check();continue}
     const [a,b]=targets(origin[1]);
     if(t.solve(a,'left').gap<.058&&t.solve(b,'right').gap<.058){ok=true;break}
   }
   if(!ok)throw Error('Barbell rack is out of reach');
   if(lift){
     await joints(fingers(0));await drive(.91);await joints(fingers(-.62));
     if(!t.gripBar())throw Error('Two-handed contact was not confirmed');
     for(const h of [.945,.98,1.015,1.05])await drive(h);
     if(t.barState().rise<.085)throw Error('Lift not confirmed');
   }else{
     for(const h of [1.015,.98,.945,.91])await drive(h);
     if(!t.releaseBar())throw Error('Barbell is not over the rack');
     await joints(fingers(0));
   }
 }

 const names={bathroom:'bathroom door',bath_tap:'sink and faucet',shower:'shower',toilet:'toilet lid',bath_cabinet:'bathroom cabinet',kitchen_cabinet:'kitchen shelves',wardrobe:'bedroom wardrobe',towel:'towel',bed_left:'left bed',bed_right:'right bed',floor_main:'downstairs floor',floor_upper:'upstairs floor',floor_bath:'bathroom floor'};
 async function bathAccess(key){
   if(!['bath_tap','shower','toilet','bath_cabinet','towel','floor_bath'].includes(key))return;
   const door=t.houseFixture?.('bathroom');
   if(door&&door.value===false){
     const g=t.houseStand('bathroom');if(!g)throw Error('Couldn’t approach the closed bathroom door');
     await walk(g);t.houseFixture('bathroom',true);await phase('Opened the door to enter the bathroom');
   }
 }
 async function atFixture(key){
   await bathAccess(key);
   const g=t.houseStand?.(key);
   if(!g)throw Error('No clear approach: '+(names[key]||key));
   await walk(g);return g;
 }
 async function gesture(key,alternate=false){
   const f=t.houseFixture?.(key);
   if(f?.point?.every(Number.isFinite)){
     const sol=t.solve(f.point);
     if(sol.gap<.059){await joints(sol.q);return;}
   }
   // The scripted demo can operate virtual fixtures; don't report an unmeasured touch.
   await joints({r_s_x:.83,r_e_x:-.53,r_w_x:alternate?.29:-.18,r_finger1:-.34});
 }
 const resetHand=()=>joints({r_s_x:0,r_e_x:-.11,r_w_x:.06,r_finger1:0});
 async function fixture(key,on){
   if(!t.houseFixture?.(key))throw Error('Fixture not found in the scene: '+key);
   await phase('Approach the target: '+names[key]);await atFixture(key);
   if(t.houseFixture(key)?.value===on){await phase('Already in the target state: '+names[key]);return}
   await phase((key.startsWith('bed')?'Making the ':'Changing state: ')+names[key]);
   if(key.startsWith('bed')){
     for(let i=0;i<8;i++){
       check();await joints({r_s_x:.8+i*.034,r_w_x:i%2?.25:-.23,r_e_x:-.42});await sleep(165);
       if(i===3)await phase('Straightening the cover along the edge of the bed');
     }
   }else await gesture(key);
   const after=t.houseFixture(key,on);
   if(after?.value!==on)throw Error('Expected state not confirmed');
   await sleep(600);check();await resetHand();
   await phase('Scene confirmed: '+names[key]+(on?' active or open':' closed or off'));
 }
 async function floor(key,dry){
   if(!t.houseFixture?.(key))throw Error('Surface not loaded');
   await phase((dry?'Approach the wet area: ':'Bring cleaning tools to the ')+names[key]);await atFixture(key);
   const start=t.houseFixture(key).value;
   if(dry&&start.wet<=.01){await phase('Surface is already dry');return}
   if(!t.houseMop?.(true))throw Error('Couldn’t get the mop ready');
   try{
     await phase(dry?'Starting to remove water from the surface':'Mop in hand; starting the first pass');
     for(let i=1;i<=12;i++){
       check();
       const side=i%4<2?1:-1;const stride=i%3===0?.045:0;
       await joints({r_s_x:.89+side*.10,r_e_x:-.45+(i%2?.12:-.12),r_w_x:side*.31});
       if(stride){
         const a=await r.apply(token,{status:'move',base:[i%2?stride:-stride,0,0],dq:{}},r.pose(),signal);
         if(!a.blocked)t.sync();
       }
       t.houseFixture(key,dry?{wet:Math.max(0,start.wet*(1-i/12)),clean:start.clean}:{wet:.48,clean:Math.min(1,start.clean+(1-start.clean)*i/12)});
       if([3,6,9].includes(i))await phase((dry?'Drying section ':'Mopping section ')+(i/3)+' of 4');
       await sleep(520);
     }
     if(dry){if(t.houseFixture(key).value.wet>.02)throw Error('Water remains on the surface');}
     else if(t.houseFixture(key).value.clean<.99)throw Error('Cleaning was not confirmed');
     await phase(dry?'Verified: surface is dry':'Verified: surface is clean');
   }finally{t.houseMop(false);if(!signal.aborted)await resetHand()}
 }
 async function wipe(which){
   const key=which==='bath_cabinet_outer'?'bath_cabinet':which;
   await phase('Approaching with a cloth: '+names[key]);await atFixture(key);
   if(['bath_cabinet','kitchen_cabinet'].includes(key)&&which!=='bath_cabinet_outer'&&!t.houseFixture(key)?.value){
     await gesture(key);t.houseFixture(key,true);await phase('Opening the cabinet to reach the inside');
   }
   await phase(which==='bath_cabinet_outer'?'Wiping the outside of the cabinet doors':'Wiping accessible surfaces');
   for(let i=0;i<10;i++){check();await joints({r_s_x:.82+(i%2)*.23,r_e_x:-.54+(i%3)*.10,r_w_x:i%2?.29:-.29});await sleep(340);if(i===4)await phase('Halfway through; moving to the next section');}
   await resetHand();await phase('Finished wiping the surface');
 }
 const recipes={
   breakfast:['DELIVER cup table','BREW','DELIVER fruit board','CUT'],
   kitchen_finish:['WASH','DELIVER cup sink','WIPE kitchen_cabinet','FIX kitchen_cabinet off','MOP floor_main'],
   shower_prep:['FIX bathroom on','FIX towel on','FIX shower on'],
   shower_finish:['FIX shower off','DRY floor_bath','FIX towel off'],
   bath_full:['FIX bathroom on','WIPE bath_tap','WIPE shower','WIPE bath_cabinet','FIX bath_cabinet off','MOP floor_bath','DRY floor_bath','FIX towel off'],
   mop_both:['MOP floor_main','UP','MOP floor_upper'],
   floor_full:['VACUUM','MOP floor_main'],
   beds_both:['FIX bed_left on','FIX bed_right on','FIX wardrobe off'],
   night:['FAN 0','PURIFIER 0','FIX bed_left on','FIX bed_right on','FIX wardrobe off'],
   fresh:['FAN 1','PURIFIER 1'],
   gym:['DELIVER dumbbell dumbbell_home','GO Weight rack'],
   tea:['DELIVER plate table','DELIVER cup rest','DELIVER fruit board','CUT'],
   tea_finish:['DELIVER cup sink','WASH','DELIVER fruit board','FIX kitchen_cabinet off'],
   study:['FIX wardrobe off','GO Desk','PHOTO'],
   prep_floor:['DELIVER dumbbell dumbbell_home','DELIVER vacuum dock','STOW'],
   sponge:['TAKE sponge','FIX bath_tap on','FIX bath_tap off','STOW'],
   plate:['WASH','DELIVER plate rack','STOW'],
   dry_towel:['DRY floor_bath','FIX towel off'],
   sleep_left:['FIX bed_left on','FIX wardrobe off','GO Left bedroom bed'],
   sleep_right:['FIX bed_right on','FIX wardrobe off','GO Right bedroom bed'],
   inspect_wardrobe:['FIX wardrobe on','CAPTURE wardrobe'],
   inspect_bath_cabinet:['FIX bath_cabinet on','CAPTURE bath_cabinet','FIX bath_cabinet off'],
   put_away_tools:['STOW','DELIVER sponge rack','DELIVER vacuum dock','STOW'],
   reset_bathroom:['FIX bathroom on','FIX bath_tap off','FIX shower off','FIX toilet off','FIX towel off','DRY floor_bath','FIX bath_cabinet off','FIX bathroom off'],
 };
 async function goAction(script){
 const [op,...rest]=script.split(' '),arg=rest.join(' '),k=rest[0];
   if(op==='WORK'){
     const list=recipes[k];if(!list)throw Error('Scenario not found');
     for(const [i,s] of list.entries()){check();report('Step '+(i+1)+' of '+list.length);await goAction(s);await sleep(360);}
     return;
   }
   if(op==='MOP'||op==='DRY')return floor(k,op==='DRY');
   if(op==='FIX')return fixture(k,rest[1]==='on');
   if(op==='WIPE')return wipe(k);
   if(op==='CAPTURE'){await atFixture(k);await photo();await phase('Camera frame: '+names[k]);return}
   if(op==='NEAR'||op==='VIEW')return nearObject(arg,target,op==='VIEW');
   if(op==='GO'||op==='SHOT'){
     await toward(arg);
     if(op==='SHOT'){
       await joints({neck_x:0,neck_y:0});await photo();
     }
     return;
   }
   if(op==='SCAN'){
     const p=r.pose();await joints({neck_x:0,neck_y:0});
     for(let i=0;i<4;i++){check();await echoGroundRig.searchStep({...p,yaw:p.yaw+i*Math.PI/2},signal);await photo()}
     await echoGroundRig.searchStep(p,signal);return;
   }
   if(op==='PHOTO'){await photo();return}
   if(op==='WASH')return await wash();
   if(op==='VACUUM')return await vacuumFloor();
   if(op==='SCOPE'){
     try{await telescope(Number(k));return}
     catch(e){
       check();if(!/out of reach|contact/i.test(e.message))throw e;
       report('Setting the angle with the virtual controls');
       await joints({r_s_x:.83,r_e_x:-.77,r_finger1:-.39});
       const start=t.angle(),goal=Number(k);
       for(let i=1;i<=12;i++){check();t.tilt(start+(goal-start)*i/12);await sleep(90)}
       await joints({r_finger1:0,r_s_x:0,r_e_x:0});
       if(Math.abs(t.angle()-goal)>.1)throw Error('Target angle not reached');
       return;
     }
   }
   if(op==='TAKE'){await take(k);await phase('Checking the grasp');return}
   if(op==='DELIVER'){await deliver(k,rest[1]);await phase('Object is on the target surface');return}
   if(op==='STOW')return await stow();
   if(op==='BAR')return await bar(k==='1');
   if(op==='UP'||op==='DOWN'){
     const level=Number(op==='UP');
     return await walk({x:-7.4,z:level?-5.04:2.55,level,yaw:level?-1.57:1.57});
   }
   if(['FORWARD','BACK','LEFT','RIGHT','ROTATE'].includes(op)){
     const d=op==='ROTATE'?Number(k)*Math.PI/180:Number(k)/100;
     const n=Math.ceil(Math.abs(d)/.14);
     for(let i=0;i<n;i++)await move({},({FORWARD:[d/n,0,0],BACK:[-d/n,0,0],LEFT:[0,d/n,0],RIGHT:[0,-d/n,0],ROTATE:[0,0,d/n]})[op]);
     return;
   }
   if(op==='WAVE'||op==='NOD'){
     const q=r.state().q;await stow();
     if(op==='NOD'){for(const x of [.21,-.19,.21,0])await joints({neck_x:x});return}
     const side=k==='left'?'l':'r',mirror=side==='r'?-1:1;
     await joints({[side+'_s_z']:mirror*1.25,[side+'_s_x']:1.12,[side+'_e_x']:-.23});
     for(const z of [.72,-.72,.72,-.72])await joints({[side+'_w_z']:z});
     const original=Object.fromEntries(Object.entries(q).filter(([a])=>a.startsWith(side+'_')&&/_[sew]_/.test(a)));
     return await joints(original);
   }
   if(op==='FAN'||op==='PURIFIER'){
     const on=k==='1';
     if(t.deviceOn(op)!==on&&op==='FAN'){
       await push(t.devicePoint(op),()=>t.setDevice(op,on),{x:1.13,z:4.77});
     }else if(t.deviceOn(op)!==on){
       await stow();
       const name=op==='FAN'?'Pedestal fan':'Air purifier';
       await toward(name);
       report('Using the virtual controls');
       await joints({r_s_x:.83,r_e_x:-.77,r_finger1:-.39});
       check();t.setDevice(op,on,true);await sleep(330);check();
       await joints({r_finger1:0,r_s_x:0,r_e_x:0});
     }
     if(t.deviceOn(op)!==on)throw Error('Switch did not respond');
     return;
   }
   if(['BREW','LAUNDRY','WASHER_OFF'].includes(op)){
     await phase(op==='BREW'?'Approaching the coffee machine':'Approaching the washing machine');
     const coffee=op==='BREW',off=op==='WASHER_OFF';
     if(!coffee&&(r.washerStatus()==='running')===!off)return;
     const target=t.buttonPoint(op);
     if(coffee)r.coffeeHome();else if(!off)r.washerHome();
     await push(target,()=>coffee?['brewing','filled'].includes(r.coffeeStatus()):off?t.washerOff():r.washerStatus()==='running',coffee?{x:3.627,z:-4.41}:{x:-.128,z:-4.582});
     await phase(coffee?'Button pressed; coffee is pouring':'Checking the washer setting');
     if(coffee){while(r.coffeeStatus()==='brewing'){check();await sleep(80)}if(r.coffeeStatus()!=='filled')throw Error('Coffee did not pour')}
     return;
   }
   if(!['BED','ROBOVAC','CUT','COOK'].includes(op))throw Error('No movement routine for this scenario');
   const [at,h,flag]=({BED:['bed',.08,'made'],ROBOVAC:[null,0,'vacuumed'],CUT:['board',.16,'sliced'],COOK:['hob',.155,'cooked']})[op];
   if(t.flags[flag])return;
   if(op==='CUT')await deliver('fruit','board');
   if(op==='COOK')await deliver('fruit','hob');
   await stow();
   if(at){await approach(at);await reach(at,h)}
   else await toward('Robot vacuum');
   const n=op==='ROBOVAC'?65:12;
   for(let i=1;i<=n;i++){
     check();if(at)await reach(at,h+(op==='CUT'&&i%2?.1:0),op==='BED'?(i/n)*.18:(i%2?.055:-.055));
     t.progress(op==='ROBOVAC'?'VACUUM':op,i/n);await sleep(op==='ROBOVAC'?85:105);
   }
   if(op==='ROBOVAC'&&t.remaining('VACUUM'))throw Error('Debris remains on the floor');
   t.flags[flag]=true;
 }
 try{
   const [op,k]=script.split(' ');
   if(!['STOW','BAR','NEAR','VIEW'].includes(op)&&!(op==='VACUUM'&&t.held()==='vacuum')&&!((op==='TAKE'||op==='DELIVER')&&t.held()===k))await stow();
   await phase('Starting the selected scenario');
   await goAction(script);
   if(!['TAKE','BAR','NEAR','VIEW'].includes(op))await stow();
   await phase('Final result check');
 }finally{r.end(token)}
}

