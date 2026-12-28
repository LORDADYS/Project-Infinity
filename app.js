(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE = "project-infinity-v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(STORAGE)) || {}; } catch { return {}; } };
  const saved = load();
  let tasks = Array.isArray(saved.tasks) ? saved.tasks : [
    {id:1,text:"Choose one thing to learn this week",done:false,created:Date.now()},
    {id:2,text:"Write down a question worth exploring",done:false,created:Date.now()-1000}
  ];
  let nextId = Math.max(0,...tasks.map(t=>Number(t.id)||0))+1;
  let taskFilter = "all", categoryFilter = "All", timerTotal = 25*60, timerLeft = timerTotal, timerRunning = false, timerHandle = null, toastHandle = null;
  const persist = () => localStorage.setItem(STORAGE, JSON.stringify({tasks,theme:document.body.classList.contains("light")?"light":"dark"}));
  const escapeHTML = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const notify = message => { const toast=$("#toast"); toast.textContent=message; toast.classList.add("show"); clearTimeout(toastHandle); toastHandle=setTimeout(()=>toast.classList.remove("show"),2100); };
  const updateStats = () => {
    const open=tasks.filter(t=>!t.done).length, done=tasks.filter(t=>t.done).length;
    $("#open-count").textContent=open; $("#done-count").textContent=done;
    $("#done-line").style.width=(tasks.length?done/tasks.length*100:0)+"%";
    $("#board-summary").textContent=tasks.length+" "+(tasks.length===1?"task":"tasks");
  };
  const taskMarkup = (task,full=false) => `<div class="task-row" data-task-id="${task.id}"><button class="task-check ${task.done?"checked":""}" data-action="toggle" aria-label="${task.done?"Mark incomplete":"Complete task"}">${task.done?"✓":""}</button><span class="task-name ${task.done?"done":""}">${escapeHTML(task.text)}</span>${full?`<span class="task-meta">${task.done?"DONE":"IN PROGRESS"}</span>`:""}<button class="task-delete" data-action="delete" aria-label="Delete task">×</button></div>`;
  const renderTasks = () => {
    const recent=[...tasks].sort((a,b)=>b.created-a.created).slice(0,4);
    $("#home-task-list").innerHTML=recent.length?recent.map(t=>taskMarkup(t)).join():'<div class="empty-state">Nothing here yet. Add a small next step above.</div>';
    const filtered=tasks.filter(t=>taskFilter==="all"||(taskFilter==="open"&&!t.done)||(taskFilter==="done"&&t.done)).sort((a,b)=>b.created-a.created);
    $("#full-task-list").innerHTML=filtered.length?filtered.map(t=>taskMarkup(t,true)).join():'<div class="empty-state">No tasks in this view. Add one whenever you’re ready.</div>';
    updateStats(); persist();
  };
  const addTask = text => { const clean=text.trim(); if(!clean)return; tasks.unshift({id:nextId++,text:clean,done:false,created:Date.now()}); renderTasks(); notify("Task added to your board."); };
  const handleTaskAction = event => {
    const button=event.target.closest("[data-action]"); if(!button)return;
    const row=button.closest("[data-task-id]"); const id=Number(row.dataset.taskId);
    if(button.dataset.action==="toggle"){tasks=tasks.map(t=>t.id===id?{...t,done:!t.done}:t);notify("Task status updated.");}
    if(button.dataset.action==="delete"){tasks=tasks.filter(t=>t.id!==id);notify("Task removed.");}
    renderTasks();
  };
  $("#home-task-list").addEventListener("click",handleTaskAction);
  $("#full-task-list").addEventListener("click",handleTaskAction);
  $("#quick-task-form").addEventListener("submit",e=>{e.preventDefault();addTask($("#quick-task-input").value);$("#quick-task-input").value="";});
  $("#task-form").addEventListener("submit",e=>{e.preventDefault();addTask($("#task-input").value);$("#task-input").value="";});
  const showView = name => {
    $$(".view").forEach(v=>v.classList.toggle("active-view",v.id==="view-"+name));
    $$(".nav-link[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
    $("#crumb-current").textContent=({home:"Overview",explore:"Explorer",tasks:"My tasks"})[name]||"Overview";
    $("#sidebar").classList.remove("open"); window.scrollTo({top:0,behavior:"smooth"});
  };
  $$("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  $$("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
  $$("[data-task-filter]").forEach(b=>b.addEventListener("click",()=>{taskFilter=b.dataset.taskFilter;$$("[data-task-filter]").forEach(x=>x.classList.toggle("active",x===b));renderTasks();}));
  const renderExplorer = () => {
    const query=$("#explore-search").value.toLowerCase().trim();
    const cards=(window.INFINITY_CARDS||[]).filter(c=>(categoryFilter==="All"||c.category===categoryFilter)&&[c.title,c.description,c.category,...c.tags].join(" ").toLowerCase().includes(query));
    $("#explorer-grid").innerHTML=cards.map(c=>`<article class="explore-card"><div class="card-symbol">${c.icon}</div><span class="card-category">${c.category.toUpperCase()}</span><h3>${escapeHTML(c.title)}</h3><p>${escapeHTML(c.description)}</p><div class="card-tags">${c.tags.map(t=>`<span>${escapeHTML(t)}</span>`).join("")}</div></article>`).join("")||'<div class="empty-state">No matching ideas. Try another search or category.</div>';
    $("#result-count").textContent=`SHOWING ${cards.length} OF ${(window.INFINITY_CARDS||[]).length} IDEAS`;
  };
  $("#explore-search").addEventListener("input",renderExplorer);
  $("#filter-row").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;categoryFilter=b.dataset.filter;$$("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));renderExplorer();});
  const updateClock=()=>{const now=new Date();$("#clock").textContent=now.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",hour12:false});$("#today-date").textContent=now.toLocaleDateString([],{weekday:"long",month:"short",day:"numeric"});};
  const drawTimer=()=>{const mins=Math.floor(timerLeft/60),secs=timerLeft%60;$("#timer-display").textContent=String(mins).padStart(2,"0")+":"+String(secs).padStart(2,"0");const progress=timerTotal?1-timerLeft/timerTotal:0;$("#timer-ring").style.background=`conic-gradient(var(--accent) ${progress*360}deg, var(--panel-2) 0deg)`;$("#timer-start").textContent=timerRunning?"Pause focus":"Start focus";};
  const stopTimer=()=>{timerRunning=false;clearInterval(timerHandle);timerHandle=null;drawTimer();};
  $("#timer-start").addEventListener("click",()=>{if(timerRunning){stopTimer();return;}if(timerLeft===0)timerLeft=timerTotal;timerRunning=true;drawTimer();timerHandle=setInterval(()=>{timerLeft--;drawTimer();if(timerLeft<=0){stopTimer();notify("Focus session complete. Take a mindful break.");}},1000);});
  $("#timer-reset").addEventListener("click",()=>{stopTimer();timerLeft=timerTotal;drawTimer();});
  $$(".preset").forEach(b=>b.addEventListener("click",()=>{$$(".preset").forEach(x=>x.classList.toggle("active",x===b));stopTimer();timerTotal=Number(b.dataset.minutes)*60;timerLeft=timerTotal;$("#focus-stat").innerHTML=b.dataset.minutes+'<span class="stat-unit">m</span>';drawTimer();}));
  const toggleTheme=()=>{document.body.classList.toggle("light");persist();};
  $("#theme-toggle").addEventListener("click",toggleTheme);$("#top-theme").addEventListener("click",toggleTheme);
  if(saved.theme==="light")document.body.classList.add("light");
  const overlay=$("#command-overlay"),commandInput=$("#command-input");
  const openCommands=()=>{overlay.classList.add("open");overlay.setAttribute("aria-hidden","false");commandInput.value="";setTimeout(()=>commandInput.focus(),30);};
  const closeCommands=()=>{overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true");};
  $("#search-open").addEventListener("click",openCommands);
  overlay.addEventListener("click",e=>{if(e.target===overlay)closeCommands();});
  $$(".command-option").forEach(b=>b.addEventListener("click",()=>{showView(b.dataset.command);closeCommands();}));
  commandInput.addEventListener("input",()=>{$$(".command-option").forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(commandInput.value.toLowerCase()));});
  document.addEventListener("keydown",e=>{
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openCommands();}
    if(e.key==="Escape")closeCommands();
    if(!overlay.classList.contains("open")&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&["1","2","3"].includes(e.key))showView(({1:"home",2:"explore",3:"tasks"})[e.key]);
  });
  $("#mobile-menu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
  const quoteList=window.INFINITY_QUOTES||["Keep moving forward."];const day=Math.floor(Date.now()/86400000);$("#daily-quote").textContent=quoteList[day%quoteList.length];
  updateClock();setInterval(updateClock,15000);renderTasks();renderExplorer();drawTimer();
})();