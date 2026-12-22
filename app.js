// ── Speak&Smile Teaching Hub · прототип «сегодня» ──
// Во встроенном окне (CRM) браузер может закрыть localStorage — тогда работаем без него, а не падаем (02.12.2026)
try { localStorage.getItem("x"); } catch (e) { try { Object.defineProperty(window, "localStorage", { value: { getItem: () => null, setItem(){}, removeItem(){} } }); } catch (_) {} }
// Расписание (нормализовано из «!расписание 226-27.xlsx»): одна группа = одна программа.
// Дни недели: 1=Пн 2=Вт 3=Ср 4=Чт 5=Пт 6=Сб 0=Вс
// Живой источник расписания (Google-таблица, gviz CSV). Если недоступен — берётся встроенное GROUPS_FALLBACK.
const SCHEDULE_URL = "https://docs.google.com/spreadsheets/d/1_WRow7pefA4iF7SOQkkWIxjGU69TcpMjQv_wMS0Rb3A/gviz/tq?tqx=out:csv";
// Запасное расписание = CRM на 23.10.2026; живое приходит из CRM (loadSchedule).
const GROUPS_FALLBACK = [
  // сверено с CRM BigBen 23.10.2026 (GMF 2D не запускали, Genki — одна группа)
  {name:"Китайский", program:"Chinese", room:"Innovation", teacher:"Ксения", days:[{d:2,t:"19:40"},{d:4,t:"19:40"}]},
  {name:"Gateway B2", program:"Gateway", room:"Adventure", teacher:"Екатерина", days:[{d:1,t:"18:45"},{d:5,t:"18:45"}]},
  {name:"Genki", program:"Genki", room:"Discovery", teacher:"Оксана", since:"03.10", days:[{d:3,t:"19:00"},{d:6,t:"13:20"}]},
  {name:"Get Involved 1A", program:"GIA1", room:"Adventure", teacher:"Екатерина", days:[{d:2,t:"15:00"},{d:4,t:"15:00"}]},
  {name:"Get Involved 1B", program:"GIA1", room:"Innovation", teacher:"Екатерина", days:[{d:3,t:"18:30"},{d:6,t:"14:30"}]},
  {name:"Get Involved 2A", program:"GIA2", room:"Adventure", teacher:"Ксения", days:[{d:3,t:"17:10"},{d:6,t:"11:00"}]},
  {name:"Get Involved 2B", program:"GIA2", room:"Adventure", teacher:"Екатерина", days:[{d:1,t:"17:10"},{d:5,t:"17:10"}]},
  {name:"GMF 1A", program:"GMF1", room:"Discovery", teacher:"Оксана", days:[{d:2,t:"19:30"},{d:4,t:"19:30"}]},
  {name:"GMF 1B", program:"GMF1zero", room:"Adventure", teacher:"Екатерина", days:[{d:2,t:"18:10"},{d:4,t:"18:10"}]},
  {name:"GMF 1C", program:"GMF1zero", room:"Adventure", teacher:"Ксения", days:[{d:3,t:"18:50"},{d:6,t:"15:00"}]},
  {name:"GMF 2A", program:"GMF2", room:"Adventure", teacher:"Екатерина", days:[{d:2,t:"19:15"},{d:4,t:"19:15"}]},
  {name:"GMF 2B", program:"GMF2", room:"Discovery", teacher:"Ксения", days:[{d:1,t:"17:40"},{d:5,t:"17:40"}]},
  {name:"GMF 2C", program:"GMF2zero", room:"Discovery", teacher:"Ксения", days:[{d:3,t:"16:05"},{d:6,t:"13:50"}]},
  {name:"GMF 3A", program:"GMF3", room:"Innovation", teacher:"Ксения", days:[{d:2,t:"18:35"},{d:4,t:"18:35"}]},
  {name:"GMF 3B", program:"GMF3", room:"Adventure", teacher:"Екатерина", days:[{d:1,t:"16:05"},{d:5,t:"16:05"}]},
  {name:"GMF 3C", program:"GMF3", room:"Adventure", teacher:"Ксения", days:[{d:3,t:"15:00"},{d:6,t:"12:40"}]},
  {name:"GMF 3D", program:"GMF3", room:"Discovery", teacher:"Ксения", days:[{d:2,t:"17:10"},{d:4,t:"17:10"}]},
  {name:"GMF 4A", program:"GMF4", room:"Discovery", teacher:"Ксения", days:[{d:1,t:"15:00"},{d:5,t:"15:00"}]},
  {name:"GMF 4B", program:"GMF4", room:"Adventure", teacher:"Екатерина", days:[{d:1,t:"15:00"},{d:5,t:"15:00"}]},
  {name:"Mimi 3", program:"MW3", room:"Discovery", teacher:"Оксана", days:[{d:2,t:"18:20"},{d:4,t:"18:20"}]},
  {name:"Prepare 3A", program:"Prepare3", room:"Adventure", teacher:"Екатерина", days:[{d:2,t:"16:35"},{d:4,t:"16:35"}]},
  {name:"Prepare 4A", program:"Prepare4", room:"Discovery", teacher:"Ксения", days:[{d:1,t:"19:00"},{d:5,t:"19:00"}]},
  {name:"Prepare 5A", program:"Prepare5", room:"Discovery", teacher:"Ксения", days:[{d:1,t:"16:05"},{d:5,t:"16:05"}]},
];
let GROUPS = GROUPS_FALLBACK;

// GIA2new идёт по той же КТП, что GIA2 (единая сетка двух линий)
(function(){
  function aliasKtp(){
    if (window.PROGRAMS && window.PROGRAMS.GIA2 && !window.PROGRAMS.GIA2new)
      window.PROGRAMS.GIA2new = window.PROGRAMS.GIA2;
  }
  aliasKtp(); document.addEventListener("DOMContentLoaded", aliasKtp);
})();

// Программы, для которых КТП ещё не готов (показываем «в работе»)
const PROGRAM_LABELS = {
  GMF1:"Give Me Five! 1", GMF2:"Give Me Five! 2", GMF3:"Give Me Five! 3", GMF4:"Give Me Five! 4",
  GMF1zero:"Give Me Five! 1 (нулевой)", GMF2zero:"Give Me Five! 2 (нулевой)",
  Prepare3:"Prepare 3", Prepare4:"Prepare 4", Prepare5:"Prepare 5",
  GIA1:"Get Involved! A1+", GIA1zero:"Get Involved! A1+ (с нуля)",
  GIA2:"Get Involved! A2 (продолжающие)", GIA2new:"Get Involved! A2 (с нуля)", Gateway:"Gateway to the World B2",
  MW3:"Mimi's Wheel 3+", Genki:"Genki English", Chinese:"Китайский",
};

const SCHOOL_START = new Date(2026,8,1);    // 01.09.2026
const YEAR_END     = new Date(2027,4,26);   // 26.05.2027
const HOL_A = new Date(2026,11,28), HOL_B = new Date(2027,0,10); // каникулы 28.12–10.01
const WD = ["вс","пн","вт","ср","чт","пт","сб"];
const WD_FULL = ["ВОСКРЕСЕНЬЕ","ПОНЕДЕЛЬНИК","ВТОРНИК","СРЕДА","ЧЕТВЕРГ","ПЯТНИЦА","СУББОТА"];
const MONTHS_GEN = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];

let current = startDate();
function startDate(){
  const t = new Date(); t.setHours(0,0,0,0);
  if (t < SCHOOL_START || t > YEAR_END) return new Date(2026,8,3); // 03.09.2026 (первый учебный день)
  return t;
}
// ── встроенный режим для CRM (02.12.2026): ?crm=1&g=<группа>&d=ГГГГ-ММ-ДД&t=ЧЧ:ММ — только карточка этого урока, сразу раскрытая ──
const CRM = (()=>{ try{ const q=new URLSearchParams(location.search); if(q.get("crm")!=="1") return null;
  const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(q.get("d")||""); return { g:(q.get("g")||"").trim(), t:(q.get("t")||"").slice(0,5), date:m?new Date(+m[1],+m[2]-1,+m[3]):null }; }catch(e){ return null; } })();
if (CRM){ document.documentElement.classList.add("crm"); if (CRM.date) current = CRM.date; }
function inHoliday(d){ return d >= HOL_A && d <= HOL_B; }
function mkDate(dm){ const [d,m]=dm.split(".").map(Number); const y=(m>=9)?2026:2027; return new Date(y,m-1,d); }
// группа показывается только с даты старта (поле since, «ДД.ММ»); без него — весь год
function activeOn(g,date){ return !g.since || date >= mkDate(g.since); }
function weekRange(w){ const [a,b]=w.split(/[–-]/); const s=mkDate(a),e=mkDate(b); e.setHours(23,59,59); return {start:s,end:e}; }
function iso(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function fmtDate(d){ return WD_FULL[d.getDay()]+" · "+d.getDate()+" "+MONTHS_GEN[d.getMonth()]; }

// какой урок у группы в выбранную дату
function lessonForGroup(g, date){
  if (inHoliday(date)) return {status:"holiday"};
  if (date < SCHOOL_START || date > YEAR_END) return {status:"offyear"};
  const prog = window.PROGRAMS[g.program];
  if (!prog) return {status:"noktp"};
  // Mimi 3 · согласованный календарь до конца января. Нумерацию учебника сохраняем.
  if (g.program === "MW3" && g.name === "Mimi 3") {
    const day = iso(date);
    const byNumber = n => prog.lessons.find(row => row.n === n);
    if (day === "2026-12-22") {
      const review = byNumber(32);
      return {status:"ok", prog, lesson:{...review, type:"L7 Review", title:"Wild animals · повторение",
        fields:review.fields.map(([label,value]) => [label,
          label.startsWith("Тема урока") ? "Wild animals · повторение" :
          label === "Виды деятельности" ? "Угадай животное по описанию. На выходе — назови животное, опиши другое и задай вопрос What’s that?" :
          label === "Фокус Phonics Hero" ? "er и ar вместе" : value])}};
    }
    if (day === "2026-12-24") {
      return {status:"ok", prog, lesson:{n:"★",week:"21.12–27.12",type:"Christmas",title:"Christmas",
        unit:"Christmas",sec:"Праздничное занятие",fields:[["Тема урока","Christmas"],["Виды деятельности","Рождественские игры и песни. Merry Christmas!"]]}};
    }
    // Один урок по решению школы. Сохраняем номер проекта и дату следующего юнита.
    if (day === "2027-02-02") {
      const project = byNumber(40);
      if (project) {
        const title = "Daily routines · повторение и проект";
        const fields = project.fields.map(([label, value]) => [label,
          label.startsWith("Тема урока") ? title :
          label === "Виды деятельности" ? "Сначала игра на повторение действий, затем книжка-раскладушка My daily routines и рассказ о своём дне." : value]);
        return {status:"ok", prog, lesson:{...project, type:"L7 + L8", title, fields, mimiReview:true}};
      }
    }
    const dates = ["2027-01-12","2027-01-14","2027-01-19","2027-01-21","2027-01-26","2027-01-28"];
    const pos = dates.indexOf(day);
    if (pos >= 0) {
      const lesson = byNumber(33+pos), slot = byNumber(34+pos);
      const phonics = slot.fields.find(([label]) => label === "Фокус Phonics Hero");
      return {status:"ok", prog, lesson:{...lesson,week:slot.week,
        fields:lesson.fields.map(row => row[0] === "Фокус Phonics Hero" && phonics ?
          [row[0],(pos===0 ? "Повторение до er и ar включительно. " : "") + phonics[1]] : row)}};
    }
  }
  if (g.since){ // группа стартовала позже: урок = номер занятия этой группы с даты старта (без каникул)
    const s = mkDate(g.since); if (date < s) return {status:"nolesson"};
    if (!g.days.some(x=>x.d===date.getDay())) return {status:"nolesson"};
    // Сезонный блок (Christmas) идёт в свои календарные недели — на последних занятиях группы перед каникулами,
    // а обычный счёт уроков по порядку его пропускает и после каникул продолжается с того же места (02.12.2026, Genki: декабрь = Christmas).
    const isSeas = L => /^christmas/i.test(L.sec||"");
    const seas = prog.lessons.filter(isSeas).sort((a,b)=>a.n-b.n), reg = prog.lessons.filter(L=>!isSeas(L)).sort((a,b)=>a.n-b.n);
    let seasDates = [];
    if (seas.length){
      const a = weekRange(seas[0].week).start, b = weekRange(seas[seas.length-1].week).end, all = [];
      for (let d=new Date(Math.max(a,s)); d<=b; d.setDate(d.getDate()+1)) if (g.days.some(x=>x.d===d.getDay()) && !inHoliday(d)) all.push(iso(d));
      seasDates = all.slice(-seas.length);
    }
    const di = seasDates.indexOf(iso(date));
    if (di>=0) return {status:"ok", lesson:seas[di], prog};
    let k=0; for (let d=new Date(s); d<=date; d.setDate(d.getDate()+1)) if (g.days.some(x=>x.d===d.getDay()) && !inHoliday(d) && !seasDates.includes(iso(d))) k++;
    const L = reg[k-1];
    return L ? {status:"ok", lesson:L, prog} : {status:"nolesson"};
  }
  const matched = prog.lessons.filter(L=>{ const r=weekRange(L.week); return date>=r.start && date<=r.end; });
  if (!matched.length) return {status:"nolesson"};
  matched.sort((a,b)=>a.n-b.n);
  const days = g.days.map(x=>x.d).sort((a,b)=>a-b);
  let rank = days.indexOf(date.getDay()); if (rank<0) rank=0;
  return {status:"ok", lesson:matched[Math.min(rank, matched.length-1)], prog};
}

// поля урока приходят готовыми из L.fields (парсер собирает их по заголовкам КТП)

// ---- панель учителя: генераторы отчётов (по итогам юнита) + письма родителям (начало юнита) ----
const REPORTS = {
  Genki:   "https://osintsova-dot.github.io/Genkireport/",
  MW3:     "https://osintsova-dot.github.io/MWreport/?v=2",
  GMF1:    "https://osintsova-dot.github.io/GMF1letters/?v=2",
  GMF1zero:"https://osintsova-dot.github.io/GMF1zero/",
  GMF2:    "https://osintsova-dot.github.io/GMF2letters/?v=2",
  GMF2zero:"https://osintsova-dot.github.io/Gmf2zero/",
  GMF3:    "https://osintsova-dot.github.io/GMF3letters/?v=2",
  GMF4:    "https://osintsova-dot.github.io/GMF4letters/?v=2",
  GIA1:    "https://osintsova-dot.github.io/Get1report/",
  GIA1zero:"https://osintsova-dot.github.io/Get1report/",   // сетка юнитов общая с 1A
  GIA2:    "https://osintsova-dot.github.io/Get2report/",
  GIA2new: "https://osintsova-dot.github.io/Get2report/",
  Prepare3:"https://osintsova-dot.github.io/Prepare3report/",
  Prepare4:"https://osintsova-dot.github.io/Prepare4/",
  Prepare5:"https://osintsova-dot.github.io/Prepare5report/",
  Gateway: "https://osintsova-dot.github.io/Gatewayb2/"
};
const LETTERS = {  // письма родителям в начале юнита (последние версии с Drive)
  Genki:   "https://drive.google.com/file/d/1qjoPdPmlTsbbkJrR_9tu4hZCzPIARBlm/view",
  MW3:     "https://drive.google.com/file/d/1-YMZgKCwOney4-42jS1XqxcgFAKyQ71c/view",
  GMF1:    "https://drive.google.com/file/d/14Kv_0_iEWKYT2hRyKdI0q9iGJ5HVjBGi/view",
  GMF1zero:"https://drive.google.com/file/d/1GyfAf-nI5YZBLu-0ooFHkW1ZuevrHhYX/view",
  GMF2:    "https://drive.google.com/file/d/1OiBTDh-Ue9caV794kXuB6u4KM-CM5LPm/view",
  GMF2zero:"https://drive.google.com/file/d/1slIyjoewMYP-ZLs1ccoAMK-2UM5uPO9g/view",
  GMF3:    "https://drive.google.com/file/d/1SxWBOWwGPWbhnz2wbDaWybhNXbAxEWJx/view",
  GMF4:    "https://drive.google.com/file/d/1CgyxoDi3Pq7sx87QZ3NWQt9sx_Y7miz8/view",
  GIA1:    "https://docs.google.com/document/d/13gugWCBs-sekQB88k-pBK_iJm0Yv51bY-oYng7GVcl8/edit",
  GIA1zero:"https://docs.google.com/document/d/13gugWCBs-sekQB88k-pBK_iJm0Yv51bY-oYng7GVcl8/edit",
  GIA2:    "https://drive.google.com/file/d/1U-MHrJ1CtCnOR_oURK_X_FKkqIBemxhN/view",
  GIA2new: "https://drive.google.com/file/d/1U-MHrJ1CtCnOR_oURK_X_FKkqIBemxhN/view",
  Prepare3:"https://drive.google.com/file/d/1tmihpfCkYp20qXZmXbByGEHy074rjQfQ/view",
  Prepare4:"https://drive.google.com/file/d/1uT5vmOP4DZz_Jt3w2YOJNzHAGTyraLwy/view",
  Prepare5:"https://drive.google.com/file/d/1g7_YTrHjauko9clyJJobyeuTXWLy7r5D/view",
  Gateway: "https://docs.google.com/document/d/1m53U3qcgPDdp5W2Bd9hQKLei8rI9I6f13wJ1OmabfSY/edit"
};
const JOURNALS = { // журнал наблюдений (печать)
  Genki:   "https://drive.google.com/file/d/1YLKF5n37RotvlRt0SGJZ2YqdMO-xtJYw/view",
  MW3:     "https://drive.google.com/file/d/1iVx-SV0ACpR7tETR64uxZ5-ObIwqVrou/view",
  GMF1:    "https://drive.google.com/file/d/1waWSKU9LAVhV6fO5MemcK-6EPKmhGqfD/view",
  GMF1zero:"https://drive.google.com/file/d/1waWSKU9LAVhV6fO5MemcK-6EPKmhGqfD/view",
  GMF2:    "https://drive.google.com/file/d/1MlQFpo04DjeYUOlGUdQSx62fSFFIm9ZT/view",
  GMF2zero:"https://drive.google.com/file/d/1MlQFpo04DjeYUOlGUdQSx62fSFFIm9ZT/view",
  GMF3:    "https://drive.google.com/file/d/1krPTkektmquhYnuIpF2ZKZx6SX_pplVL/view",
  GMF4:    "https://drive.google.com/file/d/1CAMf2BxCXMRwC8hwvyTmllwDu_YpRa5U/view",
  GIA1:    "https://drive.google.com/file/d/191eWQIYlDh-0N26eKB-bW7AL_N3oi5U9/view",
  GIA1zero:"https://drive.google.com/file/d/191eWQIYlDh-0N26eKB-bW7AL_N3oi5U9/view",
  GIA2:    "https://drive.google.com/file/d/1wHdolz7eG9K4b9Ch5zkorJdfexvh3KE_/view",
  GIA2new: "https://drive.google.com/file/d/1wHdolz7eG9K4b9Ch5zkorJdfexvh3KE_/view",
  Prepare3:"https://drive.google.com/file/d/1z9ElIruPY8EoJ5wWKjw0Z48AiTHC0FG7/view"
};
// ---- границы блока, по которому строится отчёт ----
// секция в КТП не всегда равна блоку генератора: в Genki каждая строка — «Adventure Урок 3»,
// в GMF1zero/GMF2zero первые уроки — вводный блок Genki English. Приводим к блоку генератора.
function unitGroup(program, L){
  const sec = L.sec || "";
  if (program === "Genki")    return sec.replace(/\s*(Урок\s*\d+|Review)\s*$/i, "").trim() || sec;
  if (program === "GMF1zero" && /^Genki\s+урок/i.test(sec)) return "Genki English";
  if (program === "GMF2zero" && !sec) return "Genki English";
  return sec;
}
const NO_REPORT = /РЕЗЕРВ|SPEAKING EXAM|FINAL TEST|Повторение/i;      // отчёта по такому блоку не бывает
const SMALL_OK  = /STARTER|MID-?YEAR|MIDTERM|FINAL|SHOWCASE|UNIT|ЮНИТ|ВВОДН|БЛОК/i; // блок есть в генераторе даже если уроков < 4
function unitEdge(program, L){
  const prog = window.PROGRAMS[program]; if(!prog) return {first:false,last:false};
  const g = unitGroup(program, L); if(!g || NO_REPORT.test(g)) return {first:false,last:false};
  const ns = prog.lessons.filter(x=>unitGroup(program,x)===g).map(x=>x.n);
  if (ns.length < 4 && !SMALL_OK.test(g)) return {first:false,last:false};
  return {first: L.n===Math.min(...ns), last: L.n===Math.max(...ns), group:g};
}
function shortSec(g){ return String(g).split("·")[0].split("—")[0].trim().slice(0,40); }
function reminderHtml(program, L, gname){
  const e = unitEdge(program, L); let out="";
  if (e.first){
    const btn = (LETTERS[program] ? ` <a class="rembtn" href="${LETTERS[program]}" target="_blank" rel="noopener">Открыть письма ↗</a>` : "")
      + (gname ? ` <a class="rembtn" href="https://speakandsmile.ru/pismo/?g=${encodeURIComponent(gname)}" target="_blank" rel="noopener">Отправить группе ↗</a>` : "");
    out += `<div class="remind letter">📩 Начало блока${e.group?" «"+esc(shortSec(e.group))+"»":""} — отправь родителям письмо «что будем учить»${btn}</div>`;
  }
  if (e.last && REPORTS[program]){
    out += `<div class="remind report">📊 Конец блока${e.group?" «"+esc(shortSec(e.group))+"»":""} — сгенерируй индивидуальные отчёты <a class="rembtn" href="${REPORTS[program]}" target="_blank" rel="noopener">Генератор ↗</a></div>`;
  }
  return out;
}

const ROOM_DOT = {Discovery:"#4B89C9", Adventure:"#D58A2E", Innovation:"#45A06B"};
function roomColor(r){ return ROOM_DOT[r] || "#9aa"; }

// длительность урока по программе (мин): детские 60, экзаменационные/подростковые 90
const LESSON_MIN = {GIA1:90, GIA1zero:90, GIA2:90, GIA2new:90, Prepare3:90, Prepare4:90, Prepare5:90, Gateway:90};
function lessonEnd(program, t){
  const [h,m] = t.split(":").map(Number);
  const total = h*60 + m + (LESSON_MIN[program]||60);
  return String(Math.floor(total/60)).padStart(2,"0")+":"+String(total%60).padStart(2,"0");
}

// ---- фильтры: педагог / кабинет / вид «неделя» ----
let fltTeacher = localStorage.getItem("fltTeacher") || "";
let fltRoom    = localStorage.getItem("fltRoom") || "";
let weekMode   = false;
let roomsMode  = localStorage.getItem("roomsMode")==="1";
const canonTeacher = t => (t==="Катя" ? "Екатерина" : (t||""));
function bindFilters(root){
  root.querySelectorAll(".fchip.ft").forEach(b=>b.addEventListener("click",()=>{ fltTeacher=b.dataset.v; localStorage.setItem("fltTeacher",fltTeacher); render(); }));
  root.querySelectorAll(".fchip.fr").forEach(b=>b.addEventListener("click",()=>{ fltRoom=b.dataset.v; localStorage.setItem("fltRoom",fltRoom); render(); }));
  const wk=root.querySelector("#wkbtn"); if(wk) wk.addEventListener("click",()=>{ weekMode=!weekMode; render(); });
  const rm=root.querySelector("#rmbtn"); if(rm) rm.addEventListener("click",()=>{ roomsMode=!roomsMode; localStorage.setItem("roomsMode",roomsMode?"1":"0"); render(); });
}
function renderWeek(root, headHtml, matchF){
  const mon=new Date(current); const off=(mon.getDay()+6)%7; mon.setDate(mon.getDate()-off);
  let html=headHtml, any=false;
  for(let i=0;i<7;i++){
    const d=new Date(mon); d.setDate(mon.getDate()+i);
    if (d < SCHOOL_START || d > YEAR_END || inHoliday(d)) continue; // вне года/каникулы — не показываем
    const rows=GROUPS.map(g=>{const s=g.days.find(x=>x.d===d.getDay());return s&&activeOn(g,d)?{g,t:s.t}:null}).filter(Boolean)
      .filter(x=>matchF(x.g)).sort((a,b)=>a.t.localeCompare(b.t));
    if(!rows.length) continue;
    any=true;
    html+=`<div class="wkday">${fmtDate(d)}</div>`;
    rows.forEach(({g,t})=>{
      const res=lessonForGroup(g,d);
      const lt=res.status==="ok"?esc(res.lesson.title||res.lesson.type||""):({holiday:"каникулы",nolesson:"нет урока по КТП",noktp:"КТП в работе",offyear:"вне года"}[res.status]||"—");
      html+=`<div class="wkrow" data-d="${iso(d)}"><div class="wkr1"><b>${t}–${lessonEnd(g.program,t)}</b> · ${esc(g.name)} <span class="prog">${esc(PROGRAM_LABELS[g.program]||g.program)}</span><span class="wkmeta"><span class="roomdot" style="background:${roomColor(g.room)}"></span>${esc(g.room)} · ${esc(canonTeacher(g.teacher))}</span></div><div class="wkl">${lt}</div></div>`;
    });
  }
  if(!any) html+=`<div class="empty">Нет занятий на этой неделе под выбранный фильтр.</div>`;
  root.innerHTML=html;
  bindFilters(root);
  root.querySelectorAll(".wkrow").forEach(r=>r.addEventListener("click",()=>{
    const [y,m,dd]=r.dataset.d.split("-").map(Number);
    current=new Date(y,m-1,dd); weekMode=false; render();
    const dp=document.getElementById("datepick"); if(dp) dp.value=r.dataset.d;
  }));
}
function esc(s){ return (s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function doneKey(g,date){ return "done:"+g.name+":"+iso(date); }

// Ключ готового плана: программа + номер юнита (из L.unit) + номер типа урока (L1..L7 из L.type).
// Ссылка на колоду слайдов для проектора (имя файла = ключ плана в нижнем регистре)
const SLIDES_BASES = {GIA1:"https://speakandsmile.ru/gia1/slides/", GIA1zero:"https://speakandsmile.ru/gia1/slides/",
                      GIA2:"https://speakandsmile.ru/gia2/slides/", GIA2new:"https://speakandsmile.ru/gia2/slides/"};
function slidesUrl(program, key){
  const base = SLIDES_BASES[program];
  if (!key || !base) return null;
  return base + key.toLowerCase() + ".html";
}
function slidesBtnHtml(program, key){
  const u = slidesUrl(program, key);
  return u ? `<a class="slidesbtn" href="${u}" target="_blank" rel="noopener">🖥 Слайды на проектор</a>` : "";
}

// В показ передаём только уровень и границу пройденных тем, без сведений о группе.
function lineupUrl(program, L){
  const course = /^GMF([1-4])(zero)?$/.exec(program);
  if (!course || (course[2] && +course[1] > 2)) return null;
  const url = "https://speakandsmile.online/lineup/?level=" + course[1];
  if (!L) return url;

  const section = lesson => (lesson.unit || lesson.sec || "").trim();
  const unitOf = lesson => /^(?:Unit\s*([1-9])\b|Starter\b)/i.exec(section(lesson));
  let unit = unitOf(L);
  // Резерв и итоговые занятия повторяют последний юнит. Вводные Genki пропускаем.
  if (!unit && /^(?:Резерв|Final test|Speaking)/i.test(section(L))){
    for (const prior of window.PROGRAMS[program].lessons){
      if (prior.n >= L.n) break;
      unit = unitOf(prior) || unit;
    }
  }
  return unit ? url + "&unit=" + (unit[1] || "0") : null;
}
function lineupBtnHtml(program, L){
  const url = lineupUrl(program, L);
  return url ? `<a class="${L ? "slidesbtn" : "toolbtn"} lineup" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Line Up на экране ↗</a>` : "";
}

// Возвращает ключ (напр. "GMF1-U2-L1"), только если такой план реально есть в window.PLANS.
// Парные линии одного курса: слева — посильнее, справа — с нуля.
// Группы часто набираются смешанными, поэтому учитель выбирает вариант плана сам.
const PROGRAM_PAIRS = { GIA2:"GIA2new", GIA1:"GIA1zero", GMF1:"GMF1zero", GMF2:"GMF2zero" };

function pairedPrograms(program) {
  for (const strong in PROGRAM_PAIRS) {
    const weak = PROGRAM_PAIRS[strong];
    if (program === strong || program === weak) return { strong, weak };
  }
  return null;
}

// Две кнопки, если у урока есть план и в сильной, и в слабой линии
function planButtonsHtml(program, L) {
  if (L.zh) return `<div class="planpair" style="margin-top:12px">
      <a class="zhbtn" href="${ZH_BASE}${encodeURIComponent(L.zh)}/?t=laoshi2026" target="_blank" rel="noopener">🀄 Урок в приложении</a>
      <a class="zhbtn alt" href="${ZH_BASE}slides/?l=${encodeURIComponent(L.zh)}&t=laoshi2026" target="_blank" rel="noopener">🖥 Слайды</a>
      <a class="zhbtn alt wide" href="${ZH_BASE}codes/" target="_blank" rel="noopener">🔑 Коды доступа семей</a>
    </div>`;
  const key = planKeyFor(program, L);
  const pair = pairedPrograms(program);
  if (!pair) return key ? `<button class="planbtn" data-plan="${esc(key)}">📋 Открыть план урока</button>` : "";
  const strongKey = planKeyFor(pair.strong, L);
  const weakKey = planKeyFor(pair.weak, L);
  if (strongKey && weakKey) {
    return `<div class="planpair">
      <button class="planbtn" data-plan="${esc(strongKey)}" title="Линия для продолжающих">🚀 План · посильнее</button>
      <button class="planbtn alt" data-plan="${esc(weakKey)}" title="Линия с нуля">🐣 План · послабее</button>
    </div>`;
  }
  const only = strongKey || weakKey;
  return only ? `<button class="planbtn" data-plan="${esc(only)}">📋 Открыть план урока</button>` : "";
}

function planKeyFor(program, L){
  if (program === "MW3" && L.mimiReview && L.n === 40) return "MW3-U5-L7-L8";
  if (!window.PLANS) return null;
  const src = L.unit || L.sec || "";
  // Get Involved: пары нумеруются сквозняком 1–72, план = <prog>-<Блок>-P<№ пары внутри блока>
  if (program==="GIA2" || program==="GIA2new"){
    let part = null;
    const um = /UNIT\s*(\d+)/i.exec(src);
    if (um) part = "U"+um[1];
    else if (/STARTER/i.test(src)) part = "Starter";
    else if (/MIDTERM|MID-?YEAR/i.test(src)) part = "Mid";
    if (!part) return null;
    const prog = window.PROGRAMS[program];
    const same = (prog?.lessons||[]).filter(x=>x.sec===L.sec).map(x=>x.n).sort((a,b)=>a-b);
    const idx = same.indexOf(L.n);
    if (idx < 0) return null;
    const k = `${program}-${part}-P${idx+1}`;
    return window.PLANS[k] ? k : null;
  }
  // Gateway to the World B2: файлы называются GatewayB2-*, секции — «UNIT N» / «ВВОДНЫЕ» / «ФИНАЛ»
  if (program==="Gateway"){
    const sec = L.sec || "";
    let part = null;
    const um = /UNIT\s*(\d+)/i.exec(sec);
    if (um) part = "U"+um[1];
    else if (/ВВОДН/i.test(sec)) part = "Intro";
    else if (/ПОЛУГОД|MID-?YEAR/i.test(sec)) part = "Mid";
    else if (/ФИНАЛ|ИТОГ|MOCK/i.test(sec)) part = "Final";
    if (!part) return null;
    const prog = window.PROGRAMS[program];
    const same = (prog?.lessons||[]).filter(x=>x.sec===L.sec).map(x=>x.n).sort((a,b)=>a-b);
    const idx = same.indexOf(L.n);
    if (idx < 0) return null;
    const k = `GatewayB2-${part}-P${idx+1}`;
    return window.PLANS[k] ? k : null;
  }
  // Prepare 3/4/5: год разбит на блоки, план = <prog>-U<номер блока>-P<№ урока внутри блока>
  if (program==="Prepare3" || program==="Prepare4" || program==="Prepare5"){
    const sec = L.sec || "";
    let part = null;
    const bm = /БЛОК\s*(\d+)/i.exec(sec);
    if (bm) part = "U"+bm[1];
    else if (/ВВОДН/i.test(sec)) part = "Intro";
    else if (/ПОЛУГОД|MID/i.test(sec)) part = "Mid";
    else if (/ФИНАЛ|ИТОГ|MOCK/i.test(sec)) part = "Final";
    if (!part) return null;
    const prog = window.PROGRAMS[program];
    const same = (prog?.lessons||[]).filter(x=>x.sec===L.sec).map(x=>x.n).sort((a,b)=>a-b);
    const idx = same.indexOf(L.n);
    if (idx < 0) return null;
    const k = `${program}-${part}-P${idx+1}`;
    return window.PLANS[k] ? k : null;
  }
  if (program==="GIA1" || program==="GIA1zero"){
    let part = null;
    const um = /UNIT\s*(\d+)/i.exec(src);
    if (um) part = "U"+um[1];
    else if (/STARTER/i.test(src)) part = "Starter";
    else if (/MID-?YEAR|MIDTERM/i.test(src)) part = "Mid";
    else if (/SHOWCASE/i.test(src)) part = "Show";
    else if (/FINAL/i.test(src)) part = "Final";
    if (!part) return null;
    const prog = window.PROGRAMS[program];
    const same = (prog?.lessons||[]).filter(x=>x.sec===L.sec).map(x=>x.n).sort((a,b)=>a-b);
    const idx = same.indexOf(L.n);
    if (idx < 0) return null;
    const k = `${program}-${part}-P${idx+1}`;
    return window.PLANS[k] ? k : null;
  }
  // Genki (новый КТП): юнит = уровень + «Урок N» ИЛИ «Review» → ключ Genki-<Level>-L<N> / -Review
  const gl = /^(Adventure|Brainy|Christmas|Challenge|Danger|Experts|Fantastic|Giant|High)\s+(?:Урок\s*(\d+)|(Review))/i.exec(src);
  if (gl){ const suf = gl[2] ? ("L"+gl[2]) : "Review"; const glkey = `${program}-${gl[1]}-${suf}`; return window.PLANS[glkey] ? glkey : null; }
  // (старый выдуманный Genki-КТП: «Юнит N Урок M» — оставлено на всякий случай)
  const rm = /Юнит\s*(\d+)\s*Урок\s*(\d+)/i.exec(src);
  if (rm){ const rkey = `${program}-U${rm[1]}-L${rm[2]}`; return window.PLANS[rkey] ? rkey : null; }
  // Резерв / Финальный тест / Устный экзамен (в типе нет номера L)
  if (/FINAL TEST/i.test(src) || /^Final/i.test(L.type||"")){ const k=`${program}-Final`; return window.PLANS[k]?k:null; }
  if (/SPEAKING EXAM/i.test(src) || /^Speaking/i.test(L.type||"")){ const k=`${program}-Speaking`; return window.PLANS[k]?k:null; }
  if (/Повторение/i.test(L.type||"") || /РЕЗЕРВ/i.test(src)){ const k=`${program}-Reserve${(L.n<=40?"1":"2")}`; return window.PLANS[k]?k:null; }
  const lm = /\bL(\d+)\b/i.exec(L.type || "");
  if (!lm){
    // Вводный Genki-блок линии «с нуля»: тип урока «Genki N» → план Intro-LN (занятия 1–12)
    const gm = /genki\s*(\d+)/i.exec(L.type || "");
    if (gm){
      const gkey = `${program}-Intro-L${gm[1]}`;
      return window.PLANS[gkey] ? gkey : null;
    }
    return null;
  }
  const um = /(?:unit|Юнит)\s*(\d+)/i.exec(src);
  let unitPart;
  if (um) unitPart = "U" + um[1];
  else if (/starter/i.test(src)) unitPart = "Starter";   // Starter «Hello, friends!» (L1–L3)
  else return null;
  const key = `${program}-${unitPart}-L${lm[1]}`;
  return window.PLANS[key] ? key : null;
}

// Оверлей с планом урока (iframe — у плана свой CSS/тёмная тема, изолируем).
function openPlan(key, button){
  // Обе версии плана используют юнит текущей карточки.
  const link = document.getElementById("planlineup");
  if (link){
    const source = button?.closest(".detail")?.querySelector("a.lineup");
    link.hidden = !source;
    if (source) link.href = source.href;
    else link.removeAttribute("href");
  }
  const ov = document.getElementById("planview");
  const fr = document.getElementById("planframe");
  fr.src = `plans/${key}.html`;
  ov.classList.add("show");
  document.body.style.overflow = "hidden";
}
function closePlan(){
  const ov = document.getElementById("planview");
  ov.classList.remove("show");
  document.getElementById("planframe").src = "about:blank";
  document.body.style.overflow = "";
}

function render(){
  const root = document.getElementById("day");
  const wd = current.getDay();
  document.getElementById("dayhead").textContent = fmtDate(current);
  const wr = weekRangeLabel(current);
  document.getElementById("weeklabel").textContent = wr;

  let banner = "";
  const today = new Date(); today.setHours(0,0,0,0);
  if (current.getTime()===new Date(2026,8,3).getTime() && (today<SCHOOL_START||today>YEAR_END)){
    banner = `<div class="banner">Учебный год начинается <b>03.09.2026</b> — показываю первый день. Листай дни стрелками ниже.</div>`;
  }
  if (inHoliday(current)) banner = `<div class="banner">❄ Зимние каникулы 28.12.2026 – 10.01.2027 — занятий нет.</div>`;

  // панель фильтров: педагог / кабинет / неделя
  const teachers=[...new Set(GROUPS.map(g=>canonTeacher(g.teacher)))].filter(Boolean).sort();
  const rooms=[...new Set(GROUPS.map(g=>g.room))].filter(Boolean).sort();
  const chip=(cls,v,cur,lab)=>`<button class="fchip ${cls}${v===cur?" on":""}" data-v="${esc(v)}">${lab}</button>`;
  const fbar = `<div class="filters">
    <div class="frow2">👩‍🏫${chip("ft","",fltTeacher,"Все")}${teachers.map(t=>chip("ft",t,fltTeacher,esc(t))).join("")}</div>
    <div class="frow2">🚪${chip("fr","",fltRoom,"Все")}${rooms.map(r=>chip("fr",r,fltRoom,esc(r))).join("")}<button class="fchip wk${roomsMode?" on":""}" id="rmbtn">🏛 Кабинеты</button><button class="fchip wk${weekMode?" on":""}" id="wkbtn">📅 Неделя</button></div>
  </div>`;
  const matchF = g => (!fltTeacher || canonTeacher(g.teacher)===fltTeacher) && (!fltRoom || g.room===fltRoom);

  if (weekMode){ renderWeek(root, banner+fbar, matchF); return; }

  // вне учебного года и в каникулы — ничего не показываем
  if (current < SCHOOL_START || current > YEAR_END || inHoliday(current)){
    root.innerHTML = banner + fbar + `<div class="empty">Занятий нет</div>`;
    bindFilters(root);
    return;
  }

  // группы этого дня
  const todays = GROUPS
    .map(g=>{ const slot=g.days.find(x=>x.d===wd); return slot?{g,t:slot.t}:null; })
    .filter(Boolean)
    .filter(x=>matchF(x.g) && activeOn(x.g,current))
    .sort((a,b)=>a.t.localeCompare(b.t));
  if (CRM){ // встроенный режим: одна группа, даже если урок перенесён на непривычный день
    todays.length = 0;
    const g = GROUPS.find(x=>x.name===CRM.g);
    if (g) todays.push({g, t:(g.days.find(x=>x.d===wd)||{}).t || CRM.t || ""});
    const r = g ? lessonForGroup(g, current) : null, L = r && r.status==="ok" ? r.lesson : null;
    try{ parent.postMessage({ sshub:1, g:CRM.g, ok:!!L, n:L?L.n:0, type:L?(L.type||""):"", title:L?(L.title||""):"", sec:L?(L.sec||""):"", plan:L?!!planKeyFor(g.program,L):false }, "*"); }catch(e){}
  }

  if (!todays.length){
    root.innerHTML = banner + fbar + `<div class="empty">${(fltTeacher||fltRoom)?"Под выбранный фильтр занятий нет.":"В этот день занятий нет."}</div>`;
    bindFilters(root);
    return;
  }

  let html = banner + fbar;
  const cardHtml = ({g,t}) => {
    const res = lessonForGroup(g, current);
    const done = localStorage.getItem(doneKey(g,current))==="1";
    const id = "c_"+g.name.replace(/\W/g,"_");
    const progName = PROGRAM_LABELS[g.program]||g.program;

    let head, body="";
    if (res.status==="ok"){
      const L=res.lesson;
      head = `<div class="title">Урок ${L.n} · ${esc(L.type||L.sec||"")}</div>
              <div class="ltitle">${esc(L.title)}</div>
              <div class="unit">${esc(L.sec)}</div>`;
      const fields = L.fields || [];
      const planKey = planKeyFor(g.program, L);
      const planBtn = planButtonsHtml(g.program, L) + slidesBtnHtml(g.program, planKey) + lineupBtnHtml(g.program, L);
      const remind = reminderHtml(g.program, L, g.name);
      body = `<div class="detail">` + remind + planBtn + fields.map(([lab,val])=>`
        <div class="field">
          <div class="flabel">${esc(lab)}</div>
          <div class="frow"><div class="fval">${esc(val)}</div>
          <button class="copy" data-copy="${esc(val)}">📋</button></div>
        </div>`).join("") +
        `<label class="donebox"><input type="checkbox" class="chk" data-group="${esc(g.name)}" ${done?"checked":""}> Внесено в BigBen</label>
        </div>`;
    } else {
      const msg = {noktp:"КТП в работе", nolesson:"Нет урока в КТП на этот день", holiday:"Каникулы", offyear:"Вне учебного года"}[res.status]||"—";
      head = `<div class="title muted">${esc(msg)}</div><div class="unit">${esc(progName)}</div>`;
    }

    return `<div class="card ${res.status} ${done?"done":""}${(LESSON_MIN[g.program]===90)?" dur90":""}" data-room="${esc(g.room)}" data-id="${id}">
      <div class="cardhead" data-toggle>
        <div class="time">${t}<span class="tend">${lessonEnd(g.program,t)}</span></div>
        <div class="grp">
          <div class="gname">${esc(g.name)} <span class="prog">${esc(progName)}</span></div>
          ${head}
        </div>
        <div class="meta"><span class="roomdot" style="background:${roomColor(g.room)}"></span>${esc(g.room)} · ${esc(g.teacher)}${res.status==="ok"?'<span class="arrow">›</span>':""}</div>
      </div>
      ${body}
    </div>`;
  };
  if (roomsMode && !CRM){
    // временнáя сетка: 1 строка грида = 1 минута → параллельные уроки на одной линии
    const toMin = t => { const [h,m]=t.split(":").map(Number); return h*60+m; };
    const items = todays.map(x=>({ ...x, s:toMin(x.t), e:toMin(x.t)+(LESSON_MIN[x.g.program]||60) }));
    const cols = rooms.filter(r=>(!fltRoom||r===fltRoom) && items.some(x=>x.g.room===r));
    if (items.length && cols.length){
      const t0=Math.min(...items.map(x=>x.s)), t1=Math.max(...items.map(x=>x.e));
      let grid = `<div class="roomswrap"><div class="tgrid" style="grid-template-columns:repeat(${cols.length},1fr);grid-template-rows:36px repeat(${t1-t0},2.2px)">`;
      cols.forEach((r,ci)=>{ grid += `<div class="roomhead" style="grid-column:${ci+1};grid-row:1;border-color:${roomColor(r)}"><span class="roomdot" style="background:${roomColor(r)}"></span>${esc(r)}</div>`; });
      items.forEach(x=>{
        const ci = cols.indexOf(x.g.room); if (ci<0) return;
        grid += `<div class="tcell" style="grid-column:${ci+1};grid-row:${x.s-t0+2} / span ${x.e-x.s}">${cardHtml(x)}</div>`;
      });
      grid += `</div></div>`;
      html += grid;
    } else {
      html += `<div class="empty">Под выбранный фильтр занятий нет.</div>`;
    }
  } else {
    todays.forEach(x=>{ html += cardHtml(x); });
  }
  root.innerHTML = html;
  bindFilters(root);

  // раскрытие карточек
  root.querySelectorAll(".cardhead[data-toggle]").forEach(h=>{
    h.addEventListener("click", e=>{
      if (e.target.closest(".copy")||e.target.closest(".chk")) return;
      h.parentElement.classList.toggle("open");
    });
  });
  // открыть план урока
  root.querySelectorAll(".planbtn").forEach(b=>{
    b.addEventListener("click", e=>{ e.stopPropagation(); openPlan(b.dataset.plan, b); });
  });
  // копирование
  root.querySelectorAll(".copy").forEach(b=>{
    b.addEventListener("click", async ()=>{
      try{ await navigator.clipboard.writeText(b.dataset.copy); }
      catch{ const ta=document.createElement("textarea"); ta.value=b.dataset.copy; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
      const o=b.textContent; b.textContent="✓"; b.classList.add("ok"); setTimeout(()=>{b.textContent=o; b.classList.remove("ok");},1000);
    });
  });
  // «внесено»
  root.querySelectorAll(".chk").forEach(c=>{
    c.addEventListener("change", ()=>{
      const g = GROUPS.find(x=>x.name===c.dataset.group);
      localStorage.setItem(doneKey(g,current), c.checked?"1":"0");
      c.closest(".card").classList.toggle("done", c.checked);
    });
  });
  if (CRM) root.querySelectorAll(".card.ok").forEach(c=>c.classList.add("open"));
}

function weekRangeLabel(d){
  // понедельник–воскресенье выбранной даты
  const m=(d.getDay()+6)%7; const mon=new Date(d); mon.setDate(d.getDate()-m); const sun=new Date(mon); sun.setDate(mon.getDate()+6);
  const p=x=>String(x.getDate()).padStart(2,"0")+"."+String(x.getMonth()+1).padStart(2,"0");
  return "неделя "+p(mon)+"–"+p(sun);
}

function shift(days){ current=new Date(current); current.setDate(current.getDate()+days); render(); }
document.getElementById("prev").onclick = ()=>shift(-1);
document.getElementById("next").onclick = ()=>shift(1);
document.getElementById("todaybtn").onclick = ()=>{ current=startDate(); render(); };
document.getElementById("datepick").onchange = e=>{ const [y,m,d]=e.target.value.split("-").map(Number); current=new Date(y,m-1,d); render(); };

// ── живое расписание из Google-таблицы ──
const DAYNUM = {"Пн":1,"Вт":2,"Ср":3,"Чт":4,"Пт":5,"Сб":6,"Вс":0};
function normTime(t){ const m=(t||"").match(/\d{1,2}:\d{2}/); return m?m[0]:""; }
function parseSchedule(csv){
  const lines=csv.replace(/\r/g,"").split("\n").filter(x=>x.trim());
  lines.shift(); // заголовок
  const gs=[];
  for(const ln of lines){
    const c=ln.split(",").map(s=>s.trim().replace(/^"|"$/g,""));
    if(c.length<6 || !c[0]) continue;
    const [name,program,room,teacher,d1,t1,d2,t2,start]=c;
    const days=[];
    if(DAYNUM[d1]!==undefined && normTime(t1)) days.push({d:DAYNUM[d1], t:normTime(t1)});
    if(DAYNUM[d2]!==undefined && normTime(t2)) days.push({d:DAYNUM[d2], t:normTime(t2)});
    if(name && days.length){
      const g={name,program,room:room||"",teacher:teacher||"",days};
      if(start && /^\d{1,2}\.\d{1,2}$/.test(start)) g.since=start; // «Старт» ДД.ММ — группа с этой даты
      gs.push(g);
    }
  }
  return gs;
}
// Расписание берём прямо из CRM BigBen (бот школы собирает его раз в 6 ч): сначала российский адрес, потом запасной,
// потом старая Google-таблица; если всё молчит — встроенное GROUPS_FALLBACK.
const CRM_SCHEDULE_URLS = [
  "https://d5d6o4mldv5m1nj5hvih.6brbn2wz.apigw.yandexcloud.net/nihao/hub/schedule.csv",
  "https://nihao-bot.o-sintsova.workers.dev/hub/schedule.csv",
];
async function fetchCsv(url, ms){
  const ctl = window.AbortController ? new AbortController() : null; const tm = setTimeout(()=>ctl&&ctl.abort(), ms);
  try{ const r=await fetch(url,{cache:"no-store",signal:ctl&&ctl.signal}); if(!r.ok) throw 0; return await r.text(); } finally { clearTimeout(tm); }
}
// Китайский: уроки = приложение speakandsmile.ru/chinese (lessons.json, поле open = дата занятия)
const ZH_BASE = "https://speakandsmile.ru/chinese/";
async function loadChinese(){
  try{
    const j = JSON.parse(await fetchCsv(ZH_BASE + "lessons.json", 15000));
    const dm = d => d.slice(8,10) + "." + d.slice(5,7);
    window.PROGRAMS.Chinese = { lessons: (j.lessons||[]).map((l,i)=>({
      n:i+1, week:dm(l.open)+"–"+dm(l.open), sec:"Китайский", type:"урок в приложении", zh:l.id,
      title:(l.zh||"")+" · "+(l.ru||""), fields:[["Что на уроке", l.what||""], ["Пиньинь", l.py||""]] })) };
    render();
  }catch(e){ /* нет связи — китайский покажется без уроков */ }
}
async function loadSchedule(){
  const srcs = CRM_SCHEDULE_URLS.map(u=>[u,"🟢 расписание из CRM BigBen"]).concat([[SCHEDULE_URL,"🟡 расписание из Google Таблицы (CRM не ответила)"]]);
  for (const [u,label] of srcs){
    try{
      const gs=parseSchedule(await fetchCsv(u, 15000));
      if(gs.length){ GROUPS=gs; render(); const n=document.getElementById("srcnote"); if(n) n.textContent=label; return; }
    }catch(e){ /* следующий источник */ }
  }
}

render();
document.getElementById("datepick").value = iso(current);

// ── Браузер программ (все курсы независимо от расписания) ──
function openProg(){
  document.getElementById("progview").classList.add("show");
  document.body.style.overflow = "hidden";
  renderProgList();
}
// Порядок курсов в списке — по нарастанию уровня: от дошкольников к B2
const PROGRAM_ORDER = [
  "Genki",                                  // дошкольники
  "MW3",                                    // Mimi's Wheel 3+
  "GMF1", "GMF1zero", "GMF2", "GMF2zero",   // Give Me Five 1-2 (+ нулевые линии)
  "GMF3", "GMF4", "GMF5",
  "GIA1", "GIA1zero",                       // Get Involved A1+ (обе линии рядом)
  "GIA2", "GIA2new",                        // Get Involved A2 (обе линии рядом)
  "Prepare3", "Prepare4", "Prepare5",
  "Gateway",                                // B2
  "Chinese",
];
function sortPrograms(keys){
  const rank = k => { const i = PROGRAM_ORDER.indexOf(k); return i < 0 ? 999 : i; };
  return keys.slice().sort((a,b) => rank(a) - rank(b) || a.localeCompare(b));
}

function renderProgList(){
  document.getElementById("progtitle").textContent = "📚 Программы";
  document.getElementById("progback").style.display = "none";
  const b = document.getElementById("progbody");
  const P = window.PROGRAMS || {};
  const keys = sortPrograms(Object.keys(P));
  b.innerHTML = keys.length
    ? keys.map(k => `<div class="progcard" data-prog="${esc(k)}"><div><b>${esc(PROGRAM_LABELS[k]||P[k].label||k)}</b></div><div class="c">${(P[k].lessons||[]).length} уроков ›</div></div>`).join("")
    : '<div class="empty">Нет программ с КТП</div>';
  b.querySelectorAll(".progcard").forEach(c => c.addEventListener("click", () => renderProgLessons(c.dataset.prog)));
  b.scrollTop = 0;
}
function renderProgLessons(prog){
  const P = window.PROGRAMS[prog]; if(!P) return;
  document.getElementById("progtitle").textContent = "📚 " + (PROGRAM_LABELS[prog] || P.label || prog);
  document.getElementById("progback").style.display = "";
  const b = document.getElementById("progbody");
  let html = "", lastSec = "";
  // панель программы: генератор отчётов + письма родителям
  const tools = [];
  if (REPORTS[prog]) tools.push(`<a class="toolbtn" href="${REPORTS[prog]}" target="_blank" rel="noopener">📊 Генератор отчётов ↗</a>`);
  if (LETTERS[prog]) tools.push(`<a class="toolbtn" href="${LETTERS[prog]}" target="_blank" rel="noopener">📩 Письма родителям ↗</a>`);
  if (JOURNALS[prog]) tools.push(`<a class="toolbtn" href="${JOURNALS[prog]}" target="_blank" rel="noopener">🖨 Журнал (печать) ↗</a>`);
  const lineup = lineupBtnHtml(prog);
  if (lineup) tools.push(lineup);
  if (tools.length) html += `<div class="progtools">${tools.join("")}</div>`;
  (P.lessons||[]).forEach(L => {
    const sec = L.sec || "";
    if (sec && sec !== lastSec){ html += `<div class="secrow">${esc(sec)}</div>`; lastSec = sec; }
    const key = planKeyFor(prog, L);
    const planBtn = (key
      ? planButtonsHtml(prog, L)
      : `<div class="unit" style="margin-top:10px">план не создан (резерв/тест/устный)</div>`)
      + slidesBtnHtml(prog, key) + lineupBtnHtml(prog, L);
    const remind = reminderHtml(prog, L);
    const fields = (L.fields||[]).map(f => `<div class="field"><div class="flabel">${esc(f[0])}</div><div class="frow"><div class="fval">${esc(f[1])}</div><button class="copy" data-copy="${esc(f[1])}">📋</button></div></div>`).join("");
    html += `<div class="card"><div class="cardhead"><div class="time">${L.n}</div><div><div class="title">${esc(L.title||"")}</div><div class="unit">${esc(L.type||"")}</div></div><div class="arrow">›</div></div><div class="detail">${remind}${fields}${planBtn}</div></div>`;
  });
  b.innerHTML = html || '<div class="empty">Нет уроков</div>';
  b.scrollTop = 0;
  b.querySelectorAll(".cardhead").forEach(h => h.addEventListener("click", () => h.parentElement.classList.toggle("open")));
  b.querySelectorAll(".planbtn").forEach(x => x.addEventListener("click", e => { e.stopPropagation(); openPlan(x.dataset.plan, x); }));
  b.querySelectorAll(".copy").forEach(x => x.addEventListener("click", async e => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(x.dataset.copy); } catch(_){}
    const o = x.textContent; x.textContent = "✓"; x.classList.add("ok");
    setTimeout(() => { x.textContent = o; x.classList.remove("ok"); }, 1000);
  }));
}
loadSchedule();
loadChinese();
