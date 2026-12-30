(() => {
  "use strict";
  const STORAGE_KEY = "social-tracker-v2";
  const $ = id => document.getElementById(id);
  const state = { people: loadPeople(), selectedId: null, search: "", pendingDeleteId: null, pendingImportPeople: null };
  const labels = { appel: "Appel", message: "Message", rencontre: "Rencontre" };
  const symbols = { appel: "☎", message: "✉", rencontre: "♧" };

  function loadPeople() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
    catch { return []; }
  }
  function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.people)); } catch { alert("Impossible d'enregistrer les données dans ce navigateur."); } }
  function today() { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); }
  function dateValue(value) { if (!value) return null; const [y,m,d] = value.split("-").map(Number); return new Date(y,m-1,d,12); }
  function formatDate(value) { const d = dateValue(value); return d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric"}).format(d) : "Date inconnue"; }
  function daysSince(value) { const d=dateValue(value), now=dateValue(today()); return d ? Math.max(0,Math.floor((now-d)/86400000)) : null; }
  function latest(person) { return (person.interactions || []).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""))[0] || null; }
  function initials(person) { return ((person.firstName || "?").trim()[0] || "?").toLocaleUpperCase("fr-FR") + ((person.lastName || "").trim()[0] || "").toLocaleUpperCase("fr-FR"); }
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
        <span class="avatar">${escapeHtml(initials(person))}</span>
        <span class="personInfo"><strong>${escapeHtml(person.firstName)} ${escapeHtml(person.lastName)}</strong>
          ${last ? `<span>Dernier échange</span><span>${escapeHtml(formatDate(last.date))}</span>` : "<span>Pas encore d'interaction</span>"}
        </span>
        <span class="daysCounter"><strong>${days===null?"—":days}</strong><span>${days===null?"jour":days===1?"jour":"jours"}</span></span><span class="personArrow" aria-hidden="true">›</span>
      </button></div>`;
    }).join("") : `<div class="emptyState"><div class="emptyIcon" aria-hidden="true">${state.search?"⌕":"♡"}</div><h3>${state.search?"Aucun résultat":"Votre cercle commence ici"}</h3><p>${state.search?"Essaie un autre nom.":"Ajoutez une première personne pour garder le fil de vos échanges."}</p>${state.search?"":'<button class="textButton" id="emptyAddBtn" type="button">Ajouter une personne →</button>'}</div>`;
    $("peopleList").querySelectorAll("[data-person]").forEach(button=>button.addEventListener("click",()=>openPerson(button.dataset.person)));
    $("emptyAddBtn")?.addEventListener("click",()=>openModal("personModal"));
  }
  function renderDetail() {
    const person=state.people.find(p=>p.id===state.selectedId);
    if(!person){showHome();return;}
    const last=latest(person), days=last?daysSince(last.date):null;
    $("detailAvatar").textContent=initials(person);
    $("deletePersonBtn").onclick=()=>deletePerson(person.id);
    $("detailName").textContent=person.firstName+" "+person.lastName;
    $("detailBirth").textContent=person.birthDate?"Né(e) le "+formatDate(person.birthDate):"Date de naissance non renseignée";
    $("interactionCount").textContent=String((person.interactions||[]).length);
    $("lastDays").textContent=days===null?"—":days+" j";
    $("lastDate").textContent=last?formatDate(last.date):"À venir";
    const items=(person.interactions||[]).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    $("interactionList").innerHTML=items.length?items.map(item=>`<article class="interactionRow"><div class="interactionIcon" aria-hidden="true">${symbols[item.type]||"•"}</div><div class="interactionCopy"><strong>${escapeHtml(labels[item.type]||"Interaction")}</strong><span>${escapeHtml(formatDate(item.date))} · ${Math.max(0,Number(item.duration)||0)} min</span><p>${escapeHtml(item.occasion)}</p></div></article>`).join(""):`<div class="emptyHistory"><span class="emptySymbol" aria-hidden="true">▦</span><strong>Pas encore d'échange noté</strong><span>Votre premier contact apparaîtra ici.</span><button class="textButton" id="emptyInteractionBtn" type="button">Ajouter une interaction →</button></div>`;
    $("emptyInteractionBtn")?.addEventListener("click",openInteractionModal);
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
      const payload={application:"Social Tracker",version:1,exportedAt:now.toISOString(),people:state.people};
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
      status.textContent="Export lancé : ST_"+count+"p_"+date+".json";
    } catch(error) {
      console.error("Échec de l'export JSON :",error);
      status.textContent="L'export n'a pas pu être lancé. Réessayez depuis le navigateur.";
    }
  }
  function validateImportData(parsed) {
    const people=Array.isArray(parsed)?parsed:parsed&&parsed.application==="Social Tracker"&&Array.isArray(parsed.people)?parsed.people:null;
    if(!people)throw new Error("Ce fichier n'est pas un export JSON Social Tracker reconnu.");
    const seen=new Set();
    return people.map((person,index)=>{
      if(!person||typeof person!=="object"||Array.isArray(person))throw new Error("La fiche numéro "+(index+1)+" est invalide.");
      if(typeof person.firstName!=="string"||!person.firstName.trim()||typeof person.lastName!=="string"||!person.lastName.trim())throw new Error("Prénom ou nom manquant dans la fiche numéro "+(index+1)+".");
      const id=typeof person.id==="string"&&person.id.trim()?person.id.trim():makeId();
      if(seen.has(id))throw new Error("Le fichier contient des identifiants de personnes en double.");
      seen.add(id);
      if(person.birthDate&&(!/^\\d{4}-\\d{2}-\\d{2}$/.test(person.birthDate)||!dateValue(person.birthDate)))throw new Error("Date de naissance invalide pour "+person.firstName+".");
      const interactions=person.interactions===undefined?[]:person.interactions;
      if(!Array.isArray(interactions))throw new Error("La liste des interactions de "+person.firstName+" est invalide.");
      const cleanInteractions=interactions.map((item,itemIndex)=>{
        if(!item||typeof item!=="object"||!/^\\d{4}-\\d{2}-\\d{2}$/.test(item.date||"")||!dateValue(item.date))throw new Error("Une date d'interaction est invalide pour "+person.firstName+".");
        if(!["appel","message","rencontre"].includes(item.type))throw new Error("Un type d'interaction est invalide pour "+person.firstName+".");
        const duration=Number(item.duration);
        if(!Number.isFinite(duration)||duration<0||typeof item.occasion!=="string")throw new Error("Une interaction est incomplète pour "+person.firstName+".");
        return {id:typeof item.id==="string"&&item.id.trim()?item.id.trim():makeId(),date:item.date,type:item.type,duration,occasion:item.occasion};
      });
      return {id,firstName:person.firstName.trim(),lastName:person.lastName.trim(),birthDate:person.birthDate||undefined,interactions:cleanInteractions};
    });
  }
  function interactionKey(item) { return [item.date,item.type,Number(item.duration)||0,String(item.occasion||"").trim().toLocaleLowerCase("fr")].join("|"); }
  function mergeImportedPeople(imported) {
    let addedPeople=0,addedInteractions=0;
    imported.forEach(incoming=>{
      const normalizedName=(incoming.firstName+" "+incoming.lastName).trim().toLocaleLowerCase("fr");
      let existing=state.people.find(person=>person.id===incoming.id);
      if(!existing)existing=state.people.find(person=>(person.firstName+" "+person.lastName).trim().toLocaleLowerCase("fr")===normalizedName);
      if(!existing){
        const copy={...incoming,id:state.people.some(person=>person.id===incoming.id)?makeId():incoming.id,interactions:[]};
        state.people.push(copy);existing=copy;addedPeople++;
      } else {
        if(!existing.birthDate&&incoming.birthDate)existing.birthDate=incoming.birthDate;
        if(!existing.firstName)existing.firstName=incoming.firstName;
        if(!existing.lastName)existing.lastName=incoming.lastName;
        existing.interactions=Array.isArray(existing.interactions)?existing.interactions:[];
      }
      const knownIds=new Set(existing.interactions.map(item=>item.id).filter(Boolean));
      const knownKeys=new Set(existing.interactions.map(interactionKey));
      incoming.interactions.forEach(item=>{
        const key=interactionKey(item);
        if((item.id&&knownIds.has(item.id))||knownKeys.has(key))return;
        let id=item.id;
        if(id&&state.people.some(person=>person!==existing&&(person.interactions||[]).some(other=>other.id===id)))id=makeId();
        existing.interactions.push({...item,id});
        if(id)knownIds.add(id);
        knownKeys.add(key);
        addedInteractions++;
      });
    });
    return {addedPeople,addedInteractions};
  }
  async function readImportFile(file) {
    const status=$("exportStatus");
    if(!file)return;
    try {
      if(!/\\.json$/i.test(file.name)&&file.type!=="application/json")throw new Error("Choisis un fichier .json.");
      const parsed=JSON.parse(await file.text());
      state.pendingImportPeople=validateImportData(parsed);
      $("importConfirmText").textContent=state.pendingImportPeople.length+" personne(s) trouvée(s). Elles seront ajoutées à ton carnet ; les fiches existantes seront complétées et les interactions en double ignorées. Aucune donnée actuelle ne sera supprimée.";
      openModal("importConfirmModal");
      status.textContent="";
    } catch(error) {
      state.pendingImportPeople=null;
      status.textContent=error instanceof SyntaxError?"Le fichier JSON est illisible.":error.message||"Impossible de lire ce fichier.";
    }
    $("importFileInput").value="";
  }
  function confirmImport() {
    if(!Array.isArray(state.pendingImportPeople))return;
    try {
      const result=mergeImportedPeople(state.pendingImportPeople);
      persist();
      state.pendingImportPeople=null;
      closeModal("importConfirmModal");
      $("settingsPeopleCount").textContent=String(state.people.length);
      $("exportStatus").textContent=result.addedPeople+" nouvelle(s) personne(s) et "+result.addedInteractions+" interaction(s) ajoutée(s). Les données existantes ont été conservées.";
      if(state.selectedId)renderDetail();else renderHome();
    } catch(error) {
      $("exportStatus").textContent="L'import a échoué : "+(error.message||"erreur inconnue")+".";
    }
  }
  function openSettings() {$("settingsPeopleCount").textContent=String(state.people.length);openModal("settingsModal");}
  function openPerson(id) { state.selectedId=id; $("settingsBtn").classList.add("hidden"); $("homeView").classList.add("hidden"); $("detailView").classList.remove("hidden"); $("backBtn").classList.remove("hidden"); renderDetail(); window.scrollTo({top:0,behavior:"auto"}); }
  function showHome() { state.selectedId=null; $("settingsBtn").classList.remove("hidden"); $("detailView").classList.add("hidden"); $("homeView").classList.remove("hidden"); $("backBtn").classList.add("hidden"); renderHome(); window.scrollTo({top:0,behavior:"auto"}); }

  function openModal(id) {
    const modal=$(id); modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); document.body.classList.add("modal-open");
    const focus=modal.querySelector("input,select,button"); window.setTimeout(()=>focus?.focus(),40);
  }
  function closeModal(id) {
    const modal=$(id); modal.classList.remove("open"); modal.setAttribute("aria-hidden","true");
    if(!document.querySelector(".overlay.open")) document.body.classList.remove("modal-open");
  }
  function showError(id,message) { const el=$(id); el.textContent=message; el.classList.toggle("visible",Boolean(message)); }

  $("settingsBtn").addEventListener("click",openSettings);
  $("exportBtn").addEventListener("click",exportAllData);
  $("importBtn").addEventListener("click",()=> $("importFileInput").click());
  $("importFileInput").addEventListener("change",event=>readImportFile(event.target.files?.[0]));
  $("confirmImportBtn").addEventListener("click",confirmImport);
  $("cancelImportBtn").addEventListener("click",()=>{state.pendingImportPeople=null;closeModal("importConfirmModal");});
  $("confirmDeleteBtn").addEventListener("click",confirmDeletePerson);
  $("cancelDeleteBtn").addEventListener("click",()=>{state.pendingDeleteId=null;closeModal("deleteConfirmModal");});
  $("newPersonBtn").addEventListener("click",()=>{ $("personForm").reset(); showError("personError",""); openModal("personModal"); });
  $("backBtn").addEventListener("click",showHome);
  $("newInteractionBtn").addEventListener("click",openInteractionModal);
  function openInteractionModal() {
    $("interactionForm").reset(); $("interactionDate").value=today(); $("duration").value="30"; showError("interactionError",""); openModal("interactionModal");
  }
  $("personForm").addEventListener("submit",event=>{
    event.preventDefault();
    const firstName=$("firstName").value.trim(),lastName=$("lastName").value.trim(),birthDate=$("birthDate").value;
    if(!firstName||!lastName){showError("personError","Renseigne le prénom et le nom.");return;}
    if(birthDate&&birthDate>today()){showError("personError","La date de naissance ne peut pas être dans le futur.");return;}
    state.people.push({id:makeId(),firstName,lastName,birthDate:birthDate||undefined,interactions:[]});
    persist(); closeModal("personModal"); state.search=""; renderHome();
  });
  $("interactionForm").addEventListener("submit",event=>{
    event.preventDefault();
    const person=state.people.find(p=>p.id===state.selectedId),date=$("interactionDate").value,occasion=$("occasion").value.trim(),duration=Number($("duration").value);
    if(!person)return;
    if(!date||date>today()){showError("interactionError","La date doit être renseignée et ne peut pas être dans le futur.");return;}
    if(!occasion){showError("interactionError","Ajoute une occasion ou une petite désignation.");return;}
    if(!Number.isFinite(duration)||duration<0){showError("interactionError","Renseigne une durée valide.");return;}
    person.interactions=person.interactions||[];
    person.interactions.push({id:makeId(),date,type:$("interactionType").value,duration,occasion});
    persist(); closeModal("interactionModal"); renderDetail();
  });
  $("searchInput").addEventListener("input",event=>{state.search=event.target.value;renderHome();const input=$("searchInput");input.focus();input.setSelectionRange(input.value.length,input.value.length);});
  $("clearSearch").addEventListener("click",()=>{state.search="";renderHome();$("searchInput").focus();});
  document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",()=>closeModal(button.dataset.close)));
  document.querySelectorAll(".overlay").forEach(modal=>modal.addEventListener("click",event=>{if(event.target===modal)closeModal(modal.id);}));
  document.addEventListener("keydown",event=>{if(event.key==="Escape")document.querySelectorAll(".overlay.open").forEach(modal=>closeModal(modal.id));});
  renderHome();
})();