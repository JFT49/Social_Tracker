(() => {
  "use strict";
  const STORAGE_KEY = "social-tracker-v2";
  const RELATIONSHIP_KEY = "social-tracker-relationship-types-v1";
  const DEFAULT_RELATIONSHIPS = ["Père","Mère","Frère","Sœur","Amis","Amies","Connaissance"];
  const $ = id => document.getElementById(id);
  const state = { people: loadPeople(), selectedId: null, search: "", pendingDeleteId: null, pendingDeleteInteractionId: null, editingPerson: false, editingInteractionId: null, relationshipTypes: loadRelationshipTypes() };
  const symbols = { appel: '<svg viewBox="0 0 24 24"><path d="M7 3.5 4.8 5.1c-.8.6-.9 1.7-.5 2.6 2.4 5.1 6.5 9.2 11.6 11.6.9.4 2 .3 2.6-.5l1.6-2.4-5.3-3.2-2.2 2.2a14 14 0 0 1-3.4-3.4l2.2-2.2-3.2-5.3Z"/></svg>', message: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>', rencontre: '<svg viewBox="0 0 24 24"><circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M2.8 19c.4-3 2.4-4.8 5.7-4.8s5.3 1.8 5.7 4.8M12.5 15c.9-.6 2-.9 3.5-.9 3.1 0 4.9 1.8 5.2 4.9"/></svg>' };

  function loadPeople() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.people)); } catch { alert("Impossible d'enregistrer les données dans ce navigateur."); } }

  function loadRelationshipTypes() {
    try { const saved=JSON.parse(localStorage.getItem(RELATIONSHIP_KEY)||"null"); return Array.isArray(saved)?[...new Set(saved.filter(x=>typeof x==="string"&&x.trim()))]:DEFAULT_RELATIONSHIPS.slice(); }
    catch { return DEFAULT_RELATIONSHIPS.slice(); }
  }
  function persistRelationshipTypes() { localStorage.setItem(RELATIONSHIP_KEY,JSON.stringify(state.relationshipTypes)); }
  function renderRelationshipOptions(selected="") {
    const select=$("personRelationship");
    const options=[...state.relationshipTypes]; if(selected&&!options.includes(selected))options.push(selected); select.innerHTML='<option value="">Non renseigné</option>'+options.map(value=>'<option value="'+escapeHtml(value)+'">'+escapeHtml(value)+'</option>').join("");
    select.value=options.includes(selected)?selected:"";
  }
  function renderRelationshipSettings() {
    $("relationshipTypeList").innerHTML=state.relationshipTypes.map(value=>'<span class="relationshipTypeChip">'+escapeHtml(value)+' <button type="button" data-remove-relationship="'+escapeHtml(value)+'" aria-label="Supprimer ce type de lien">×</button></span>').join("");
    $("relationshipTypeList").querySelectorAll("[data-remove-relationship]").forEach(button=>button.addEventListener("click",()=>{
      state.relationshipTypes=state.relationshipTypes.filter(x=>x!==button.dataset.removeRelationship);
      persistRelationshipTypes(); renderRelationshipSettings(); renderRelationshipOptions($("personRelationship").value);
    }));
  }

  function today() { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); }
  function dateValue(value) { if (!value) return null; const [y,m,d] = value.split("-").map(Number); return new Date(y,m-1,d,12); }
  function formatDate(value) { const d = dateValue(value); return d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric"}).format(d) : "Date inconnue"; }
  function daysSince(value) { const d=dateValue(value), now=dateValue(today()); return d ? Math.max(0,Math.floor((now-d)/86400000)) : null; }
  function latest(person) { return (person.interactions || []).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""))[0] || null; }
  function formatDuration(value) { const total=Math.max(0,Math.floor(Number(value)||0)); const hours=Math.floor(total/60),minutes=total%60; return hours+" h "+minutes+" min"; }
  function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function makeId() { return globalThis.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); }

  function renderHome() {
    $("peopleCount").textContent = String(state.people.length);
    $("searchBox").classList.toggle("hidden", state.people.length === 0);
    $("searchInput").value = state.search;
    const sorted = state.people.filter(p => (p.firstName+" "+p.lastName).toLocaleLowerCase("fr").includes(state.search.toLocaleLowerCase("fr"))).slice().sort((a,b)=>(a.firstName||"").localeCompare(b.firstName||"","fr"));
    $("peopleList").innerHTML = sorted.length ? sorted.map(person => {
      const last=latest(person), days=last?daysSince(last.date):null;
      return `<div class="personCardWrap"><button class="personCard" type="button" data-person="${escapeHtml(person.id)}">
        <span class="personInfo"><strong>${escapeHtml(person.firstName)} ${escapeHtml(person.lastName)}</strong><span class="personMeta">${person.sex==="homme"?'<span class="sexSymbol" aria-label="Homme">♂</span>':person.sex==="femme"?'<span class="sexSymbol" aria-label="Femme">♀</span>':""}${person.relationship?'<span>'+escapeHtml(person.relationship)+'</span>':""}</span>
        </span>
        <span class="daysCounter"><strong>${days===null?"—":days}</strong><span>${days===null?"jour":days===1?"jour":"jours"}</span></span><span class="personArrow" aria-hidden="true">›</span>
      </button></div>`;
    }).join("") : `<div class="emptyState"><div class="emptyIcon" aria-hidden="true">${state.search?"⌕":"♡"}</div><h3>${state.search?"Aucun résultat":"Votre cercle commence ici"}</h3><p>${state.search?"Essaie un autre nom.":"Ajoutez une première personne pour garder le fil de vos échanges."}</p>${state.search?"":'<button class="textButton" id="emptyAddBtn" type="button">Ajouter une personne →</button>'}</div>`;
    $("peopleList").querySelectorAll("[data-person]").forEach(button=>button.addEventListener("click",()=>openPerson(button.dataset.person)));
    $("emptyAddBtn")?.addEventListener("click",()=>$("newPersonBtn").click());
  }
  function renderDetail() {
    $("personTopSettingsBtn").classList.remove("hidden");
    $("settingsBtn").classList.add("hidden");
    const person=state.people.find(p=>p.id===state.selectedId);
    if(!person){showHome();return;}
    const last=latest(person), days=last?daysSince(last.date):null;
    $("deletePersonBtn").onclick=()=>deletePerson(person.id);
    $("editPersonBtn").onclick=()=>openEditPerson(person);
    $("detailName").textContent=person.firstName+" "+person.lastName;
    $("detailBirth").textContent=person.birthDate?"Né(e) le "+formatDate(person.birthDate):"";
    $("detailBirth").classList.toggle("hidden",!person.birthDate);
    const meta=[person.sex==="homme"?"♂ Homme":person.sex==="femme"?"♀ Femme":"",person.relationship||""].filter(Boolean);
    $("detailMeta").textContent=meta.join(" · ");
    $("detailMeta").classList.toggle("hidden",meta.length===0);
    $("interactionCount").textContent=String((person.interactions||[]).length);
    $("lastDays").textContent=days===null?"—":days+" j";
    $("lastDate").textContent=last?formatDate(last.date):"À venir";
    const interactions=person.interactions||[];
    const firstDateFor=type=>interactions.filter(item=>item.type===type&&item.date).map(item=>item.date).sort()[0]||"";
    const savedDates=person.timeStartDates&&typeof person.timeStartDates==="object"?person.timeStartDates:{};
    const callStart=savedDates.appel||firstDateFor("appel");
    const meetingStart=savedDates.rencontre||firstDateFor("rencontre");
    const totalFor=(type,startDate)=>interactions.filter(item=>item.type===type&&(!startDate||(item.date||"")>=startDate)).reduce((sum,item)=>sum+Math.max(0,Number(item.duration)||0),0);
    const totalCalls=totalFor("appel",callStart);
    const totalMeetings=totalFor("rencontre",meetingStart);
    $("totalCallTime").innerHTML='<div class="timeTotalMain">'+symbols.appel+'<span>'+formatDuration(totalCalls)+'</span><button class="timeResetButton" type="button" data-time-reset="appel" aria-label="Rétablir la date de première interaction" title="Rétablir la date de première interaction"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.6 6.4M3 4v7h7"/></svg></button></div><div class="timeSince"><span>Depuis</span><input type="date" data-time-start="appel" aria-label="Date de départ du compteur des appels" max="'+today()+'" value="'+escapeHtml(callStart)+'"></div>';
    $("totalMeetingTime").innerHTML='<div class="timeTotalMain">'+symbols.rencontre+'<span>'+formatDuration(totalMeetings)+'</span><button class="timeResetButton" type="button" data-time-reset="rencontre" aria-label="Rétablir la date de première interaction" title="Rétablir la date de première interaction"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.6 6.4M3 4v7h7"/></svg></button></div><div class="timeSince"><span>Depuis</span><input type="date" data-time-start="rencontre" aria-label="Date de départ du compteur des rencontres" max="'+today()+'" value="'+escapeHtml(meetingStart)+'"></div>';
    $("detailView").querySelectorAll("[data-time-reset]").forEach(button=>button.addEventListener("click",()=>{
      const type=button.dataset.timeReset;
      person.timeStartDates=person.timeStartDates&&typeof person.timeStartDates==="object"?person.timeStartDates:{};
      delete person.timeStartDates[type];
      if(!Object.keys(person.timeStartDates).length) delete person.timeStartDates;
      const first=interactions.filter(item=>item.type===type&&item.date).map(item=>item.date).sort()[0]||"";
      const input=$("detailView").querySelector('[data-time-start="'+type+'"]');
      if(input) input.value=first;
      persist();
      renderDetail();
    }));
    $("detailView").querySelectorAll("[data-time-start]").forEach(input=>input.addEventListener("change",()=>{
      const type=input.dataset.timeStart;
      person.timeStartDates=person.timeStartDates&&typeof person.timeStartDates==="object"?person.timeStartDates:{};
      if(input.value) person.timeStartDates[type]=input.value; else delete person.timeStartDates[type];
      if(!Object.keys(person.timeStartDates).length) delete person.timeStartDates;
      persist();
      renderDetail();
    }));

    const items=interactions.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    $("interactionList").innerHTML=items.length?items.map(item=>`<article class="interactionRow" data-interaction="${escapeHtml(item.id)}" role="button" tabindex="0" aria-label="Modifier cette interaction"><div class="interactionIcon" aria-hidden="true">${symbols[item.type]||"•"}</div><div class="interactionCopy"><strong>${escapeHtml(item.occasion||"Interaction")}</strong><span>${escapeHtml(formatDate(item.date))}${item.type==="appel"||item.type==="rencontre"?" · "+formatDuration(item.duration):""}</span>${item.type==="rencontre"&&item.place?'<span class="interactionExtra">Lieu : '+escapeHtml(item.place)+'</span>':""}${(item.type==="appel"||item.type==="message")&&item.direction?'<span class="interactionExtra">'+escapeHtml(item.direction==="emis"?"Émis":"Reçu")+'</span>':""}</div></article>`).join(""):`<div class="emptyHistory"><span class="emptySymbol" aria-hidden="true">▦</span><strong>Pas encore d'échange noté</strong><span>Votre premier contact apparaîtra ici.</span><button class="textButton" id="emptyInteractionBtn" type="button">Ajouter une interaction →</button></div>`;
    $("emptyInteractionBtn")?.addEventListener("click",openInteractionModal);
    $("interactionList").querySelectorAll("[data-interaction]").forEach(row=>{row.addEventListener("click",()=>editInteraction(row.dataset.interaction));row.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();editInteraction(row.dataset.interaction);}});});
  }
  function deletePerson(id) {
    const person=state.people.find(item=>item.id===id);
    if(!person)return;
    state.pendingDeleteId=id;
    const count=(person.interactions||[]).length;
    const extra=count?" Ses "+count+" interaction(s) associée(s) seront également supprimées.":"";
    $("deleteConfirmText").textContent="La fiche de "+person.firstName+" "+person.lastName+" sera supprimée définitivement."+extra;
    openModal("deleteConfirmModal");
  }
  function confirmDeletePerson() {
    const id=state.pendingDeleteId;
    const person=state.people.find(item=>item.id===id);
    if(!person){closeModal("deleteConfirmModal");return;}
    state.people=state.people.filter(item=>item.id!==id);
    state.pendingDeleteId=null;
    persist();
    closeModal("deleteConfirmModal");
    if(state.selectedId===id)showHome();else renderHome();
  }
  function exportAllData() {
    const status=$("exportStatus");
    try {
      const now=new Date();
      const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
      const count=state.people.length;
      const exportPeople=state.people.map(({timeStartDates,...person})=>person);
      const payload={application:"Social Tracker",version:1,exportedAt:now.toISOString(),people:exportPeople};
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=url;
      link.download="ST_"+count+"p_"+date+".json";
      link.style.display="none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent="Export lancé : ST_"+count+"p_"+date+".json"; status.classList.remove("hidden");
    } catch(error) {
      console.error("Échec de l'export JSON :",error);
      status.textContent="L'export n'a pas pu être lancé. Réessayez depuis le navigateur.";
    }
  }
  function exportCurrentPerson() {
    const person=state.people.find(item=>item.id===state.selectedId);
    if(!person)return;
    const now=new Date();
    const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
    const safePart=value=>String(value||"").trim().replace(/[<>:"/\\|?*]+/g,"_").replace(/\s+/g,"_").replace(/^_+|_+$/g,"")||"Sans_nom";
    const filename="ST_"+safePart(person.firstName)+"_"+safePart(person.lastName).toUpperCase()+"_"+date+".json";
    const {timeStartDates,...exportPerson}=person;
    const payload={application:"Social Tracker",version:1,exportedAt:now.toISOString(),people:[exportPerson]};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url; link.download=filename; link.style.display="none";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),60000);
    $("personExportStatus").textContent="Export lancé : "+filename;
    $("personExportStatus").classList.remove("hidden");
  }
  function importPeople(parsed) {
    // Aucun contrôle de doublon ni validation des fiches : chaque entrée est ajoutée.
    const people=Array.isArray(parsed)?parsed:
      parsed&&Array.isArray(parsed.people)?parsed.people:
      parsed&&typeof parsed==="object"?[parsed]:[];
    const imported=people.map(person=>{
      const copy=person&&typeof person==="object"?{...person}:{};
      copy.id=makeId();
      delete copy.timeStartDates;
      copy.firstName=copy.firstName??"";
      copy.lastName=copy.lastName??"";
      copy.interactions=(Array.isArray(copy.interactions)?copy.interactions:[]).map(item=>({
        ...(item&&typeof item==="object"?item:{}),
        id:makeId()
      }));
      return copy;
    });
    state.people.push(...imported);
    persist();
    $("settingsPeopleCount").textContent=String(state.people.length);
    $("exportStatus").textContent=imported.length+" personne(s) importée(s), avec toutes leurs interactions. Les doublons ont été conservés.";
    $("exportStatus").classList.remove("hidden");
    if(state.selectedId)renderDetail();else renderHome();
  }
  async function readImportFile(file) {
    const status=$("exportStatus");
    if(!file)return;
    try {
      const parsed=JSON.parse(await file.text());
      importPeople(parsed);
    } catch(error) {
      status.textContent=error instanceof SyntaxError?"Le fichier JSON est illisible.":error.message||"Impossible de lire ce fichier.";
      status.classList.remove("hidden");
    }
    $("importFileInput").value="";
  }
  function openSettings() {$("settingsPeopleCount").textContent=String(state.people.length);$("exportStatus").textContent="";$("exportStatus").classList.add("hidden");renderRelationshipSettings();openModal("settingsModal");}
  function openPerson(id) { state.selectedId=id; $("settingsBtn").classList.add("hidden"); $("personTopSettingsBtn").classList.remove("hidden"); $("homeView").classList.add("hidden"); $("detailView").classList.remove("hidden"); $("backBtn").classList.remove("hidden"); renderDetail(); window.scrollTo({top:0,behavior:"auto"}); }
  function showHome() { state.selectedId=null; $("settingsBtn").classList.remove("hidden"); $("personTopSettingsBtn").classList.add("hidden"); $("detailView").classList.add("hidden"); $("homeView").classList.remove("hidden"); $("backBtn").classList.add("hidden"); renderHome(); window.scrollTo({top:0,behavior:"auto"}); }

  function openModal(id) {
    const modal=$(id); modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); document.body.classList.add("modal-open");
    const focus=modal.querySelector("input,select,button"); window.setTimeout(()=>focus?.focus(),40);
  }
  function closeModal(id) {
    const modal=$(id); modal.classList.remove("open"); modal.setAttribute("aria-hidden","true");
    if(id==="settingsModal"){$("exportStatus").textContent="";$("exportStatus").classList.add("hidden");}
    if(id==="personSettingsModal"){$("personExportStatus").textContent="";$("personExportStatus").classList.add("hidden");}
    if(!document.querySelector(".overlay.open")) document.body.classList.remove("modal-open");
  }
  function showError(id,message) { const el=$(id); el.textContent=message; el.classList.toggle("visible",Boolean(message)); }

  $("settingsBtn").addEventListener("click",openSettings);
  $("personTopSettingsBtn").addEventListener("click",()=>openModal("personSettingsModal"));
  $("exportBtn").addEventListener("click",exportAllData);
  $("exportPersonBtn").addEventListener("click",exportCurrentPerson);
  $("importBtn").addEventListener("click",()=> $("importFileInput").click());
  $("importFileInput").addEventListener("change",event=>readImportFile(event.target.files?.[0]));
  $("confirmDeleteBtn").addEventListener("click",confirmDeletePerson);
  $("deleteInteractionBtn").addEventListener("click",confirmDeleteInteraction);
  $("addRelationshipTypeBtn").addEventListener("click",()=>{const value=$("newRelationshipType").value.trim();if(!value)return;if(state.relationshipTypes.some(x=>x.toLocaleLowerCase("fr")===value.toLocaleLowerCase("fr"))){$("newRelationshipType").value="";return;}state.relationshipTypes.push(value);persistRelationshipTypes();$("newRelationshipType").value="";renderRelationshipSettings();renderRelationshipOptions($("personRelationship").value);});
  $("cancelDeleteBtn").addEventListener("click",()=>{state.pendingDeleteId=null;closeModal("deleteConfirmModal");});
  $("newPersonBtn").addEventListener("click",()=>{ state.editingPerson=false; $("personForm").reset(); renderRelationshipOptions(); $("personSex").value=""; $("personModalTitle").textContent="Nouveau suivi"; $("savePersonBtn").textContent="Enregistrer la personne"; showError("personError",""); openModal("personModal"); });
  function openEditPerson(p) { state.editingPerson=true; $("personForm").reset(); $("firstName").value=p.firstName||""; $("lastName").value=p.lastName||""; $("birthDate").value=p.birthDate||""; renderRelationshipOptions(p.relationship||""); $("personSex").value=p.sex||""; $("personModalTitle").textContent="Modifier la personne"; $("savePersonBtn").textContent="Enregistrer les modifications"; showError("personError",""); openModal("personModal"); }
  $("backBtn").addEventListener("click",showHome);
  $("newInteractionBtn").addEventListener("click",openInteractionModal);
  $("interactionType").addEventListener("change",updateInteractionFields);
  function updateInteractionFields() {
    const type=$("interactionType").value, isMeeting=type==="rencontre", isMessage=type==="message";
    $("interactionPlaceField").classList.toggle("hidden",!isMeeting);
    $("durationField").classList.toggle("hidden",isMessage);
    $("interactionDirectionField").classList.toggle("hidden",isMeeting);
    $("interactionPlace").required=false;
    $("interactionDirection").required=false;
  }
  function openInteractionModal() { state.editingInteractionId=null; $("interactionForm").reset(); $("interactionDate").value=today(); $("durationHours").value="0"; $("durationMinutes").value="0"; $("interactionType").value="rencontre"; $("interactionPlace").value=""; $("interactionDirection").value="emis"; updateInteractionFields(); $("interactionModalTitle").textContent="Nouvelle interaction"; $("saveInteractionBtn").textContent="Enregistrer interaction"; $("deleteInteractionBtn").classList.add("hidden"); showError("interactionError",""); openModal("interactionModal"); }
  function editInteraction(id) { const p=state.people.find(x=>x.id===state.selectedId); const item=p?.interactions?.find(x=>x.id===id); if(!item)return; state.editingInteractionId=id; $("interactionDate").value=item.date||today(); $("interactionType").value=item.type||"rencontre"; $("durationHours").value=String(Math.floor((Number(item.duration)||0)/60)); $("durationMinutes").value=String((Number(item.duration)||0)%60); $("occasion").value=item.occasion||""; $("interactionPlace").value=item.place||""; $("interactionDirection").value=item.direction||"emis"; updateInteractionFields(); $("interactionModalTitle").textContent="Modifier interaction"; $("saveInteractionBtn").textContent="Enregistrer les modifications"; $("deleteInteractionBtn").classList.remove("hidden"); showError("interactionError",""); openModal("interactionModal"); }
  function confirmDeleteInteraction() { const p=state.people.find(x=>x.id===state.selectedId); if(!p||!state.editingInteractionId)return; p.interactions=(p.interactions||[]).filter(x=>x.id!==state.editingInteractionId); state.editingInteractionId=null; persist(); closeModal("interactionModal"); renderDetail(); }

  $("personForm").addEventListener("submit",event=>{
    event.preventDefault();
    const firstName=$("firstName").value.trim(),lastName=$("lastName").value.trim(),birthDate=$("birthDate").value,sex=$("personSex").value,relationship=$("personRelationship").value;
    if(!firstName||!lastName){showError("personError","Renseigne le prénom et le nom.");return;}
    if(birthDate&&birthDate>today()){showError("personError","La date de naissance ne peut pas être dans le futur.");return;}
    if(state.editingPerson) { const p=state.people.find(x=>x.id===state.selectedId); if(!p)return; p.firstName=firstName; p.lastName=lastName; p.birthDate=birthDate||""; p.sex=sex; p.relationship=relationship; persist(); closeModal("personModal"); renderDetail(); renderHome(); } else { state.people.push({id:makeId(),firstName,lastName,birthDate:birthDate||undefined,sex,relationship,interactions:[]}); persist(); closeModal("personModal"); state.search=""; renderHome(); } state.editingPerson=false;
  });
  $("interactionForm").addEventListener("submit",event=>{
    event.preventDefault();
    const person=state.people.find(p=>p.id===state.selectedId),date=$("interactionDate").value,occasion=$("occasion").value.trim(),type=$("interactionType").value,duration=type==="message"?0:(Math.max(0,Number($("durationHours").value)||0)*60+Math.max(0,Number($("durationMinutes").value)||0));
    if(!person)return;
    if(!date||date>today()){showError("interactionError","La date doit être renseignée et ne peut pas être dans le futur.");return;}
    person.interactions=person.interactions||[];
    const place=type==="rencontre"?$("interactionPlace").value.trim():"";
    const direction=(type==="appel"||type==="message")?$("interactionDirection").value:"";
    const updated={date,type,duration,occasion,place,direction}; if(state.editingInteractionId) { const existing=person.interactions.find(x=>x.id===state.editingInteractionId); if(!existing)return; Object.assign(existing,updated); } else { person.interactions.push({id:makeId(),...updated}); } state.editingInteractionId=null; persist(); closeModal("interactionModal"); renderDetail();
  });
  $("searchInput").addEventListener("input",event=>{state.search=event.target.value;renderHome();const input=$("searchInput");input.focus();input.setSelectionRange(input.value.length,input.value.length);});
  $("clearSearch").addEventListener("click",()=>{state.search="";renderHome();$("searchInput").focus();});
  document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>closeModal(button.dataset.close)));
  document.querySelectorAll(".overlay").forEach(modal=>modal.addEventListener("click",event=>{if(event.target===modal)closeModal(modal.id);}));
  document.addEventListener("keydown",event=>{if(event.key==="Escape")document.querySelectorAll(".overlay.open").forEach(modal=>closeModal(modal.id));});
  renderHome();
})();