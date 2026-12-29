/* Splunk Admin Trainer — standalone, no network dependencies. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TrainerCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = 1; // Persistent schema stays compatible with 1.0.0.
  const APP_VERSION = '1.1.0';
  const STATUSES = new Set(['SPRAWDZONE','WARUNKOWE','WADLIWE','NIEJEDNOZNACZNE','WIELE_POPRAWNYCH','DO_WERYFIKACJI','BRAK']);
  const MODES = new Set(['classic','quick','quiz','random','mistakes','favorites','exam']);
  const EXAM_COUNT = 56, EXAM_MINUTES = 57;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const str = (v,max=10000) => typeof v==='string' && v.length<=max;
  const int = (v,min=0,max=1000000000) => Number.isSafeInteger(v) && v>=min && v<=max;
  const assert = (ok,msg) => {if(!ok) throw new Error(msg);};
  const unique = a => new Set(a).size===a.length;
  const clone = o => JSON.parse(JSON.stringify(o));
  const isDomain = d => /^(?:[1-9]|1[0-7])$/.test(d);
  const isScorable = q => q.status==='SPRAWDZONE' && isDomain(q.domain) && q.answerIds.length>0 && q.options.length>1;
  const modeInteractive = m => ['quiz','random','mistakes','favorites','exam'].includes(m);
  function validateDb(db) {
    assert(isObj(db)&&db.schemaVersion===VERSION&&str(db.id,80)&&/^sha256:[a-f0-9]{64}$/.test(db.id),'Nieobsługiwany format bazy.');
    assert(str(db.name,200)&&db.name.length>0&&Array.isArray(db.domains)&&db.domains.length===17,'Nieprawidłowe dane blueprintu.');
    for (let i=0;i<17;i++) {
      const d=db.domains[i];
      assert(isObj(d)&&d.id===String(i+1)&&str(d.name,200)&&d.name.length&&d.weight===([4,8,11].includes(i+1)?10:5),'Nieprawidłowa domena '+(i+1));
    }
    assert(Array.isArray(db.questions)&&db.questions.length>0&&db.questions.length<=2000,'Nieprawidłowa liczba pozycji.');
    const ids=new Set();
    for (const q of db.questions) {
      assert(isObj(q)&&str(q.id,6)&&/^M\d{3,5}$/.test(q.id)&&!ids.has(q.id)&&int(q.number,1,99999)&&Number(q.id.slice(1))===q.number,'Nieprawidłowy lub powtórzony identyfikator pytania.');
      ids.add(q.id);
      assert(str(q.stem)&&q.stem.trim()&&STATUSES.has(q.status)&&STATUSES.has(q.statusV3)&&typeof q.multi==='boolean','Nieprawidłowe pytanie '+q.id);
      assert(str(q.domain,10)&&(isDomain(q.domain)||q.domain==='OUT'||q.domain==='NONE'),'Nieprawidłowy temat '+q.id);
      assert(str(q.objective,40)&&str(q.objectiveV3,40)&&q.objective.split('.')[0]===q.domain,'Nieprawidłowy cel '+q.id);
      assert(Array.isArray(q.options)&&q.options.length<=10&&(q.status==='BRAK'?q.options.length===0:q.options.length>=2),'Nieprawidłowe warianty '+q.id);
      const optIds=q.options.map(o=>{assert(isObj(o)&&str(o.id,1)&&/^[A-Z]$/.test(o.id)&&str(o.text)&&o.text.trim(),'Nieprawidłowy wariant '+q.id);return o.id;});
      assert(unique(optIds)&&Array.isArray(q.answerIds)&&unique(q.answerIds)&&q.answerIds.every(x=>optIds.includes(x)),'Nieprawidłowy klucz '+q.id);
      assert(q.answerIds.length<=1||q.multi,'Nieprawidłowy typ odpowiedzi '+q.id);
      assert(q.status!=='SPRAWDZONE'||q.answerIds.length>0,'Brak klucza '+q.id);
      assert(q.status!=='BRAK'||q.answerIds.length===0,'Brak treści z kluczem '+q.id);
      for(const field of ['why','warning','auditNote','historicalAnswer','origin']) assert(str(q[field],30000),'Nieprawidłowe pole '+field+' ('+q.id+')');
      assert(Array.isArray(q.sources)&&q.sources.length<=100&&q.sources.every(u=>str(u,3000)),'Nieprawidłowe źródła '+q.id);
      assert(str(q.representative,6)&&int(q.sourceCount,1,10000),'Nieprawidłowa mapa '+q.id);
    }
    assert(Array.isArray(db.reducedIds)&&db.reducedIds.length>0&&unique(db.reducedIds)&&db.reducedIds.every(id=>ids.has(id)),'Nieprawidłowa lista skrócona.');
    const reps=new Set(db.reducedIds);
    for (const q of db.questions) assert(reps.has(q.representative)&&reps.has(q.id)===(q.id===q.representative),'Niespójna mapa deduplikacji '+q.id);
    return db;
  }
  function getBank(db,bank='reduced') {
    const subset=bank==='reduced'?new Set(db.reducedIds):null;
    return db.questions.filter(q=>!subset||subset.has(q.id));
  }
  function newProfile(db) {
    return {schemaVersion:VERSION,datasetId:db.id,bank:'reduced',domain:'all',shuffleQuestions:false,shuffleOptions:false,stats:{},history:[],session:null};
  }
  function shuffle(arr,rng=Math.random) {
    const result=arr.slice();
    for(let i=result.length-1;i>0;i--) {const j=Math.floor(rng()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function equalSet(a,b) {return a.length===b.length&&unique(a)&&a.every(x=>b.includes(x));}
  function grade(q,selected) {return isScorable(q)?(equalSet(selected,q.answerIds)?'correct':'wrong'):'unscored';}
  // Only reliable or explicitly conditional complete keys support comparison.
  // Other audit statuses can have candidates, not an authoritative key.
  function feedbackKind(q) {
    if(!q.answerIds.length||q.options.length<2) return 'unknown';
    if(q.status==='SPRAWDZONE') return 'verified';
    if(q.status==='WARUNKOWE') return 'conditional';
    return 'unknown';
  }
  function compareKey(q,selected) {
    if(!selected.length||feedbackKind(q)==='unknown') return null;
    return equalSet(selected,q.answerIds)?'match':'mismatch';
  }
  function needsReview(q,t) {
    return !!t&&(isScorable(q)?t.last==='wrong':feedbackKind(q)!=='unknown'&&t.practice?.last==='mismatch');
  }
  function sessionMistake(q,r) {
    return !!r?.graded&&(r.result==='wrong'||compareKey(q,r.selected)==='mismatch');
  }
  function practiceSummary(db,s) {
    const qmap=new Map(db.questions.map(q=>[q.id,q]));
    const summary={answered:0,matches:0,mismatches:0,unknown:0};
    for(const id of s.queue) {
      const r=s.responses[id];
      if(!r?.graded||!r.selected.length) continue;
      summary.answered++;
      const result=compareKey(qmap.get(id),r.selected);
      if(result==='match') summary.matches++;
      else if(result==='mismatch') summary.mismatches++;
      else summary.unknown++;
    }
    return summary;
  }
  function recordPractice(p,q,selected) {
    // Scorable attempts already have a separate, unchanged history.
    if(isScorable(q)) return;
    const verdict=compareKey(q,selected);
    if(!verdict) return;
    const t=statFor(p,q.id);
    if(!t.practice) t.practice={matches:0,mismatches:0,last:null};
    t.practice[verdict==='match'?'matches':'mismatches']++;
    t.practice.last=verdict;
  }
  function statFor(p,id) {
    if(!own(p.stats,id)) p.stats[id]={reviewed:false,attempts:0,correct:0,wrong:0,last:null,favorite:false,lastAt:0};
    return p.stats[id];
  }
  function markReviewed(p,id,now=Date.now()) {const t=statFor(p,id);t.reviewed=true;t.lastAt=now;}
  function toggleFavorite(p,id) {const t=statFor(p,id); t.favorite=!t.favorite;return t.favorite;}
  function record(p,q,result,now=Date.now(),reviewed=true) {
    if(reviewed) markReviewed(p,q.id,now);
    const t=statFor(p,q.id); t.lastAt=now;
    if(result==='correct'||result==='wrong') {t.attempts++;t[result]++;t.last=result;}
  }
  function pool(db,p,mode,domain=p.domain,bank=p.bank) {
    return getBank(db,bank).filter(q=> q.status!=='BRAK' && (domain==='all'||q.domain===domain) && (!modeInteractive(mode)||q.options.length>0) &&
      (mode!=='mistakes'||needsReview(q,p.stats[q.id])) &&
      (mode!=='favorites'||p.stats[q.id]?.favorite===true));
  }
  function weightedAllocation(domains,count,capacity=null) {
    const base=domains.map(d=>({id:d.id,name:d.name,weight:d.weight,ideal:count*d.weight/100,target:0,actual:0,capacity:capacity?capacity[d.id]||0:Infinity}));
    for (const d of base) d.target=Math.floor(d.ideal);
    let left=count-base.reduce((s,d)=>s+d.target,0);
    const order=base.slice().sort((a,b)=>(b.ideal-Math.floor(b.ideal))-(a.ideal-Math.floor(a.ideal))||Number(a.id)-Number(b.id));
    for(let i=0;i<left;i++) order[i%order.length].target++;
    for(const d of base) d.actual=Math.min(d.target,d.capacity);
    left=count-base.reduce((s,d)=>s+d.actual,0);
    while(left>0) {
      const candidates=base.filter(d=>d.actual<d.capacity).sort((a,b)=>(b.ideal-b.actual)-(a.ideal-a.actual)||Number(a.id)-Number(b.id));
      if(!candidates.length) break;
      candidates[0].actual++;left--;
    }
    return base.map(({id,name,weight,target,actual,capacity})=>({id,name,weight,target,actual,capacity:Number.isFinite(capacity)?capacity:null}));
  }
  function examPlan(db,bank='reduced',count=EXAM_COUNT,rng=Math.random) {
    const eligible=getBank(db,bank).filter(isScorable);
    const grouped=Object.fromEntries(db.domains.map(d=>[d.id,eligible.filter(q=>q.domain===d.id)]));
    const allocation=weightedAllocation(db.domains,count,Object.fromEntries(Object.entries(grouped).map(([k,v])=>[k,v.length])));
    const queue=shuffle(allocation.flatMap(d=>shuffle(grouped[d.id],rng).slice(0,d.actual).map(q=>q.id)),rng);
    return {queue,allocation,eligible:eligible.length};
  }
  function startSession(db,p,mode,opts={}) {
    assert(MODES.has(mode),'Nieznany tryb.');
    const now=opts.now??Date.now(),rng=opts.rng??Math.random,bank=opts.bank??p.bank,domain=mode==='exam'?'all':(opts.domain??p.domain);
    assert(['full','reduced'].includes(bank)&&(domain==='all'||isDomain(domain)||domain==='OUT'||domain==='NONE'),'Nieprawidłowy zakres sesji.');
    const qmap=new Map(db.questions.map(q=>[q.id,q]));
    const plan=mode==='exam'?examPlan(db,bank,EXAM_COUNT,rng):null;
    let queue=plan?plan.queue:pool(db,p,mode,domain,bank).map(q=>q.id);
    if(opts.ids!==undefined) {
      assert(mode==='mistakes'&&Array.isArray(opts.ids)&&unique(opts.ids),'Nieprawidłowa kolejka powtórki.');
      const allowed=new Set(getBank(db,bank).filter(q=>q.status!=='BRAK'&&feedbackKind(q)!=='unknown'&&(domain==='all'||q.domain===domain)).map(q=>q.id));
      assert(opts.ids.every(id=>allowed.has(id)),'Pytanie spoza zakresu powtórki.');
      queue=opts.ids.slice();
    }
    if(mode==='random'||(mode!=='exam'&&p.shuffleQuestions)) queue=shuffle(queue,rng);
    assert(queue.length>0,'Brak pozycji w wybranym zakresie.');
    assert(mode!=='exam'||queue.length===EXAM_COUNT,'Za mało punktowanych pytań na pełny egzamin próbny.');
    const order={};
    for(const id of queue) {const ids=qmap.get(id).options.map(o=>o.id);order[id]=(mode==='exam'||mode==='random'||(modeInteractive(mode)&&p.shuffleOptions))?shuffle(ids,rng):ids;}
    return {id:String(now)+'-'+Math.floor(rng()*1e9),mode,bank,domain,queue,order,index:0,responses:{},startedAt:now,deadline:mode==='exam'?now+EXAM_MINUTES*60000:null,finished:false,endedAt:null,summary:null,allocation:plan?plan.allocation:null};
  }
  function responseFor(s,id) {
    if(!own(s.responses,id)) s.responses[id]={selected:[],revealed:false,seen:false,graded:false,result:null};
    return s.responses[id];
  }
  function select(q,r,optId) {
    assert(q.options.some(o=>o.id===optId),'Nieznany wariant.');
    if(r.graded) return;
    if(q.multi) r.selected=r.selected.includes(optId)?r.selected.filter(x=>x!==optId):[...r.selected,optId];
    else r.selected=r.selected.includes(optId)?[]:[optId];
  }
  function reveal(p,s,q) {assert(s.mode==='classic'||s.mode==='quick','Rozwiązanie jest ukryte.');const r=responseFor(s,q.id);r.revealed=!r.revealed; if(r.revealed) {r.seen=true;markReviewed(p,q.id);}}
  function check(p,s,q,now=Date.now()) {
    assert(modeInteractive(s.mode)&&s.mode!=='exam'&&!s.finished,'Sprawdzanie niedostępne.');
    const r=responseFor(s,q.id);
    if(r.graded) return r.result;
    assert(r.selected.length>0,'Zaznacz odpowiedź.');
    r.result=grade(q,r.selected); r.graded=true; r.revealed=true; r.seen=true; record(p,q,r.result,now);recordPractice(p,q,r.selected);
    return r.result;
  }
  function finish(db,p,s,now=Date.now()) {
    if(s.finished) return s.summary;
    const qmap=new Map(db.questions.map(q=>[q.id,q]));
    const summary={mode:s.mode,bank:s.bank,domain:s.domain,total:s.queue.length,correct:0,wrong:0,unscored:0,unanswered:0,reviewed:0,scored:0,durationMs:Math.max(0,Math.min(now,s.deadline??now)-s.startedAt),endedAt:now};
    for(const id of s.queue) {
      const q=qmap.get(id),r=responseFor(s,id);
      if(s.mode==='exam'&&!r.graded) {if(!r.selected.length) summary.unanswered++;r.result=grade(q,r.selected);r.graded=true; r.seen=!!r.selected.length; record(p,q,r.result,now,r.seen);}
      if(r.graded) {summary[r.result]++;summary.reviewed+=Number(r.seen);}
      else if(s.mode==='classic'||s.mode==='quick') {if(r.seen)summary.reviewed++;else summary.unanswered++;}
      else summary.unanswered++;
    }
    summary.scored=summary.correct+summary.wrong;
    if(modeInteractive(s.mode)&&s.mode!=='exam') summary.practice=practiceSummary(db,s);
    s.finished=true;s.endedAt=now;s.summary=summary;
    if(modeInteractive(s.mode)) p.history=[...p.history,summary].slice(-100);
    return summary;
  }
  function bankStats(db,p,bank=p.bank,domain='all') {
    const items=getBank(db,bank).filter(q=>(domain==='all'||q.domain===domain)&&q.status!=='BRAK');
    let reviewed=0,attempts=0,correct=0,wrong=0,favorites=0,mistakes=0,eligible=0,practiceMatches=0,practiceMismatches=0;
    for(const q of items) {const t=p.stats[q.id];if(isScorable(q))eligible++;if(t){reviewed+=Number(t.reviewed);attempts+=t.attempts;correct+=t.correct;wrong+=t.wrong;favorites+=Number(t.favorite);mistakes+=Number(needsReview(q,t));practiceMatches+=t.practice?.matches??0;practiceMismatches+=t.practice?.mismatches??0;}}
    return {total:items.length,reviewed,attempts,correct,wrong,favorites,mistakes,eligible,practiceMatches,practiceMismatches};
  }
  function validateProfile(p,db) {
    assert(isObj(p)&&p.schemaVersion===VERSION&&p.datasetId===db.id,'Kopia pochodzi z innej bazy lub wersji.');
    assert(['full','reduced'].includes(p.bank)&&(p.domain==='all'||isDomain(p.domain)||p.domain==='OUT'||p.domain==='NONE')&&typeof p.shuffleQuestions==='boolean'&&typeof p.shuffleOptions==='boolean','Nieprawidłowe ustawienia.');
    const qmap=new Map(db.questions.map(q=>[q.id,q]));
    assert(isObj(p.stats)&&Object.keys(p.stats).length<=qmap.size,'Nieprawidłowe statystyki.');
    for(const [id,t] of Object.entries(p.stats)) {assert(qmap.has(id)&&isObj(t)&&typeof t.reviewed==='boolean'&&typeof t.favorite==='boolean'&&int(t.attempts)&&int(t.correct)&&int(t.wrong)&&t.attempts===t.correct+t.wrong&&[null,'correct','wrong'].includes(t.last)&&int(t.lastAt,0,Number.MAX_SAFE_INTEGER),'Nieprawidłowa statystyka '+id);}
    // New fields are optional: legacy backups and in-progress sessions load unchanged.
    for(const [id,t] of Object.entries(p.stats)) if(own(t,'practice')) {
      const x=t.practice,q=qmap.get(id);
      assert(!isScorable(q)&&feedbackKind(q)!=='unknown'&&isObj(x)&&int(x.matches)&&int(x.mismatches)&&['match','mismatch'].includes(x.last)&&((x.last==='match'&&x.matches>0)||(x.last==='mismatch'&&x.mismatches>0)),'Nieprawidłowa statystyka nauki '+id);
    }
    const practiceOk=(x,total)=>isObj(x)&&['answered','matches','mismatches','unknown'].every(k=>int(x[k],0,total))&&x.answered===x.matches+x.mismatches+x.unknown;
    const sumOk=x=>isObj(x)&&MODES.has(x.mode)&&['full','reduced'].includes(x.bank)&&str(x.domain,10)&&['total','correct','wrong','unscored','unanswered','reviewed','scored','durationMs','endedAt'].every(k=>int(x[k],0,Number.MAX_SAFE_INTEGER))&&x.scored===x.correct+x.wrong&&x.reviewed<=x.total&&x.scored+x.unscored<=x.total&&x.unanswered<=x.total&&(!own(x,'practice')||(modeInteractive(x.mode)&&x.mode!=='exam'&&practiceOk(x.practice,x.total)&&x.practice.answered===x.scored+x.unscored));
    assert(Array.isArray(p.history)&&p.history.length<=100&&p.history.every(sumOk),'Nieprawidłowa historia.');
    const s=p.session;
    if(s!==null) {
      assert(isObj(s)&&str(s.id,100)&&MODES.has(s.mode)&&['full','reduced'].includes(s.bank)&&str(s.domain,10)&&Array.isArray(s.queue)&&s.queue.length>0&&s.queue.length<=qmap.size&&unique(s.queue)&&s.queue.every(id=>qmap.has(id))&&int(s.index,0,s.queue.length-1),'Nieprawidłowa sesja.');
      const allowed=new Set(getBank(db,s.bank).map(q=>q.id));
      assert(s.queue.every(id=>allowed.has(id))&&isObj(s.order)&&isObj(s.responses)&&int(s.startedAt,0,Number.MAX_SAFE_INTEGER)&&typeof s.finished==='boolean','Nieprawidłowa kolejka sesji.');
      assert(s.mode==='exam'?(s.queue.length===EXAM_COUNT&&s.queue.every(id=>isScorable(qmap.get(id)))&&s.deadline===s.startedAt+EXAM_MINUTES*60000):s.deadline===null,'Nieprawidłowy czas lub klucz egzaminu.');
      assert(Object.keys(s.order).length===s.queue.length&&s.queue.every(id=>Array.isArray(s.order[id])&&equalSet(s.order[id],qmap.get(id).options.map(o=>o.id))),'Nieprawidłowa kolejność wariantów.');
      for(const [id,r] of Object.entries(s.responses)) {const q=qmap.get(id);assert(s.queue.includes(id)&&q&&isObj(r)&&Array.isArray(r.selected)&&unique(r.selected)&&r.selected.every(o=>q.options.some(opt=>opt.id===o))&&(q.multi||r.selected.length<=1)&&typeof r.revealed==='boolean'&&typeof r.seen==='boolean'&&typeof r.graded==='boolean'&&[null,'correct','wrong','unscored'].includes(r.result),'Nieprawidłowa odpowiedź sesji.');assert(r.graded?r.result===grade(q,r.selected):r.result===null,'Niespójny wynik odpowiedzi.');}
      assert(s.finished?(sumOk(s.summary)&&int(s.endedAt,0,Number.MAX_SAFE_INTEGER)):s.summary===null&&s.endedAt===null,'Nieprawidłowe zakończenie sesji.');
      if(s.mode==='exam') assert(Array.isArray(s.allocation)&&s.allocation.length===17&&s.allocation.every(d=>isObj(d)&&isDomain(d.id)&&str(d.name,200)&&int(d.target,0,56)&&int(d.actual,0,56)&&int(d.capacity,0,2000))&&s.allocation.reduce((n,d)=>n+d.actual,0)===56,'Nieprawidłowy rozkład egzaminu.');
    }
    return p;
  }
  function parseImport(raw,existingDb) {
    assert(isObj(raw),'Nieprawidłowy plik JSON.');
    if(raw.schemaVersion===VERSION&&Array.isArray(raw.questions)) return {kind:'database',db:validateDb(raw)};
    if(raw.kind==='splunk-trainer-backup'&&raw.schemaVersion===VERSION) {const db=validateDb(raw.database);return {kind:'backup',db,profile:validateProfile(raw.profile,db)};}
    if(raw.kind==='splunk-trainer-progress'&&raw.schemaVersion===VERSION) {assert(existingDb,'Najpierw zaimportuj odpowiadającą bazę pytań.');return {kind:'progress',db:existingDb,profile:validateProfile(raw.profile,existingDb)};}
    throw new Error('Nie rozpoznano pliku. Wybierz prywatną bazę JSON lub kopię z aplikacji.');
  }
  return {VERSION,APP_VERSION,EXAM_COUNT,EXAM_MINUTES,feedbackKind,compareKey,needsReview,sessionMistake,practiceSummary,validateDb,validateProfile,parseImport,newProfile,getBank,isScorable,modeInteractive,shuffle,equalSet,grade,statFor,markReviewed,toggleFavorite,record,pool,weightedAllocation,examPlan,startSession,responseFor,select,reveal,check,finish,bankStats,clone};
});
