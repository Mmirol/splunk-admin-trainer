/* Splunk Admin Trainer 1.1.0 — local-first UI. No external dependencies. */
(() => {
  'use strict';
  const C = window.TrainerCore, app = document.getElementById('app'), nav = document.getElementById('bottom-nav');
  const fileInput = document.getElementById('import-file'), connection = document.getElementById('connectivity'), toastEl = document.getElementById('toast');
  const scope = new URL('./', location.href).pathname;
  const MODES = {classic:'Classic Study',quick:'Quick Study',quiz:'Quiz interaktywny',random:'Losowy quiz',exam:'Egzamin próbny',mistakes:'Powtórka błędów',favorites:'Ulubione'};
  const STATUSES = {SPRAWDZONE:'Sprawdzone w audycie',WARUNKOWE:'Odpowiedź warunkowa',WADLIWE:'Pytanie wadliwe',NIEJEDNOZNACZNE:'Pytanie niejednoznaczne',WIELE_POPRAWNYCH:'Wiele poprawnych / problematyczne',DO_WERYFIKACJI:'Do weryfikacji',BRAK:'Brak treści'};
  const icons = {
    home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z', book:'M4 19V5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
    chart:'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8V5', data:'M4 7c0-2 4-4 8-4s8 2 8 4-4 4-8 4-8-2-8-4zM4 7v5c0 2 4 4 8 4s8-2 8-4V7M4 12v5c0 2 4 4 8 4s8-2 8-4v-5',
    eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', bolt:'M13 2 4 14h7l-1 8 10-12h-8z',
    check:'m5 12 4 4L19 6', cross:'m6 6 12 12M18 6 6 18', shuffle:'M3 6h3c4 0 7 12 11 12h4m-4-4 4 4-4 4M3 18h3c4 0 7-12 11-12h4m-4-4 4 4-4 4',
    clock:'M12 8v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', repeat:'M20 11a8 8 0 1 0-2.3 6M20 4v7h-7', star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z',
    left:'m15 6-6 6 6 6', right:'m9 6 6 6-6 6', upload:'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5', download:'M12 4v12m-5-5 5 5 5-5M4 18v2h16v-2',
    shield:'m12 3 8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6zM8 12l3 3 5-6', list:'M8 5h12M8 12h12M8 19h12M3 5h1M3 12h1M3 19h1', info:'M12 11v6m0-10h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'
  };
  let db=null,p=null,qmap=new Map(),screen='home',idb=null,storageError='',swReady=false,swError='',pending=Promise.resolve(),toastTimer=null,loading=true,reviewIndex=0,reviewOnlyWrong=false;
  const $ = (tag, cls, ...children) => {const e=document.createElement(tag);if(cls)e.className=cls;append(e,...children);return e;};
  function append(e,...children){for(const c of children.flat(Infinity)){if(c===null||c===undefined||c===false)continue;e.append(c instanceof Node?c:document.createTextNode(String(c)));}return e;}
  function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.75');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');const path=document.createElementNS(s.namespaceURI,'path');path.setAttribute('d',icons[name]||icons.info);s.append(path);return s;}
  function btn(label,fn,cls='',glyph=null){const b=$('button','btn '+cls,glyph?icon(glyph):null,label);b.type='button';b.addEventListener('click',fn);return b;}
  function action(el,name){el.dataset.action=name;return el;}
  function heading(title,sub,eyebrow){return $('div','',eyebrow?$('div','eyebrow',eyebrow):null,$('h1','',title),sub?$('p','sub',sub):null);}
  function section(title,...children){return $('section','section',$('div','section-title',$('h2','',title)),...children);}
  function notice(text,cls=''){return $('div','notice '+cls,text);}
  function metric(value,label){return $('div','metric',$('strong','',value),$('span','',label));}
  function progress(value,max,label){const el=$('progress','progress');el.max=Math.max(1,max);el.value=Math.min(value,el.max);el.setAttribute('aria-label',label);return el;}
  function details(title,...content){return $('details','details',$('summary','',title),...content);}
  function showToast(message,error=false){clearTimeout(toastTimer);toastEl.textContent=message;toastEl.className='toast'+(error?' error':'');toastEl.hidden=false;toastTimer=setTimeout(()=>{toastEl.hidden=true;},4500);}
  function pct(n,d){return d?Math.round(n/d*100)+'%':'—';}
  function bankLabel(bank){return bank==='reduced'?'Skrócona (A)':'Pełna baza';}
  function domainLabel(d){if(d==='all')return 'Wszystkie tematy';if(d==='OUT')return 'Poza blueprintem';if(d==='NONE')return 'Bez przypisania';return db?.domains.find(x=>x.id===d)?.name||d;}
  function timeText(ms){const sec=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
  function dateText(ms){try{return new Date(ms).toLocaleString('pl-PL',{dateStyle:'short',timeStyle:'short'});}catch{return new Date(ms).toLocaleString('pl-PL');}}
  function active(){return !!p?.session&&!p.session.finished;}
  function current(){return p?.session?qmap.get(p.session.queue[p.session.index]):null;}
  function safeLink(raw){try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
  // Render only known Markdown presentation tokens. Never interpret HTML or imported URLs as markup.
  function inline(parent,raw){const text=String(raw);const re=/(`+)([^\n]*?)\1|\*\*([^*\n]+)\*\*|\\([\[\]_*`])/g;let cursor=0,m;while((m=re.exec(text))!==null){append(parent,text.slice(cursor,m.index));if(m[1])append(parent,$('code','inline-code',m[2]));else if(m[3])append(parent,$('strong','',m[3]));else append(parent,m[4]);cursor=re.lastIndex;}append(parent,text.slice(cursor));}
  function rich(raw,cls=''){const e=$('div','rich '+cls);const text=String(raw??'').replace(/\r\n/g,'\n');let plain=[],code=null;const flush=()=>{if(plain.length){inline(e,plain.join('\n'));plain=[];}};for(const line of text.split('\n')){if(/^\s*```[\w+-]*\s*$/.test(line)){if(code===null){flush();code=[];}else{append(e,$('pre','',$('code','',code.join('\n'))));code=null;}continue;}if(code!==null)code.push(line);else plain.push(line);}if(code!==null){append(e,$('pre','',$('code','',code.join('\n'))));}flush();return e;}
  function checkline(label,value,change){const input=$('input','');input.type='checkbox';input.checked=value;input.addEventListener('change',()=>change(input.checked));return $('label','checkline',input,label);}
  function updateConnection(){connection.className='connection';if(!navigator.onLine){connection.classList.add('offline');connection.textContent='Offline';}else if(swReady){connection.classList.add('ready');connection.textContent='Offline gotowy';}else connection.textContent=swError?'Online':'Online';}
  async function initWorker(){if(!('serviceWorker'in navigator)){swError='Ta przeglądarka nie obsługuje service workera.';updateConnection();return;}try{const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready; if(navigator.onLine)reg.update().catch(()=>{});swReady=true;updateConnection();if(screen==='data')render(false);}catch(e){swError='Nie udało się przygotować trybu offline. Otwórz aplikację przez HTTPS (lub localhost).';updateConnection();if(screen==='data')render(false);}}
  if('serviceWorker'in navigator){let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)showToast('Zasoby aplikacji odświeżone. Po zapisaniu sesji możesz odświeżyć stronę.');hadController=true;});}
  window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
  async function openStore(){return new Promise((resolve,reject)=>{let r;try{r=indexedDB.open('splunk-admin-trainer:'+scope,1);}catch(e){reject(e);return;}r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv');};r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>d.close();resolve(d);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Baza lokalna jest zablokowana przez inną kartę.'));});}
  function readStore(){return new Promise((resolve,reject)=>{const tx=idb.transaction('kv','readonly'),s=tx.objectStore('kv'),a=s.get('database'),b=s.get('profile');tx.oncomplete=()=>resolve([a.result,b.result]);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Odczyt przerwany.'));});}
  function writeStore(database,profile,replace){return new Promise((resolve,reject)=>{if(!idb){reject(new Error('Brak dostępu do pamięci lokalnej.'));return;}const tx=idb.transaction('kv','readwrite'),s=tx.objectStore('kv');if(replace){if(database)s.put(database,'database');else s.delete('database');}if(profile)s.put(profile,'profile');else s.delete('profile');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Zapis przerwany.'));});}
  function persist(replace=false){const snapshot=p?C.clone(p):null,bank=replace&&db?C.clone(db):null;pending=pending.catch(()=>{}).then(()=>writeStore(bank,snapshot,replace)).then(()=>{storageError='';}).catch(()=>{storageError='Nie udało się zapisać danych lokalnie. Eksportuj kopię przed zamknięciem aplikacji.';showToast(storageError,true);});return pending;}
  function setDb(next,profile){db=next;p=profile;qmap=new Map(db?db.questions.map(q=>[q.id,q]):[]);}
  function chooseFile(){fileInput.value='';fileInput.click();}
  fileInput.addEventListener('change',async()=>{const f=fileInput.files?.[0];if(!f)return;try{if(f.size>10000000)throw new Error('Plik przekracza 10 MB.');const imported=C.parseImport(JSON.parse(await f.text()),db);let nextProfile;
    if(imported.kind==='database'){if(db&&db.id===imported.db.id)nextProfile=p;else{if(db&&!confirm('Nowa baza zastąpi obecną i zresetuje postępy. Czy chcesz kontynuować?'))return;nextProfile=C.newProfile(imported.db);}}
    else{if(p&&!confirm('Kopia zastąpi aktualny profil i zapisaną sesję. Kontynuować?'))return;nextProfile=imported.profile;}
    setDb(imported.db,nextProfile);await persist(imported.kind!=='progress');screen='home';if(expire())return;show('home',true);showToast(storageError?'Dane wczytane w pamięci, ale zapis nieudany.':'Dane zaimportowane. Gotowe do nauki.',!!storageError);
  }catch(e){showToast('Import nieudany: '+(e instanceof SyntaxError?'nieprawidłowy JSON.':e.message),true);}});
  function exportFile(full){if(!p||!db)return;const data=full?{kind:'splunk-trainer-backup',schemaVersion:1,database:db,profile:p}:{kind:'splunk-trainer-progress',schemaVersion:1,profile:p};const name='SPLUNK-TRAINER-'+(full?'BACKUP':'PROGRESS')+'-'+new Date().toISOString().slice(0,10)+'.json';const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=$('a','');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);showToast('Kopia przygotowana do pobrania.');}
  function setPref(key,value){if(!p)return;p[key]=value;persist();render(false);}
  function show(view,scroll=true){screen=view;render(scroll);}
  function render(scroll=true){if(loading)return;const sessionScreen=screen==='session'||screen==='review';document.body.classList.toggle('session-active',sessionScreen);nav.hidden=sessionScreen;nav.replaceChildren();if(!sessionScreen){for(const [id,title,glyph] of [['home','Start','home'],['topics','Tematy','book'],['stats','Postępy','chart'],['data','Dane','data']]){const b=$('button','nav-button'+(screen===id?' active':''),icon(glyph),title);b.type='button';if(screen===id)b.setAttribute('aria-current','page');b.addEventListener('click',()=>show(id));nav.append(b);}}
    let content;if(!db||!p)content=screen==='data'?renderData():renderWelcome();else if(screen==='session')content=active()?renderQuestion(false):renderSummary();else if(screen==='review')content=p.session?.finished?renderQuestion(true):renderHome();else if(screen==='topics')content=renderTopics();else if(screen==='stats')content=renderStats();else if(screen==='data')content=renderData();else if(screen==='summary')content=renderSummary();else content=renderHome();app.replaceChildren(content);if(scroll)window.scrollTo(0,0);updateTimer();}
  function renderWelcome(){return $('div','stack',heading('Twój prywatny trener Splunk.','Wczytaj bazę pytań z pliku JSON, aby rozpocząć naukę.','SPLK-1003'),$('section','panel hero stack',$('h2','', 'Zacznij od importu'),$('p','sub','Baza nie jest dołączona do publicznej aplikacji. Pytania, odpowiedzi i postępy pozostają na Twoim urządzeniu.'),btn('Importuj bazę JSON',chooseFile,'primary full','upload'),notice('Wybierz plik SPLUNK-ADMIN-TRAINER-PRIVATE-BANK.json w aplikacji Pliki. Nie przesyłaj go do publicznego repozytorium.')),storageError?notice(storageError,'error'):null,$('section','panel stack',$('h2','','Co dostajesz'),$('p','sub','Nauka bez powtórek lub pełna baza, tryby z ukrytymi odpowiedziami, quiz, egzamin na czas i powtórki błędów.'),$('p','sub','Po pierwszym uruchomieniu przez HTTPS aplikacja może działać bez internetu.')));}
  function modeCard(mode,desc,glyph,count){const b=$('button','mode-card',icon(glyph),$('strong','',MODES[mode]),$('small','',desc),$('span','count',mode==='exam'?'56 pytań · 57 min':count+' · do nauki'));b.type='button';b.disabled=count===0;b.addEventListener('click',()=>start(mode));return b;}
  function renderHome(){const stats=C.bankStats(db,p),all=C.getBank(db,p.bank),actual=all.filter(q=>q.status!=='BRAK').length;const activeSession=active()?p.session:null;
    const hero=$('section','panel hero stack',$('div','eyebrow','Twój postęp'),$('div','hero-row',$('div','',$('div','big',stats.reviewed+' / '+actual),$('p','sub','pozycji przerobionych')), $('div','',$('div','big',pct(stats.reviewed,actual)), $('p','small',bankLabel(p.bank)))),progress(stats.reviewed,actual,'Postęp nauki'),$('div','grid2',metric(pct(stats.correct,stats.attempts),'Skuteczność punktowana'),metric(stats.mistakes,'Do powtórki')));
    if(activeSession)append(hero,btn('Wznów: '+MODES[activeSession.mode]+' · '+(activeSession.index+1)+'/'+activeSession.queue.length,()=>{if(!expire())show('session');},'primary full','right'),activeSession.mode==='exam'?notice('Czas egzaminu biegnie również poza ekranem pytań.','warn'):null);
    else if(p.session?.finished)append(hero,btn('Wynik ostatniej sesji',()=>show('summary'),'full','chart'));
    const segment=$('div','segment');for(const bank of ['reduced','full']){const n=C.getBank(db,bank).length,b=$('button',p.bank===bank?'active':'',$('strong','',bank==='reduced'?'Skrócona (A)':'Pełna baza'),$('small','',n+' pozycji źródłowych'));b.type='button';b.setAttribute('aria-pressed',String(p.bank===bank));b.addEventListener('click',()=>setPref('bank',bank));segment.append(b);}
    const select=$('select','');select.setAttribute('aria-label','Zakres nauki');for(const id of ['all',...db.domains.map(d=>d.id),'OUT','NONE']){const count=C.bankStats(db,p,p.bank,id).total;if(id==='NONE'&&count===0)continue;const o=$('option','',domainLabel(id)+' · '+count);o.value=id;select.append(o);}if(![...select.options].some(o=>o.value===p.domain)){const o=$('option','',domainLabel(p.domain)+' · 0');o.value=p.domain;select.append(o);}select.value=p.domain;select.addEventListener('change',()=>setPref('domain',select.value));
    const settings=$('section','panel stack',$('h2','','Zakres nauki'),segment,$('div','',$('label','field-label','Temat'),select),$('div','',checkline('Losuj kolejność pytań',p.shuffleQuestions,x=>setPref('shuffleQuestions',x)),checkline('Losuj odpowiedzi w quizie',p.shuffleOptions,x=>setPref('shuffleOptions',x))),$('p','small','Pozycja M344 nie zawiera pytania, dlatego nie trafia do sesji. Zmiana zakresu dotyczy następnej sesji.'));
    const modeCount=m=>m==='exam'?(C.examPlan(db,p.bank).queue.length===C.EXAM_COUNT?C.EXAM_COUNT:0):C.pool(db,p,m).length;
    const modes=$('div','mode-grid',modeCard('classic','Pytanie, opcje i ukryte rozwiązanie.','book',modeCount('classic')),modeCard('quick','Pytanie i od razu odpowiedź.','bolt',modeCount('quick')),modeCard('quiz','Zaznacz i sprawdź odpowiedzi.','check',modeCount('quiz')),modeCard('random','Losowy porządek pytań i opcji.','shuffle',modeCount('random')),modeCard('exam','Na czas, bez podglądu klucza.','clock',modeCount('exam')),modeCard('mistakes','Ostatnie błędy i rozbieżności z kluczem.','repeat',modeCount('mistakes')),modeCard('favorites','Tylko oznaczone gwiazdką.','star',modeCount('favorites')));
    return $('div','',heading('Czas na naukę.','Wybierz tryb i zakres. Postępy są wspólne dla obu baz.','Splunk Enterprise Certified Admin'),$('div','home-layout gap-top',$('div','stack',hero,settings),section('Tryby nauki',modes)),section('Zasady punktacji',notice('Punktacja obejmuje wyłącznie pozycje SPRAWDZONE w zakresie blueprintu. Quiz dodatkowo porównuje odpowiedzi z kluczami warunkowymi, bez przyznawania punktów. Przy braku wiarygodnego klucza nie wydaje oceny. Symulacja nie jest oficjalnym egzaminem.')),storageError?notice(storageError,'error'):null);
  }
  function renderTopics(){const list=$('div','stack');for(const d of [{id:'all',name:'Wszystkie tematy',weight:null},...db.domains,{id:'OUT',name:'Poza blueprintem',weight:null}]){const st=C.bankStats(db,p,p.bank,d.id);if(d.id==='OUT'&&!st.total)continue;const b=$('button','topic-btn'+(p.domain===d.id?' active':''),$('div','row',$('div','topic-name',d.name),d.weight!==null?$('span','small',d.weight+'% blueprintu'):null),$('div','topic-meta',st.reviewed+'/'+st.total+' przerobionych · '+st.eligible+' punktowanych'),progress(st.reviewed,st.total,'Postęp: '+d.name));b.type='button';b.addEventListener('click',()=>{p.domain=d.id;persist();show('home');});list.append(b);}return $('div','stack',heading('Tematy','Wybierz obszar do następnej sesji.','17 domen blueprintu'),notice(bankLabel(p.bank)+' · zakres pełnego egzaminu jest niezależny od tego wyboru.'),list);}
  function renderStats(){
    const s=C.bankStats(db,p),metrics=$('div','grid2',metric(s.reviewed+'/'+s.total,'Przerobione'),metric(pct(s.correct,s.attempts),'Skuteczność punktowana'),metric(s.correct,'Poprawne próby punktowane'),metric(s.wrong,'Błędne próby punktowane'),metric(s.mistakes,'Do powtórki'),metric(s.favorites,'Ulubione'));
    const practice=$('div','grid2',metric(s.practiceMatches,'Zgodne z kluczem, bez punktacji'),metric(s.practiceMismatches,'Rozbieżne z kluczem, bez punktacji'));
    const table=$('table','',$('thead','',$('tr','',$('th','','Temat'),$('th','num','Postęp'),$('th','num','Wynik punktowany'))));const tbody=$('tbody','');for(const d of db.domains){const t=C.bankStats(db,p,p.bank,d.id);tbody.append($('tr','',$('td','',d.name),$('td','num',t.reviewed+'/'+t.total),$('td','num',pct(t.correct,t.attempts))));}table.append(tbody);
    const hist=$('div','');for(const h of p.history.slice(-12).reverse())hist.append($('div','history-row',$('div','row',$('strong','',MODES[h.mode]),$('strong','',h.scored?h.correct+'/'+h.scored+' · '+pct(h.correct,h.scored):'Bez punktów')),$('div','small',dateText(h.endedAt)+' · '+bankLabel(h.bank)+' · '+timeText(h.durationMs)),h.practice?$('div','small','Zgodność z kluczem: '+pct(h.practice.matches,h.practice.matches+h.practice.mismatches)+' · Bez rozstrzygnięcia: '+h.practice.unknown):null,$('div','small','Bez punktacji: '+h.unscored+' · Bez odpowiedzi: '+h.unanswered)));
    return $('div','',heading('Postępy','Statystyki wybranej bazy. Każda próba liczona oddzielnie.','Twoje wyniki'),$('div','gap-top',metrics),section('Nauka bez punktacji',practice,$('p','small gap-top','Porównania niepunktowane zapisane od wersji 1.1.0. Nie zmieniają wyniku punktowanego.')),section('Według tematów',$('div','panel table-scroll',table)),section('Ostatnie sesje',$('div','panel',hist.childElementCount?hist:$('p','sub','Brak zakończonych quizów.'))),section('Jak czytać wynik',notice('Niepunktowane pytania nie wpływają na wynik punktowany. Do powtórki trafiają również rozbieżności z kluczami warunkowymi zapisane od wersji 1.1.0. Pozycji brakujących nie wliczamy do postępu. Bez odpowiedzi na egzaminie = 0 punktów.')));
  }
  function renderData(){const contents=$('div','stack',heading('Dane i ustawienia','Prywatna baza i kopie zapasowe.','Lokalnie na urządzeniu'),$('section','panel stack',$('h2','','Baza pytań'),$('p','sub',db?db.name:'Nie zaimportowano bazy.'),db?$('div','grid2',metric(db.questions.length,'Pełna baza'),metric(db.reducedIds.length,'Skrócona (A)')):null,btn(db?'Importuj bazę lub kopię':'Importuj bazę JSON',chooseFile,'primary full','upload'),notice('Import jest lokalny. Nie ma połączenia z serwerem danych ani telemetrii.')));
    if(db&&p)append(contents,$('section','panel stack',$('h2','','Kopie zapasowe'),$('p','sub','Eksport postępów nie zawiera treści pytań. Pełna kopia zawiera też prywatną bazę.'),btn('Eksportuj postępy',()=>exportFile(false),'full','download'),btn('Eksportuj pełną kopię',()=>exportFile(true),'full','download'),btn('Przywróć kopię',chooseFile,'full','upload'),notice('Dane Safari mogą zostać usunięte przez system lub ręcznie. Regularnie eksportuj kopię.')),$('section','panel stack',$('h2','','Czyszczenie danych'),btn('Wyzeruj postępy',()=>{if(confirm('Usunąć wyniki, ulubione i sesję? Baza pytań pozostanie.')){p=C.newProfile(db);persist();show('data');showToast('Postępy wyzerowane.');}},'danger full'),btn('Usuń bazę i postępy',()=>{if(confirm('Usunąć całą lokalną bazę oraz postępy? Upewnij się, że masz kopię.')){setDb(null,null);persist(true);show('data');}},'danger full')));
    append(contents,$('section','panel stack',$('h2','','Tryb offline i instalacja'),notice(swReady?'Zasoby aplikacji zostały zapisane do pracy offline.':swError||'Trwa przygotowanie zasobów offline.',swReady?'':'warn'),$('ol','install-steps',$('li','','Otwórz aplikację przez HTTPS w Safari.'),$('li','','Wybierz Udostępnij → Dodaj do ekranu początkowego.'),$('li','','Uruchom aplikację z nowej ikony, zaimportuj prywatny JSON i poczekaj na informację o gotowości offline.'),$('li','','Wyłącz internet i sprawdź, czy aplikacja uruchamia się i widzi bazę.')),$('p','small','Na iOS dane Safari i aplikacji z ekranu początkowego mogą być odseparowane. Najbezpieczniej importować już w zainstalowanej aplikacji.')),storageError?notice(storageError,'error'):null,$('p','small','Splunk Admin Trainer 1.1.0 · prywatny projekt edukacyjny, bez powiązania z producentem egzaminu.'));return contents;}
  function start(mode){try{if(active()&&!confirm('Rozpoczęcie nowej sesji zastąpi bieżącą. Zapisane postępy pozostaną, niedokończony egzamin nie będzie oceniony. Kontynuować?'))return;if(mode==='exam'){const plan=C.examPlan(db,p.bank);const gaps=plan.allocation.filter(d=>d.actual<d.target).map(d=>d.name);if(!confirm('Egzamin próbny: 56 pytań, 57 minut, bez podglądu odpowiedzi. Czas biegnie w tle. Rozkład przybliżony; ograniczenia puli'+(gaps.length?': '+gaps.join(', '):'')+'. Rozpocząć?'))return;}p.session=C.startSession(db,p,mode);persist();show('session');}catch(e){showToast(e.message,true);}}
  function markQuick(s,q,r){if(!r.seen){r.seen=true;r.revealed=true;C.markReviewed(p,q.id);persist();}}
  function answerLabel(q){return C.isScorable(q)?'Poprawna odpowiedź':q.answerIds.length?'Odpowiedź z audytu':'Wskazanie źródłowe';}
  function answerContent(q){
    const body=$('div','answer-body');
    if(q.answerIds.length){for(const id of q.answerIds)append(body,rich(q.options.find(o=>o.id===id).text,'answer-value'));}
    else append(body,rich(q.historicalAnswer||'Brak ustalonego klucza.','answer-value'));
    if(!C.isScorable(q))append(body,$('p','small gap-top',q.status==='SPRAWDZONE'?'Poza blueprintem — bez punktacji.':STATUSES[q.status]+' · bez punktacji.'));
    return body;
  }
  function answerExtras(q){
    const explanation=$('div','',q.why?rich(q.why):null,q.warning?notice(q.warning,'warn'):null,q.auditNote?notice(q.auditNote,'warn'):null);
    const src=$('div','source-list',rich('Cel: '+q.objective+'\nŹródło: '+q.origin));for(const raw of q.sources){const href=safeLink(raw);if(href){const a=$('a','',raw);a.href=href;a.target='_blank';a.rel='noopener noreferrer';src.append(a);}else src.append(rich(raw));}
    return [details('Uzasadnienie i uwagi',explanation),details('Źródła i blueprint',src)];
  }
  function answerBlock(q){return [$('div','answer',$('div','answer-label',icon(C.isScorable(q)?'check':'info'),answerLabel(q)),answerContent(q)),...answerExtras(q)];}
  function classicAnswer(s,q,r){
    const d=$('details','answer classic-answer',action($('summary','answer-label',icon('eye'),'Odpowiedź'),'reveal'),answerContent(q));
    const extras=$('div','classic-extras',answerExtras(q));
    d.open=r.revealed;extras.hidden=!r.revealed;
    d.firstChild.addEventListener('click',event=>{event.preventDefault();if(!d.isConnected||p?.session!==s||s.finished)return;C.reveal(p,s,q);d.open=r.revealed;extras.hidden=!d.open;persist();});
    return [d,extras];
  }
  function feedback(q,r,review){
    const kind=C.feedbackKind(q),result=C.compareKey(q,r.selected),sc=C.isScorable(q);let title,cls,glyph,sub;
    if(kind==='unknown'){title='Bez rozstrzygnięcia';cls='neutral';glyph='info';sub='Brak wiarygodnego klucza do oceny. Sprawdź wskazanie i uwagi z audytu.';}
    else if(!r.graded){title='Podgląd klucza';cls='neutral';glyph='info';sub='Odpowiedź nie została sprawdzona w sesji.';}
    else if(!r.selected.length){title='Nie udzielono odpowiedzi';cls='neutral';glyph='info';sub='Wyróżniono rozwiązanie z klucza.';}
    else if(kind==='conditional'){title=result==='match'?'Zgodna z kluczem warunkowym':'Rozbieżna z kluczem warunkowym';cls=result==='match'?'good':'caution';glyph=result==='match'?'check':'info';sub='Odpowiedź warunkowa · bez punktacji. To porównanie z kluczem audytu, nie rozstrzygnięcie techniczne.';}
    else {title=result==='match'?'Odpowiedź poprawna':'Odpowiedź niepoprawna';cls=result==='match'?'good':'bad';glyph=result==='match'?'check':'cross';sub=sc?'': 'Poza blueprintem · bez punktacji.';}
    const e=$('div','quiz-feedback '+cls,$('div','feedback-title',icon(glyph),title),sub?$('p','small',sub):null);e.setAttribute('role','status');return e;
  }
  function optionView(s,q,r,id,{review,exam,interactive,classic,revealed}){
    const opt=q.options.find(o=>o.id===id),selected=r.selected.includes(id),kind=C.feedbackKind(q),canColor=interactive&&revealed&&!exam,known=kind!=='unknown';
    const correct=canColor&&known&&q.answerIds.includes(id),wrong=canColor&&known&&r.graded&&selected&&!correct,conditional=kind==='conditional';
    const staticOption=classic||review||!interactive;
    const marker=!interactive?$('span','static-marker','•'):$('span','choice'+(q.multi?' square':''),correct?icon('check'):wrong?icon(conditional?'info':'cross'):selected?'●':'');
    marker.setAttribute('aria-hidden','true');
    let label='';
    if(correct){if(conditional)label=selected?'Twój wybór · zgodny z kluczem warunkowym':r.graded?'Klucz warunkowy · pominięte wskazanie':'Klucz warunkowy';else label=selected?'Twój wybór · poprawna odpowiedź':r.graded?'Poprawna odpowiedź · pominięta':'Poprawna odpowiedź';}
    else if(wrong)label=conditional?'Twój wybór · rozbieżność z kluczem':'Twój błędny wybór';
    else if(canColor&&selected)label='Twój wybór';
    const el=$(!staticOption?'button':'div','option'+(staticOption?' static':'')+(selected?' selected':'')+(correct?' correct':'')+(wrong?(conditional?' conditional-mismatch':' incorrect'):''),marker,$('div','option-copy',rich(opt.text),label?$('div','option-feedback-label',label):null));
    if(el.tagName==='BUTTON'){el.type='button';el.disabled=r.graded;el.dataset.option=id;el.setAttribute('aria-pressed',String(selected));el.addEventListener('click',event=>{if(expire())return;const restore=event.detail===0&&document.activeElement===el;C.select(q,r,id);persist();render(false);if(restore)app.querySelector('[data-option="'+id+'"]')?.focus({preventScroll:true});});}return el;
  }
  function navigateIndex(i,review=false){if(!p?.session)return;if(review){reviewIndex=i;show('review');}else{if(expire())return;p.session.index=i;persist();show('session');}}
  function jumpGrid(s,ids,idx,review){const d=details('Przejdź do pytania');d.addEventListener('toggle',()=>{if(d.open&&d.childElementCount===1){const g=$('div','jump-grid');ids.forEach((id,i)=>{const r=s.responses[id],done=s.mode==='exam'?r?.selected.length:r?.seen||r?.graded,b=$('button',(done?'done ':'')+(i===idx?'current':''),qmap.get(id).number);b.type='button';b.setAttribute('aria-label','Pytanie '+qmap.get(id).number);b.addEventListener('click',()=>navigateIndex(i,review));g.append(b);});d.append(g);}});return d;}
  function mistakeIds(s){return s.queue.filter(id=>C.sessionMistake(qmap.get(id),s.responses[id]));}
  function reviewIds(s){return reviewOnlyWrong?mistakeIds(s):s.queue;}
  function renderQuestion(review){
    const s=p.session,ids=review?reviewIds(s):s.queue;if(!ids.length)return renderSummary();
    const idx=review?Math.min(reviewIndex,ids.length-1):s.index,q=qmap.get(ids[idx]),r=C.responseFor(s,q.id),exam=s.mode==='exam'&&!review,interactive=C.modeInteractive(s.mode),quick=s.mode==='quick'&&!review,classic=s.mode==='classic'&&!review;
    if(quick)markQuick(s,q,r);if(review&&!p.stats[q.id]?.reviewed){C.markReviewed(p,q.id);persist();}
    const revealed=review||quick||classic&&r.revealed||!exam&&r.graded,progressValue=exam?s.queue.filter(id=>s.responses[id]?.selected.length).length:idx+1;
    const top=$('div','session-top',btn(review?'Wynik':'Wróć',()=>show(review?'summary':'home'),'ghost slim','left'),$('span','session-counter',(review?'Przegląd':MODES[s.mode])+' · '+(idx+1)+'/'+ids.length),exam?$('span','timer','--:--'):null);
    if(exam)top.lastChild.id='exam-timer';const star=action($('button','star'+(p.stats[q.id]?.favorite?' on':''),icon('star')),'favorite');star.type='button';star.setAttribute('aria-label','Ulubione');star.setAttribute('aria-pressed',String(!!p.stats[q.id]?.favorite));star.addEventListener('click',()=>{C.toggleFavorite(p,q.id);persist();render(false);});
    const area=$('div','',top,progress(progressValue,ids.length,exam?'Udzielone odpowiedzi':'Pozycja w sesji'),$('div','session-heading',$('h1','','Pytanie '+q.number),star),$('p','small',domainLabel(q.domain)+' · '+q.id),rich(q.stem,'question'));
    if(!quick){const options=$('div','options');if(interactive&&!review&&!r.graded)append(area,$('p','small',q.multi?'Zaznacz wszystkie pasujące odpowiedzi.':'Wybierz jedną odpowiedź.'));
      for(const id of s.order[q.id])options.append(optionView(s,q,r,id,{review,exam,interactive,classic,revealed}));area.append(options);}
    if(classic)append(area,classicAnswer(s,q,r));
    else if(revealed){if(interactive){append(area,feedback(q,r,review));if(C.feedbackKind(q)==='unknown')append(area,answerBlock(q));else append(area,answerExtras(q));}else append(area,answerBlock(q));}
    if(exam)append(area,$('p','small gap-top','Klucz zostanie ujawniony po zakończeniu egzaminu.'));
    const actions=$('div','session-actions');
    if(!classic&&!exam&&!quick&&!review&&!r.graded){const check=action(btn('Sprawdź odpowiedź',()=>{if(expire())return;C.check(p,s,q);persist();render(false);app.querySelector('.quiz-feedback')?.scrollIntoView({block:'nearest'});},'primary full','check'),'check');check.disabled=!r.selected.length;append(actions,check);}
    const prev=action(btn('Wstecz',()=>navigateIndex(idx-1,review),'ghost','left'),'previous');prev.disabled=idx===0;
    const next=action(btn(idx===ids.length-1?(review?'Wynik':'Zakończ'):'Dalej',()=>idx===ids.length-1?(review?show('summary'):finishSession()):navigateIndex(idx+1,review),'primary','right'),'next');append(actions,$('div','button-row',prev,next));
    if(!review&&idx!==ids.length-1)append(actions,btn(exam?'Zakończ egzamin':'Zakończ sesję',()=>finishSession(),'ghost slim'));
    const keys=classic?'Spacja: odpowiedź · ←/→: pytania · F: ulubione':interactive&&!review?(exam?'1–9: wybór · ←/→: pytania · F: ulubione':'1–9: wybór · Enter: sprawdź · ←/→: pytania · F: ulubione'):'←/→: pytania · F: ulubione';
    append(area,jumpGrid(s,ids,idx,review),actions,$('p','small shortcut-hint',keys));return area;
  }
  function finishSession(force=false){if(!active())return;const s=p.session;if(!force){const left=s.queue.filter(id=>s.mode==='exam'?!s.responses[id]?.selected.length:!s.responses[id]?.seen&&!s.responses[id]?.graded).length;if(!confirm('Zakończyć '+(s.mode==='exam'?'egzamin':'sesję')+'?'+(left?' Pozostało bez odpowiedzi lub powtórki: '+left+'.':'')))return;}C.finish(db,p,s);persist();show('summary');}
  function expire(){if(active()&&p.session.mode==='exam'&&Date.now()>=p.session.deadline){finishSession(true);showToast('Czas egzaminu upłynął. Wynik został obliczony.');return true;}return false;}
  function updateTimer(){if(!active()||p.session.mode!=='exam')return;if(expire())return;const el=document.getElementById('exam-timer');if(el){const left=p.session.deadline-Date.now();el.textContent=timeText(left);el.classList.toggle('urgent',left<300000);}}
  function repeatSessionMistakes(s,ids){try{p.session=C.startSession(db,p,'mistakes',{ids,bank:s.bank,domain:s.domain});persist();show('session');}catch(e){showToast(e.message,true);}}
  function renderSummary(){
    const s=p.session;if(!s?.finished)return renderHome();const h=s.summary,interactive=C.modeInteractive(s.mode),practice=interactive&&s.mode!=='exam'?C.practiceSummary(db,s):null,misses=mistakeIds(s);
    let result;
    if(practice){
      const comparable=practice.matches+practice.mismatches;
      result=$('section','panel hero stack',$('div','eyebrow','Zakończono · '+MODES[s.mode]),$('p','sub','Zgodność odpowiedzi z kluczem'),$('div','big',comparable?pct(practice.matches,comparable):practice.answered?'Brak rozstrzygnięcia':'Brak sprawdzonych odpowiedzi'),$('div','grid2',metric(practice.matches,'Zgodne z kluczem'),metric(practice.mismatches,'Rozbieżne z kluczem'),metric(practice.answered+'/'+h.total,'Sprawdzone odpowiedzi'),metric(practice.unknown,'Bez rozstrzygnięcia'),metric(h.unanswered,'Bez sprawdzonej odpowiedzi'),metric(timeText(h.durationMs),'Czas sesji')),$('div','score-separate',$('strong','','Wynik punktowany: '+(h.scored?h.correct+'/'+h.scored+' ('+pct(h.correct,h.scored)+')':'brak punktowanych odpowiedzi')),$('p','small','Bez punktacji: '+h.unscored+' · Poprawne punktowane: '+h.correct+' · Błędne punktowane: '+h.wrong)),$('p','small','Zgodność obejmuje także klucze warunkowe; brak wiarygodnego klucza nie jest liczony jako błąd.'));
    }else{
      result=$('section','panel hero stack',$('div','eyebrow','Zakończono · '+MODES[s.mode]),$('div','big',interactive?(h.scored?pct(h.correct,h.scored):'Bez punktów'):h.reviewed+'/'+h.total),$('p','sub',interactive?(h.scored?'Prawidłowo: '+h.correct+' / '+h.scored:'Nie udzielono punktowanych odpowiedzi.'):'Przerobione pozycje'),$('div','grid2',metric(h.correct,'Poprawne'),metric(h.wrong,s.mode==='exam'?'Błędne i pominięte':'Błędne'),metric(h.unscored,'Bez punktacji'),metric(h.unanswered,'Bez odpowiedzi'),metric(timeText(h.durationMs),'Czas sesji'),metric(h.total,'Pozycje w sesji')));
    }
    const out=$('div','stack',heading('Podsumowanie sesji','Wyniki zapisane lokalnie.',bankLabel(s.bank)),result,practice&&misses.length?btn('Powtórz błędy i rozbieżności ('+misses.length+')',()=>repeatSessionMistakes(s,misses),'primary full','repeat'):null,btn('Przejrzyj pytania i odpowiedzi',()=>{reviewOnlyWrong=false;reviewIndex=0;show('review');},'full','list'),misses.length?btn(practice?'Przejrzyj błędy i rozbieżności':'Przejrzyj błędne odpowiedzi',()=>{reviewOnlyWrong=true;reviewIndex=0;show('review');},'full','repeat'):null,btn('Wróć do startu',()=>show('home'),'primary full','home'));
    if(s.mode==='exam'){const t=$('table','',$('thead','',$('tr','',$('th','','Domena'),$('th','num','Cel'),$('th','num','Wylos.'))));const body=$('tbody','');for(const d of s.allocation)body.append($('tr','',$('td','',d.name),$('td','num',d.target),$('td','num',d.actual)));t.append(body);append(out,notice('Egzamin próbny korzysta z klucza audytu i przybliżonych wag domen. Nie stosuje oficjalnej punktacji skalowanej Cisco/Splunk ani progu zaliczenia.'),details('Rozkład pytań według blueprintu',$('div','table-scroll',t)));}return out;
  }
  // Keep native controls and text selection usable; shortcuts are scoped to question screens.
  document.addEventListener('keydown',event=>{
    if(!['session','review'].includes(screen)||!p?.session||event.defaultPrevented||event.repeat||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const target=event.target;
    if(target?.closest?.('input, textarea, select, [contenteditable], a')||window.getSelection?.()?.toString())return;
    const native=target?.closest?.('button, summary');const key=event.key;
    let el=null;
    if(key==='ArrowRight')el=app.querySelector('[data-action="next"]');
    else if(key==='ArrowLeft')el=app.querySelector('[data-action="previous"]');
    else if(key.toLowerCase()==='f')el=app.querySelector('[data-action="favorite"]');
    else if(key===' '&&!native)el=app.querySelector('[data-action="reveal"]');
    else if(key==='Enter'&&!native)el=app.querySelector('[data-action="check"]');
    else if(/^[1-9]$/.test(key))el=app.querySelectorAll('button[data-option]')[Number(key)-1];
    if(!el||el.disabled)return;
    event.preventDefault();if(expire())return;el.click();
  });
  document.getElementById('brand').addEventListener('click',()=>show('home'));
  setInterval(updateTimer,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateTimer();updateConnection();}});window.addEventListener('pageshow',updateTimer);
  (async()=>{try{idb=await openStore();const [stored,profile]=await readStore();if(stored){C.validateDb(stored);setDb(stored,C.validateProfile(profile,stored));}}catch(e){storageError='Nie udało się wczytać zapisanych danych. Jeśli masz kopię, zaimportuj ją ponownie.';console.warn('Trainer storage:',e.message);}
    loading=false;if(active()&&!expire())show('session');else if(!p?.session?.finished||screen!=='summary')show('home');initWorker();updateConnection();})();
})();
