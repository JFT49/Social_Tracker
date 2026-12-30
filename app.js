    const STORAGE_KEY = "social-tracker-v1";
    const $ = id => document.getElementById(id);
    let people = loadPeople();
    let selectedId = null;
    function loadPeople(){try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(data)?data:[]}catch{return[]}}
    function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(people))}
    function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
    function dateValue(value){if(!value)return null;const [y,m,d]=value.split("-").map(Number);return new Date(y,m-1,d)}
    function formatDate(value){const d=dateValue(value);return d?new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric"}).format(d):"Date inconnue"}
    function daysSince(value){const d=dateValue(value);if(!d)return null;const now=dateValue(today());return Math.max(0,Math.floor((now-d)/86400000))}
    function lastInteraction(person){return (person.interactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]||null}
    function initials(p){return ((p.firstName||"?")[0]+(p.lastName||"")[0]).toLocaleUpperCase("fr-FR")}
    function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
    function renderHome(){
      $("peopleCount").textContent=people.length+" "+(people.length===1?"personne":"personnes");
      const sorted=people.slice().sort((a,b)=>a.firstName.localeCompare(b.firstName,"fr"));
      $("peopleList").innerHTML=sorted.length?sorted.map(p=>{const last=lastInteraction(p);const days=last?daysSince(last.date):null;return '<button class="person" data-person="'+escapeHtml(p.id)+'"><span class="avatar">'+escapeHtml(initials(p))+'</span><span class="person-main"><span class="person-name">'+escapeHtml(p.firstName+" "+p.lastName)+'</span><span class="person-sub">'+(last?'Dernier échange : '+formatDate(last.date):'Aucune interaction enregistrée')+'</span></span><span class="days"><strong>'+(days===null?'—':days)+'</strong><span>'+(days===null?'jour':'jour'+(days>1?'s':'') )+'</span></span></button>'}).join(""):'<div class="empty"><div class="emoji">👋</div><strong>Votre liste est encore vide</strong><p>Ajoutez une personne pour commencer à suivre vos échanges.</p></div>';
      $("peopleList").querySelectorAll("[data-person]").forEach(el=>el.addEventListener("click",()=>openPerson(el.dataset.person)));
    }
    function openPerson(id){selectedId=id;const p=people.find(x=>x.id===id);if(!p)return;$("home").classList.add("hidden");$("detail").classList.remove("hidden");$("detailAvatar").textContent=initials(p);$("detailName").textContent=p.firstName+" "+p.lastName;$("detailBirth").textContent=p.birthDate?"Né(e) le "+formatDate(p.birthDate):"Date de naissance non renseignée";renderInteractions(p);window.scrollTo(0,0)}
    function renderInteractions(p){const items=(p.interactions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));$("interactionCount").textContent=String(items.length);$("interactionList").innerHTML=items.length?items.map(i=>{const icons={appel:"📞",message:"💬",rencontre:"🤝"};const types={appel:"Appel",message:"Message",rencontre:"Rencontre"};return '<div class="interaction"><div class="kind">'+icons[i.type]+'</div><div class="int-main"><div class="int-title">'+types[i.type]+' · '+formatDate(i.date)+'</div><div class="int-meta">'+Number(i.duration||0)+' min</div><div class="occasion">'+escapeHtml(i.occasion)+'</div></div></div>'}).join(""):'<div class="empty" style="border:0;padding:20px 8px"><div class="emoji">🗓️</div><strong>Aucune interaction</strong><p>Enregistrez votre premier échange avec cette personne.</p></div>'}
    function showModal(id){$(id).classList.add("open");const first=$(id).querySelector("input,select");if(first)first.focus()}
    function closeModal(id){$(id).classList.remove("open")}
    $("newPersonBtn").addEventListener("click",()=>{$("personForm").reset();showModal("personModal")});
    $("backBtn").addEventListener("click",()=>{$("detail").classList.add("hidden");$("home").classList.remove("hidden");renderHome();window.scrollTo(0,0)});
    $("newInteractionBtn").addEventListener("click",()=>{$("interactionForm").reset();$("interactionDate").value=today();$("duration").value="0";showModal("interactionModal")});
    $("personForm").addEventListener("submit",e=>{e.preventDefault();const firstName=$("firstName").value.trim(),lastName=$("lastName").value.trim(),birthDate=$("birthDate").value;if(!firstName||!lastName)return;if(birthDate&&birthDate>today()){$("birthDate").setCustomValidity("La date ne peut pas être dans le futur.");$("birthDate").reportValidity();return}$("birthDate").setCustomValidity("");const p={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),firstName,lastName,birthDate,interactions:[]};people.push(p);save();closeModal("personModal");renderHome()});
    $("birthDate").addEventListener("input",()=>$("birthDate").setCustomValidity(""));
    $("interactionForm").addEventListener("submit",e=>{e.preventDefault();const p=people.find(x=>x.id===selectedId);if(!p)return;const date=$("interactionDate").value;if(date>today()){$("interactionDate").setCustomValidity("La date ne peut pas être dans le futur.");$("interactionDate").reportValidity();return}$("interactionDate").setCustomValidity("");p.interactions=p.interactions||[];p.interactions.push({id:String(Date.now()),date,type:$("interactionType").value,duration:Number($("duration").value),occasion:$("occasion").value.trim()});save();closeModal("interactionModal");openPerson(selectedId)});
    $("interactionDate").addEventListener("input",()=>$("interactionDate").setCustomValidity(""));
    document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
    document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id)}));
    document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal.open").forEach(m=>closeModal(m.id))});
    if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
    renderHome();
