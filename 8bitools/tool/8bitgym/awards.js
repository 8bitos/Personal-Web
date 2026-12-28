// History-derived achievements. Dates use the same local calendar as the planner.
const GymAwards = (() => {
  'use strict';
  const rarity=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Secret'];
  const xp=[25,50,100,250,500,1000,100];
  const colors=['#b0c5db','#48dda1','#5ca7ff','#bc8cff','#ffb346','#ff637e','#64e7ef'];
  const groups=['Journey','Consistency','Strength','Volume','Muscle','Exercise','Lifestyle','Secret'];
  const muscles=[
    ['Chest','Iron Chest'],['Lats','Wings of Freedom'],['Upper Back','Armored Back'],
    ['Shoulders','Boulder Shoulders'],['Biceps','Gun Show'],['Triceps','Triple Threat'],
    ['Forearms','Iron Grip'],['Quadriceps','Tree Trunks'],['Hamstrings','Steel Springs'],
    ['Glutes','Powerhouse'],['Calves','Diamond Calves'],['Abdominals','Brick Wall'],['Traps','Bull Neck']
  ];
  const catalog=[];
  function add(group,key,goal,name,rank,description,art,tier) {
    catalog.push({id:key+'-'+goal,group,key,goal,name,rank,description,art,tier,points:xp[rank]});
  }
  const firstGoal={
    sessions:'Complete your first workout|Selesaikan latihan pertama',
    perfect:'Complete every scheduled day in a week|Tuntaskan semua hari terjadwal dalam seminggu',
    prs:'Set your first personal record|Pecahkan rekor pribadi pertama'
  };
  const series=(group,key,goals,names,ranks,unit,arts)=>goals.forEach((goal,i)=>
    add(group,key,goal,names[i],ranks[i],goal===1 ? firstGoal[key] : goal.toLocaleString('en-US')+' '+unit,arts[i]));
  series(0,'sessions',[1,5,10,25,50,100,250,500,1000],
    ['New Game','Getting Started','The Adventurer','Iron Recruit','Warrior','Century Club','Gym Veteran','Immortal','Final Boss'],
    [0,0,1,1,2,3,4,5,5],'workouts|sesi latihan',['seed','glove','boots','shield','sword','hundred','crown','phoenix','dragon']);
  add(1,'spark',3,'Spark',0,'3 sessions in one week|3 sesi dalam satu minggu','spark');
  series(1,'perfect',[1,2],['Perfect Week','Double Trouble'],[1,2],'consecutive weeks completing every scheduled day|minggu berturut-turut menuntaskan semua hari terjadwal',['calendar','double']);
  series(1,'streak',[4,8,12,26,52],['Discipline','No Excuses','Built Different','Unbreakable','One Year Strong'],
    [2,3,3,4,5],'consecutive weeks meeting the weekly goal|minggu berturut-turut mencapai target mingguan',['fire','clock','anvil','chain','sun']);
  add(1,'return',1,'Comeback Arc',1,'Train again after 14 days away|Kembali setelah 14 hari absen','return');
  series(2,'prs',[1,10,50,100],['Breaking Limits','PR Hunter','Limit Breaker','Record Destroyer'],[0,1,2,3],
    'personal records|rekor pribadi',['bolt','target','hammer','bomb']);
  add(2,'raised',5,'New Heights',1,'Raise the load on 5 exercises|Naikkan beban di 5 gerakan','mountain');
  add(2,'progress',3,'Progressive Beast',2,'3 appearances with an improving best set|Set terbaik meningkat dalam 3 sesi berurutan','chart');
  add(2,'breaker',1,'Plateau Slayer',3,'Beat four matching top sets|Lampaui empat set terbaik yang sama','axe');
  add(2,'samePR',10,'Stronger Than Yesterday',4,'10 PRs on one exercise|10 PR dalam satu gerakan','cup');
  series(3,'kg',[1000,5000,10000,25000,50000,100000,250000,500000,1000000],
    ['Car Lifter','Elephant Strength','Bus Driver','Dinosaur Power','Tank Destroyer','Whale Lifter','Aircraft Carrier','Rocket Fuel','Atlas'],
    [0,1,1,2,2,3,3,4,5],'kg total volume|kg volume kumulatif',['car','elephant','bus','dino','tank','whale','plane','rocket','earth']);
  const metals=['Bronze','Silver','Gold','Platinum','Diamond'];
  muscles.forEach(([muscle,title],i)=>[25,100,250,500,1000].forEach((n,j)=>
    add(4,'muscle'+i,n,title+' · '+metals[j],j+1,n+' primary working sets · '+muscle+'|'+n+' set kerja utama · '+muscle,'anatomy'+i,j)));
  series(5,'pullups',[100,500],['Gravity Defier','King of the Bar'],[1,3],'pull-up reps|repetisi pull-up',['pull','king']);
  [
    ['cable',100,'Cable Commander','cable sets|set kabel','pulley'],
    ['smith',100,'Smith Specialist','Smith machine sets|set mesin Smith','rack'],
    ['curls',5,'Curl Collector','curl variations|variasi curl','scroll'],
    ['pulldown',100,'Wing Commander','lat pulldown sets|set lat pulldown','wing'],
    ['rows',100,'Rowing Captain','row sets|set rowing','anchor'],
    ['lateral',100,'Shoulder Architect','lateral raise sets|set lateral raise','lateral'],
    ['legs',10,'Leg Day Survivor','leg sessions|sesi kaki','leg'],
    ['coaster',50,'Core Engineer','Ab Coaster sets|set Ab Coaster','coaster'],
    ['db',250,'Dumbbell Master','dumbbell sets|set dumbbell','dumbbell'],
    ['machines',20,'Machine Operator','machine exercises|gerakan mesin','gear']
  ].forEach(([k,n,name,d,a])=>add(5,k,n,name,n>=200?3:n<20?1:2,n+' '+d,a));
  [
    ['early','Early Bird','Start before 07.00|Mulai sebelum pukul 07.00','bird'],
    ['night','Night Owl','Start after 20.00|Mulai setelah pukul 20.00','owl'],
    ['lunch','Lunch Break','Start between 11.00 and 13.00|Mulai antara pukul 11.00 dan 13.00','lunch'],
    ['weekend','Weekend Warrior','Train on Saturday or Sunday|Latihan Sabtu atau Minggu','tent'],
    ['birthday','Birthday Gains','Train on your birthday|Latihan saat ulang tahun','cake'],
    ['jan','New Year, New Me','Train on January 1|Latihan tanggal 1 Januari','firework']
  ].forEach(([k,n,d,a],i)=>add(6,k,1,n,i<4?0:2,d,a));
  series(6,'hours',[24,100],['Time Traveler','Hundred Hours'],[2,3],'hours of training|jam latihan',['sand','watch']);
  add(6,'month',16,'Monthly Regular',2,'16 distinct training days in one month|16 hari latihan berbeda dalam sebulan','month');
  [
    ['rest','Where Is My Rest Day?','Open the app on a scheduled rest day|Buka aplikasi pada hari istirahat','bed'],
    ['forgot','I Forgot Something','Use Smart Finish|Gunakan Smart Finish','bell'],
    ['undo','Ctrl + Z','Use Undo|Gunakan Undo','undo'],
    ['swap','Plan B','Swap an exercise|Ganti gerakan','swap'],
    ['variety','The Collector','Log 50 different exercises|Catat 50 gerakan berbeda','chest',50],
    ['nice','Nice.','Log exactly 69 reps in a session|Tepat 69 repetisi dalam satu sesi','dice'],
    ['repeat','Déjà Vu','Repeat all working sets of a routine|Ulangi semua set kerja rutinitas dengan hasil sama','mirror'],
    ['pixel','Pixel Perfect','Hit all planned sets and rep ranges|Capai semua target set dan rentang repetisi','pixel'],
    ['reliable','Old Reliable','Log an exercise in 25 sessions|Satu gerakan dalam 25 sesi','lock',25],
    ['backup','Gym Historian','Make a manual backup|Buat cadangan manual','book'],
    ['custom','The Curator','Create a custom exercise|Buat gerakan kustom','brush'],
    ['architect','Architect','Create 5 personal routines|Buat 5 rutinitas pribadi','ruler',5],
    ['party','Full Party','Train chest, back, shoulders, arms, legs and core in a week|Latih dada, punggung, bahu, lengan, kaki dan perut dalam seminggu','party'],
    ['hunter','Achievement Hunter','Unlock 50 achievements|Buka 50 achievement','gem',50],
    ['all','Completionist','Unlock every non-secret achievement|Buka semua achievement biasa','castle',catalog.length]
  ].forEach(([k,n,d,a,g=1])=>add(7,k,g,n,6,d,a));
  const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  function matches(w,r) {
    return r?.exercises.length>0 && r.exercises.length===w.exercises.length && r.exercises.every((p,i)=>{
      const ex=w.exercises[i], sets=ex.sets.filter(s=>s.completed&&s.type!=='warmup');
      const range=/^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(p.targetReps||'');
      return p.exerciseId===ex.exerciseId && range && sets.length===+p.targetSets &&
        sets.every(s=>s.reps>=+range[1] && s.reps<=+(range[2]||range[1]));
    });
  }
  function evaluate({workouts,exercises,routines,settings},tr,score,now=new Date()) {
    const stats=Object.create(null), dates=new Map(), byKey=new Map();
    for(const a of catalog) {
      if(!byKey.has(a.key)) byKey.set(a.key,[]);
      byKey.get(a.key).push(a);
    }
    let stamp=now.toISOString();
    function set(key,value=1) {
      if(!(value>(stats[key]||0))) return;
      stats[key]=value;
      for(const a of byKey.get(key)||[]) if(value>=a.goal) dates.set(a.id,dates.get(a.id)||stamp);
    }
    const inc=(key,n=1)=>set(key,(stats[key]||0)+n);
    const meta=new Map(exercises.map(e=>[e.id,e])), routine=new Map(routines.map(r=>[r.id,r]));
    const records=new Map(), repeats=new Map(), curls=new Set(), machines=new Set(), raised=new Set();
    let prev,week,month,days,matched,party,weekSessions,monthDays,streak=0,perfect=0,goal,planned;
    const logs=[...workouts].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    for(const w of logs) {
      const d=new Date(w.date);
      if(!Number.isFinite(+d)) continue;
      stamp=d.toISOString();
      const n=day(d), index=(d.getDay()+6)%7, monday=n-index;
      if(week!==monday) {
        if(monday!==week+7 || days?.size<goal) streak=0;
        if(monday!==week+7 || !planned?.length || matched?.size!==planned?.length) perfect=0;
        week=monday;days=new Set();matched=new Set();party=new Set();weekSessions=0;
        const plan=tr.weekPlan(routines,[],settings.planner,d);
        goal=w.awardPlan?.goal||plan.goal;
        planned=(w.awardPlan?.ids||plan.slots.map(s=>s.routine?.id)).map((id,i)=>({id,i})).filter(s=>s.id);
      }
      if(month!==d.getFullYear()*12+d.getMonth()){
        month=d.getFullYear()*12+d.getMonth();monthDays=new Set();
      }
      monthDays.add(n);set('month',monthDays.size);
      if(n-prev>=14) set('return');
      prev=n;
      set('spark',++weekSessions);
      if(!days.has(n)){
        days.add(n);
        if(days.size===goal) set('streak',++streak);
      }
      if(planned.some(s=>s.i===index && s.id===w.routineId) && !matched.has(index)){
        matched.add(index);
        if(matched.size===planned.length) set('perfect',++perfect);
      }
      inc('sessions');inc('kg',+w.totalVolume||0);inc('hours',(+w.durationSec||0)/3600);inc('prs',w.prs?.length||0);
      const hour=d.getHours()+d.getMinutes()/60;
      if(hour<7) set('early');
      if(hour>20) set('night');
      if(hour>=11 && hour<13) set('lunch');
      if(index>=5) set('weekend');
      if(d.getMonth()===0 && d.getDate()===1) set('jan');
      if(settings.awards?.birthday===(d.getMonth()+1)+'-'+d.getDate()) set('birthday');
      if(w.totalReps===69) set('nice');
      if(w.routineId){
        const signature=JSON.stringify(w.exercises.map(e=>[e.exerciseId,...tr.working(e).map(s=>tr.fields.map(k=>+s[k]||0))]));
        if(repeats.get(w.routineId)===signature) set('repeat');
        repeats.set(w.routineId,signature);
        if(w.awardPlan?.hit??matches(w,routine.get(w.routineId))) set('pixel');
      }
      const grouped=new Map();
      let legSets=0,allSets=0;
      for(const ex of w.exercises){
        const e=meta.get(ex.exerciseId);
        if(!e) continue;
        const sets=tr.working(ex).filter(s=>tr.valid(e.type,s));
        if(!sets.length) continue;
        if(!grouped.has(e)) grouped.set(e,[]);
        grouped.get(e).push(...sets);
      }
      for(const [e,sets] of grouped){
        const count=sets.length,name=e.name.toLowerCase(),gear=e.equipment||'';
        allSets+=count;
        const mi=muscles.findIndex(([m])=>m===e.muscle);
        if(mi>=0) inc('muscle'+mi,count);
        const section=[['Chest'],['Upper Back','Lats','Lower Back','Traps'],['Shoulders'],['Biceps','Triceps','Forearms'],['Quadriceps','Hamstrings','Calves','Glutes','Adductors','Abductors'],['Abdominals']].findIndex(g=>g.includes(e.muscle));
        if(section>=0) party.add(section);
        if(section===4) legSets+=count;
        if(/pull[ -]?up/.test(name)) inc('pullups',sets.reduce((v,s)=>v+(+s.reps||0),0));
        if(/cable/i.test(gear)) inc('cable',count);
        if(/smith/i.test(gear)) inc('smith',count);
        if(/dumbbell/i.test(gear)) inc('db',count);
        if(/machine/i.test(gear)) machines.add(e.id);
        if(/curl/.test(name)&&!/leg|hamstring/.test(name)) curls.add(e.id);
        if(/lat pull[ -]?down/.test(name)) inc('pulldown',count);
        if(/\brow(s|ing)?\b/.test(name)&&e.muscle!=='Cardio') inc('rows',count);
        if(/lateral raise/.test(name)) inc('lateral',count);
        if(/ab coaster/.test(name)) inc('coaster',count);
        const best=Math.max(...sets.map(s=>score(e.type,s)));
        const top=sets.filter(s=>s.type!=='dropset').sort((a,b)=>(e.type==='assisted_bodyweight'?-1:1)*(b.weight-a.weight)||b.reps-a.reps)[0];
        const rec=records.get(e.id)||{max:-Infinity,count:0,run:0,prs:0,flat:0};
        if(rec.count && best>rec.max+1e-8) set('samePR',++rec.prs);
        rec.run=best>rec.last+1e-8?rec.run+1:1;
        set('progress',rec.run);set('reliable',++rec.count);
        rec.max=Math.max(rec.max,best);rec.last=best;
        if(top && !['distance_duration','duration'].includes(e.type)){
          const weight=+top.weight||0;
          if(weight>rec.weight && e.type!=='assisted_bodyweight') raised.add(e.id);
          if(rec.flat>=4 && score(e.type,top)>rec.top+1e-8) set('breaker');
          rec.flat=rec.weight===weight && rec.reps===top.reps ? rec.flat+1 : 1;
          rec.weight=weight;rec.reps=top.reps;rec.top=score(e.type,top);
        }
        records.set(e.id,rec);
      }
      if(legSets>0 && legSets>=allSets/2) inc('legs');
      if(party.size===6) set('party');
      set('variety',records.size);set('machines',machines.size);set('curls',curls.size);set('raised',raised.size);
    }
    const events=settings.awards?.events||{};
    for(const key of ['rest','forgot','undo','swap','backup','custom','architect']){
      if(!events[key]) continue;
      stamp=events[key];set(key,key==='architect'?5:1);
    }
    const earned=catalog.filter(a=>dates.has(a.id)).map(a=>dates.get(a.id)).sort();
    stamp=earned[49];set('hunter',earned.length);
    const visible=catalog.filter(a=>a.rank!==6 && dates.has(a.id));
    stamp=visible.map(a=>dates.get(a.id)).sort().pop();set('all',visible.length);
    const list=catalog.map(a=>({...a,date:dates.get(a.id),value:Math.min(a.goal,stats[a.key]||0)}));
    const won=list.filter(a=>a.date).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||b.points-a.points);
    return {list,won,xp:won.reduce((sum,a)=>sum+a.points,0)};
  }
  return {evaluate,catalog,muscles,rarity,colors,matches,groups};
})();
if(typeof module!=='undefined') module.exports=GymAwards;
