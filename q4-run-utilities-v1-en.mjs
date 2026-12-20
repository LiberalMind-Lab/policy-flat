// Public Run shortcuts are resolved against named objects in the current scene.
export const normalize = s => String(s??'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[\p{Pd}_]/gu,' ').replace(/[^\p{L}\p{N}\s]/gu,' ').trim().replace(/\s+/g,' ');
// Explicit aliases preserve word groups and avoid interpreting one short word inside another.
const aliases = Object.fromEntries(Object.entries({
 'Living sofa':['sofa','couch','living room','диван','дивану','гостиная','гостиной'],
 'Coffee table':['журнальный столик','журнальному столику'],
 'Living TV':['tv','television','телевизор','телевизору'],
 'Refrigerator':['fridge','холодильник','холодильнику'],
 'Kitchen sink':['kitchen sink','раковина на кухне','раковине на кухне','кухонная раковина','кухонной раковине','мойка','мойке'],
 'Kitchen island':['island','kitchen counter','остров','острову','островок','островку','кухонный остров','кухонному острову'],
 'Dining table':['table','dining room table','обеденному столу','обеденный стол'],
 'Left bedroom bed':['left bed','left bedroom','левая кровать','левой кровати','левая спальня','левой спальне'],
 'Right bedroom bed':['right bed','right bedroom','правая кровать','правой кровати','правая спальня','правой спальне'],
 'Desk':['upstairs desk','study desk','study','кабинет','кабинету','письменный стол','письменному столу'],
 'Library bookshelf':['bookshelf','library','bookcase','книжный шкаф','книжному шкафу','библиотека','библиотеке'],
 'Barbell':['weights bar','штанга','штангу','штанге'],
 'Treadmill':['running machine','беговая дорожка','беговой дорожке','дорожка','дорожке'],
 'Weight rack':['gym','gym rack','тренажерный зал','залу','стойка для гантелей','стойке для гантелей'],
 'Espresso machine':['espresso','coffee machine','coffee maker','coffee brewer','кофемашина','кофемашине','кофеварка','кофеварке'],
 'Washing machine':['washer','laundry machine','стиралка','стиралке','стиральная машина','стиральной машине'],
 'Pedestal fan':['fan','standing fan','вентилятор','вентилятору'],
 'Air purifier':['purifier','очиститель воздуха','очистителю воздуха'],
 'Robot vacuum':['robotic vacuum','robot hoover','робот пылесос','роботу пылесосу','румба'],
 'Laptop':['notebook','ноутбук','ноутбуку'],
 'Headphones':['headset','наушники','наушникам'],
 'Blender':['блендер','блендеру'],
 'Toaster':['тостер','тостеру'],
 'Electric kettle':['kettle','чайник','чайнику'],
 'Induction hob':['stove','cooktop','плита','плите'],
 'Spin bike':['exercise bike','velotrain','велотренажер','велотренажеру'],
 'Kettlebell':['гиря','гире'],
 'Acoustic guitar':['гитара на стойке','гитаре на стойке'],
 'Kitchen drawer 1':['first kitchen drawer','первому кухонному ящику','кухонному ящику 1'],
 'Kitchen drawer 2':['second kitchen drawer','второму кухонному ящику','кухонному ящику 2'],
 'Kitchen drawer 3':['third kitchen drawer','третьему кухонному ящику','кухонному ящику 3'],
 'Telescope':['scope','телескоп','телескопу'],
 'Chess board':['chess','chessboard','chess table','шахматы','шахматам','шахматная доска','шахматной доске'],
 'Performance guitar':['guitar','acoustic guitar','гитара','гитару','гитаре'],
 'Garden lawn mower':['lawn mower','lawnmower','mower','газонокосилка','газонокосилке'],
 'Bathroom door':['bathroom','bath','ванная','ванную','ванной','дверь ванной','двери ванной'],
 'Bathroom tap':['bathroom sink','bathroom tap','раковина в ванной','раковине в ванной','кран в ванной','крану в ванной'],
 'Bathroom sink and faucet':['bathroom sink','bathroom tap','раковина в ванной','раковине в ванной','кран в ванной','крану в ванной'],
 'Shower tray':['shower','душ','душу','душевая','душевой'],
 'Toilet lid':['toilet','унитаз','унитазу'],
 'Bathroom cabinet':['bathroom cupboard','шкафчик в ванной','шкафчику в ванной'],
 'Kitchen shelves':['kitchen cabinet','kitchen cupboard','кухонный шкаф','кухонному шкафу'],
 'Bedroom wardrobe':['wardrobe','шкаф','шкафу','гардероб','гардеробу'],
 'Bathroom towel':['towel','полотенце','полотенцу'],
 'Stick vacuum':['vacuum','hand vacuum','hand held vacuum','handheld vacuum','stick hoover','ручной пылесос','ручному пылесосу','пылесос','пылесосу'],
 'Cup':['mug','coffee cup','чашка','чашке','кружка','кружке'],
 'Plate':['dish','тарелка','тарелке'],
 'Sponge':['scrub sponge','губка','губке'],
 'Fruit':['apple','фрукт','фрукту','яблоко','яблоку'],
 'Dumbbell':['hand weight','гантель','гантели'],
 'Mop':['floor mop','швабра','швабре'],
}).map(([k,v])=>[normalize(k),v.map(normalize)]));
const itemTitles={cup:'Cup',plate:'Plate',sponge:'Sponge',fruit:'Fruit',dumbbell:'Dumbbell',vacuum:'Stick vacuum',mop:'Mop'};
const trimCourtesy=text=>normalize(text).replace(/^(?:(?:could|can|would) you |please |echo |пожалуйста |эхо )+/,'').replace(/(?: please| пожалуйста)$/,'');
const robotMention=/\b(?:robot(?:ic)? (?:vacuum|hoover)|roomba|robovac)\b|(?:^| )(?:робот(?:а|ом|у)? пылесос(?:а|ом|у)?|румба)(?: |$)/u;
export const explicitRobotVacuum=prompt=>robotMention.test(normalize(prompt));
const negation=/^(?:do not |don t |never |не |нельзя )|(?:^| )(?:do not|don t|не нужно|не надо)(?: |$)/u;
const robotExcluded=/(?:^| )(?:not|without|instead of|без|не|вместо) (?:using |the |с помощью )?(?:robot(?:ic)? (?:vacuum|hoover)|roomba|robovac|робот(?:а|ом|у)? пылесос(?:а|ом|у)?|румба)(?: |$)/u;
const robotWant=/^(?:(?:run|start|turn on|switch on|activate|use|enable) (?:the )?|(?:start|turn|switch) (?:the )?|(?:запусти(?:те)?|включи(?:те)?|используй(?:те)?) )(?:robot(?:ic)? (?:vacuum|hoover)|roomba|robovac|робот(?:а|ом|у)? пылесос(?:а|ом|у)?|румба)(?:$| (?:on |please$|now$|сейчас$))/u;
export function permittedRobotVacuum(prompt){
 const s=trimCourtesy(prompt);
 return explicitRobotVacuum(s)&&!negation.test(s)&&!robotExcluded.test(s)&&(robotWant.test(s)
  ||/^(?:clean(?: up)?|vacuum) (?:the )?(?:floor |house |living room )?(?:with|using) (?:the )?(?:robot(?:ic)? vacuum|roomba|robovac)(?: now)?$/u.test(s)
  ||/^(?:пропылесось|сделай уборку|уберись) (?:с помощью )?роботом пылесосом$/u.test(s));
}
export function affirmativeCleanup(prompt){
 const s=trimCourtesy(prompt);
 return !negation.test(s)&&!/(?:^| )(?:mop|швабра|шваброй)(?: |$)/u.test(s)
  &&!permittedRobotVacuum(s)
  &&/^(?:clean(?:up| up)?|do (?:the |some )?cleaning|tidy up|vacuum)(?:$| )|^(?:пропылесось(?:те)?|сделай(?:те)? уборку|уберись(?:те)?|наведи(?:те)? порядок)(?:$| )/u.test(s);
}

const fixtureTitles={
 bathroom:'Bathroom door',bath_tap:'Bathroom sink and faucet',shower:'Shower tray',toilet:'Toilet lid',
 bath_cabinet:'Bathroom cabinet',towel:'Bathroom towel',kitchen_cabinet:'Kitchen shelves',wardrobe:'Bedroom wardrobe',
 drawer_1:'Kitchen drawer 1',drawer_2:'Kitchen drawer 2',drawer_3:'Kitchen drawer 3',
 bed_left:'Left bedroom bed cover',bed_right:'Right bedroom bed cover',
 floor_main:'Living room floor',floor_upper:'Gallery floor',floor_bath:'Bathroom floor'
};
export function objectEntries(rig){
 const list=rig.worldMap().map(x=>({...x,nativeName:x.name,name:fixtureTitles[x.fixture]??x.name})), tools=rig.tools;
 for(const [item,name] of Object.entries(itemTitles)){
  const x=tools.items?.[item];
  const spot=tools.spots?.[x?.at];
  if(!x||!spot&&x.at!=='hand')continue;
  if(!spot&&tools.held?.()!==item)continue;
  const xyz=spot?[spot[0],spot[1]+(x.h??0),spot[2]]:[rig.pose().x,1,rig.pose().z];
  const level=spot?Number(spot[1]>3):rig.pose().level;
  const existing=list.findIndex(e=>normalize(e.name)===normalize(name));
  const entry={name,xyz,level,item};
  if(existing<0)list.push(entry);else list[existing]=entry;
 }
 return list.filter(x=>x.name&&x.xyz?.every(Number.isFinite)&&[0,1].includes(x.level));
}
function score(entry,query){
 const name=normalize(entry.name),all=aliases[name]??[];
 if(name===query||normalize(entry.nativeName)===query)return 100;
 if(all.includes(query))return 96;
 if(query.length<3)return 0;
 const boundary=(a,b)=>(' '+a+' ').includes(' '+b+' ');
 if(boundary(name,query))return 78+Math.min(query.length,14)/20;
 if(all.some(a=>boundary(a,query)))return 73+Math.min(query.length,14)/20;
 return 0;
}
const floorHint=s=>/\b(?:second floor|upstairs|upper floor|level 2)\b|(?:^| )(?:втором этаже|второй этаж|вверху)(?: |$)/u.test(s)?1:
 /\b(?:first floor|downstairs|ground floor|level 1)\b|(?:^| )(?:первом этаже|первый этаж|внизу)(?: |$)/u.test(s)?0:null;
const stripFloor=s=>s.replace(/(?: on| at| in)?\s*(?:the )?\b(?:second floor|first floor|ground floor|upper floor|upstairs|downstairs|level [12])$/u,'')
 .replace(/(?: на)? (?:втором этаже|первом этаже|вверху|внизу)$/u,'').trim();
export function resolveUtility(prompt,rig){
 const s=trimCourtesy(prompt);if(!s)return null;
 if(negation.test(s))return explicitRobotVacuum(s)?{error:'The robot vacuum was not started.'}:null;
 const walking=s.match(/^(?:(?:go|walk|move|head|come|step)(?: up| over)? (?:to|toward|towards)|approach|stand (?:next to|by|beside)|get (?:closer|close) to|подойди(?:те)? (?:к|ко)|подойти (?:к|ко)|иди (?:к|ко)|сходи (?:к|ко)|двигайся (?:к|ко)|подойдем (?:к|ко)) (.+)$/u);
 const inspect=s.match(/^(?:show me|look at|inspect|take (?:a )?(?:photo|picture) of|покажи(?:те)?|осмотри(?:те)?|посмотри(?:те)? на|сфотографируй(?:те)?) (.+)$/u);
 const match=walking??inspect;
 if(match){
  const wanted=match[1].replace(/^(?:the |a |an |this |that |этому |этой |этот |эту )+/,'');
  // Do not steal established multistep prompts from the main catalog.
  if(/\b(?:then|and then|and (?:turn|play|open|close|start|stop|set|brew|pick|take|carry|clean|vacuum|wash|move))\b|(?:^| )(?:затем|потом|и (?:открой|закрой|возьми|включи|выключи|поставь|помой|убери))(?: |$)/u.test(wanted))return null;
  let query=stripFloor(wanted);
  if(!query||/^(?:the |a )?(?:floor|этаж|stairs|лестнице)$/u.test(query))return null;
  if(inspect&&/^(?:the )?(?:upstairs bedroom|спальню на втором этаже)$/u.test(wanted))return null;
  const floor=floorHint(wanted);
  const any=/^(?:any (?:object|item|thing)|something|любой вещи|любому предмету|чему нибудь)$/u.test(query);
  let entries=objectEntries(rig);
  if(floor!==null)entries=entries.filter(e=>e.level===floor);
  let target;
  if(any){
   const p=rig.pose();
   target=entries.filter(e=>!e.item||rig.tools.held?.()!==e.item)
     .sort((a,b)=>(a.level!==p.level?9:0)-(b.level!==p.level?9:0)+Math.hypot(a.xyz[0]-p.x,a.xyz[2]-p.z)-Math.hypot(b.xyz[0]-p.x,b.xyz[2]-p.z))[0];
  } else{
   const exact=entries.map(e=>({e,n:Math.max(score(e,query),score(e,wanted))})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
   if(exact.length>1&&Math.abs(exact[0].n-exact[1].n)<.01)
    return {error:'Which object? Try '+exact.slice(0,4).map(x=>x.e.name).join(' or ')+'.'};
   target=exact[0]?.e;
  }
  if(!target){
   // Old catalog fixture-photo actions include named rooms. Let the original path handle names not in the live object map.
   return {error:'No named object matched “'+(query??wanted).slice(0,64)+'”. Try a coffee machine, guitar, chess board, or another visible object.'};
  }
  return {id:inspect?'VIEW':'APPROACH',en:(inspect?'Inspect ':'Walk to ')+target.name,op:(inspect?'VIEW ':'NEAR ')+target.name,target};
 }
 if(permittedRobotVacuum(s))return {id:'009',en:'Run the robot vacuum',op:'ROBOVAC'};
 if(explicitRobotVacuum(s)&&!robotExcluded.test(s))return null;
 // Preserve specific kitchen/bathroom/mop scripts, and never let generic cleanup activate the robot vacuum.
 if(/^(?:clean up(?: (?:the )?(?:house|home|floors?|villa|place))?|cleanup|do (?:the |some )?cleaning|clean(?: (?:the )?(?:house|home|floors?|villa))?|tidy up(?: (?:the )?(?:house|home|floors?|place))?|уберись|убраться|убери(?:сь)? дома|сделай уборку|наведи порядок|наведи чистоту|уборка|уборку сделай|убери (?:дом|пол)|сделай уборку (?:по дому|в доме|в квартире)|пропылесось|пылесось|vacuum|vacuum (?:the )?(?:floor|floors|house))(?: (?:now|please|with (?:the )?(?:stick|handheld) vacuum|without (?:the )?robot vacuum|без робота пылесоса|ручным пылесосом))?$/u.test(s)||/^(?:use (?:the )?(?:handheld|stick) vacuum|пропылесось ручным пылесосом)$/u.test(s))
  return {id:'008',en:'Clean with the stick vacuum',op:'VACUUM'};
 if(/^(?:put (?:away|back) (?:the )?cleaning tools|return (?:the )?cleaning tools|убери (?:все )?инструменты для уборки|убери пылесос и швабру)$/u.test(s))
  return {id:'TIDY-TOOLS',en:'Put away the cleaning tools',op:'WORK put_away_tools'};
 if(/^(?:leave (?:the )?bathroom ready|reset (?:the )?bathroom|prepare (?:the )?bathroom for (?:the )?next person|подготовь ванную для следующего человека)$/u.test(s))
  return {id:'BATH-RESET',en:'Reset the bathroom',op:'WORK reset_bathroom'};
 return null;
}

