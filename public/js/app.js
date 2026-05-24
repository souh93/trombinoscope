'use strict';
// app.js v5 — comments, readme, fine shyt finder

const $=id=>document.getElementById(id);
const S={searching:false,browseMode:false,filtersOpen:true,commentsPage:1};

const R={
  searchInput:$('search-input'),btnSearch:$('btn-search'),btnClear:$('btn-clear'),
  filterClasse:$('filter-classe'),
  resultsGrid:$('results-grid'),resultsHdr:$('results-header'),
  resultsCount:$('results-count'),resultsQuery:$('results-query'),
  noResults:$('no-results'),
  classNavGrid:$('class-nav-grid'),classNavSection:$('class-nav-section'),
  btnBackBrowse:$('btn-back-browse'),
  modalOverlay:$('modal-overlay'),modalClose:$('modal-close'),modalContent:$('modal-content'),
  toast:$('toast'),dataStatus:$('data-status'),
  filtersPanel:$('filters-panel'),btnToggleFilters:$('btn-toggle-filters'),
  activeFilters:$('active-filters'),sortSelect:$('sort-select'),
  btnResetAll:$('btn-reset-all'),
  ageMin:$('f-age-min'),ageMax:$('f-age-max'),
  // Readme
  readmeOverlay:$('readme-overlay'),readmeClose:$('readme-close'),btnReadme:$('btn-readme'),
  // Comments
  commentsOverlay:$('comments-overlay'),commentsClose:$('comments-close'),
  btnComments:$('btn-comments'),commentInput:$('comment-input'),
  commentChars:$('comment-chars'),btnPostComment:$('btn-post-comment'),
  commentsList:$('comments-list'),commentsPagination:$('comments-pagination'),
};

// ── Toast ──────────────────────────────────────────────────────────
let _tt;
function toast(msg,type='',dur=3000){
  const t=R.toast;t.textContent=msg;
  t.className='toast show'+(type?' '+type:'');
  clearTimeout(_tt);_tt=setTimeout(()=>t.classList.remove('show'),dur);
}

// ══════════════════════════════════════════════
// README
// ══════════════════════════════════════════════
function openReadme(){R.readmeOverlay.classList.remove('hidden-readme');}
function closeReadme(){R.readmeOverlay.classList.add('hidden-readme');}

R.btnReadme.addEventListener('click',openReadme);
R.readmeClose.addEventListener('click',closeReadme);
R.readmeOverlay.addEventListener('click',e=>{if(e.target===R.readmeOverlay)closeReadme();});

// Ouvre README au lancement (1 seule fois)
const _rk='fsf_readme_seen';
if(!sessionStorage.getItem(_rk)){openReadme();sessionStorage.setItem(_rk,'1');}

// ══════════════════════════════════════════════
// COMMENTS
// ══════════════════════════════════════════════
R.btnComments.addEventListener('click',()=>{
  R.commentsOverlay.classList.remove('hidden');
  loadComments(1);
});
R.commentsClose.addEventListener('click',()=>R.commentsOverlay.classList.add('hidden'));
R.commentsOverlay.addEventListener('click',e=>{if(e.target===R.commentsOverlay)R.commentsOverlay.classList.add('hidden');});

// Compteur caractères
R.commentInput.addEventListener('input',()=>{
  const n=R.commentInput.value.length;
  R.commentChars.textContent=n+' / 500';
  R.commentChars.style.color=n>450?'#ef4444':'';
});

// Poster un commentaire
R.btnPostComment.addEventListener('click',async()=>{
  const text=R.commentInput.value.trim();
  if(!text){toast('Écris quelque chose d\'abord','error');return;}
  R.btnPostComment.disabled=true;
  R.btnPostComment.textContent='…';
  try{
    const res=await fetch('/api/comments',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({text})
    });
    const data=await res.json();
    if(!res.ok)throw new Error(data.error||'Erreur');
    R.commentInput.value='';
    R.commentChars.textContent='0 / 500';
    toast('Commentaire posté ✓','success');
    loadComments(1);
  }catch(e){
    toast(e.message,'error');
  }finally{
    R.btnPostComment.disabled=false;
    R.btnPostComment.textContent='Poster';
  }
});

async function loadComments(page){
  S.commentsPage=page;
  R.commentsList.innerHTML='<div class="comments-empty">Chargement…</div>';
  R.commentsPagination.innerHTML='';
  try{
    const res=await fetch(`/api/comments?page=${page}&limit=30`);
    const data=await res.json();
    renderComments(data);
  }catch(e){
    R.commentsList.innerHTML=`<div class="comments-empty">Erreur: ${e.message}</div>`;
  }
}

function renderComments({items,total,page,pages}){
  if(!items||!items.length){
    R.commentsList.innerHTML='<div class="comments-empty">Aucun commentaire pour l\'instant. Sois le premier !</div>';
    R.commentsPagination.innerHTML='';
    return;
  }
  R.commentsList.innerHTML=items.map(c=>{
    const d=new Date(c.date);
    const dateStr=d.toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
    return`<div class="comment-item">
      <div class="comment-anon">Anonyme</div>
      <div class="comment-text">${esc(c.text)}</div>
      <div class="comment-date">${dateStr}</div>
    </div>`;
  }).join('');

  // Pagination
  if(pages<=1){R.commentsPagination.innerHTML=`<span class="page-info">${total} commentaire${total>1?'s':''}</span>`;return;}
  let pag=`<button class="page-btn" ${page<=1?'disabled':''} onclick="loadComments(${page-1})">←</button>`;
  const start=Math.max(1,page-2),end=Math.min(pages,page+2);
  if(start>1)pag+=`<button class="page-btn" onclick="loadComments(1)">1</button>${start>2?'<span class="page-info">…</span>':''}`;
  for(let i=start;i<=end;i++)pag+=`<button class="page-btn${i===page?' active':''}" onclick="loadComments(${i})">${i}</button>`;
  if(end<pages)pag+=`${end<pages-1?'<span class="page-info">…</span>':''}<button class="page-btn" onclick="loadComments(${pages})">${pages}</button>`;
  pag+=`<button class="page-btn" ${page>=pages?'disabled':''} onclick="loadComments(${page+1})">→</button>`;
  pag+=`<span class="page-info">${total} commentaire${total>1?'s':''}</span>`;
  R.commentsPagination.innerHTML=pag;
}

// ══════════════════════════════════════════════
// FILTRES
// ══════════════════════════════════════════════
function getFilters(){
  const get=name=>[...document.querySelectorAll(`input[name="${name}"]:checked`)].map(i=>i.value);
  const getRadio=name=>{const el=document.querySelector(`input[name="${name}"]:checked`);return el?el.value:null;};
  return{
    sexe:getRadio('f-sexe'),niveaux:get('f-niveau'),specs:get('f-spec'),
    hairs:get('f-hair'),textures:get('f-texture'),longueurs:get('f-longueur'),
    lunettes:getRadio('f-lun'),teints:get('f-teint'),yeux:get('f-yeux'),
    photo:getRadio('f-photo'),regimes:get('f-regime'),vcouleurs:get('f-vcouleur'),
    classe:R.filterClasse.value,
    ageMin:R.ageMin.value?parseInt(R.ageMin.value):null,
    ageMax:R.ageMax.value?parseInt(R.ageMax.value):null,
  };
}

function countActiveFilters(f){
  let n=0;
  if(f.sexe)n++;
  n+=f.niveaux.length+f.specs.length+f.hairs.length+f.textures.length+f.longueurs.length;
  if(f.lunettes)n++;
  n+=f.teints.length+f.yeux.length+f.vcouleurs.length+f.regimes.length;
  if(f.photo)n++;if(f.classe)n++;if(f.ageMin||f.ageMax)n++;
  return n;
}

const LABELS={
  F:'👧 Fille',M:'👦 Garçon',
  terminale:'Terminale',premiere:'1ère',seconde:'2nde',troisieme:'3ème',
  quatrieme:'4ème',cinquieme:'5ème',sixieme:'6ème',cp:'CP',ce1:'CE1',ce2:'CE2',cm1:'CM1',cm2:'CM2',
  multi:'Multi-âges',dnmade:'DNMADe',
  ga:'GA',gb:'GB',gta:'GTA',gtb:'GTB',gtc:'GTC',assp:'ASSP',std2a:'STD2A',st2s:'ST2S',stmg:'STMG',pro:'Pro',
  blond:'💛 Blond',chatain:'🟤 Châtain',brun:'🟫 Brun',noir:'⚫ Noir',roux:'🟠 Roux',gris:'⬜ Gris',sombre:'🌑 Sombre',
  boucle:'〰️ Bouclés',raide:'📏 Raides',ondule:'🌊 Ondulés',
  long:'↕️ Longs',milong:'↕️ Mi-longs',court:'✂️ Courts',rases:'⬆️ Rasés',
  oui:'👓 Lunettes',non:'🚫 Sans lunettes',peutetre:'❓ Lunettes?',
  peau_claire:'🏻 Claire',peau_doree:'🏼 Dorée',peau_olive:'🏽 Olive',peau_mat:'🏾 Mat',peau_noire:'🏿 Foncée',
  externe:'🚶 Externe',demi:'🍽️ Demi-pension',interne:'🏠 Interne',
};

function updateActiveBadges(){
  const f=getFilters();
  const container=R.activeFilters;
  container.innerHTML='';
  const add=(val,label,resetFn)=>{
    const b=document.createElement('span');b.className='active-badge';
    b.innerHTML=`${label} <button onclick="(${resetFn.toString()})()">✕</button>`;
    container.appendChild(b);
  };
  if(f.sexe)add(f.sexe,LABELS[f.sexe]||f.sexe,()=>{document.querySelectorAll('input[name="f-sexe"]').forEach(i=>i.checked=false);triggerSearch();});
  f.niveaux.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-niveau"][value="${v}"]`).checked=false;triggerSearch();}));
  f.specs.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-spec"][value="${v}"]`).checked=false;triggerSearch();}));
  f.hairs.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-hair"][value="${v}"]`).checked=false;triggerSearch();}));
  f.textures.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-texture"][value="${v}"]`).checked=false;triggerSearch();}));
  f.longueurs.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-longueur"][value="${v}"]`).checked=false;triggerSearch();}));
  if(f.lunettes)add(f.lunettes,LABELS[f.lunettes]||f.lunettes,()=>{document.querySelectorAll('input[name="f-lun"]').forEach(i=>i.checked=false);triggerSearch();});
  f.teints.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-teint"][value="${v}"]`).checked=false;triggerSearch();}));
  f.yeux.forEach(v=>add(v,'👁️ '+v,()=>{document.querySelector(`input[name="f-yeux"][value="${v}"]`).checked=false;triggerSearch();}));
  f.vcouleurs.forEach(v=>add(v,'👕 '+v,()=>{document.querySelector(`input[name="f-vcouleur"][value="${v}"]`).checked=false;triggerSearch();}));
  f.regimes.forEach(v=>add(v,LABELS[v]||v,()=>{document.querySelector(`input[name="f-regime"][value="${v}"]`).checked=false;triggerSearch();}));
  if(f.photo)add(f.photo,f.photo==='oui'?'📸 Avec photo':'📵 Sans photo',()=>{document.querySelectorAll('input[name="f-photo"]').forEach(i=>i.checked=false);triggerSearch();});
  if(f.classe)add(f.classe,'📋 '+f.classe,()=>{R.filterClasse.value='';triggerSearch();});
  if(f.ageMin||f.ageMax)add('age',`🎂 ${f.ageMin||'?'}-${f.ageMax||'?'}a`,()=>{R.ageMin.value='';R.ageMax.value='';triggerSearch();});
  const n=countActiveFilters(f);
  R.btnToggleFilters.textContent=n>0?`⚙️ (${n})`:'⚙️';
}

function applyFilters(persons,f){
  return persons.filter(p=>{
    if(f.sexe&&p.sexe&&p.sexe!==f.sexe)return false;
    if(f.niveaux.length&&!f.niveaux.includes(p.cn))return false;
    if(f.specs.length&&!f.specs.some(s=>p.cs&&(p.cs.includes(s)||s.includes(p.cs))))return false;
    if(f.hairs.length&&p.hcn&&!f.hairs.some(h=>{
      if(h===p.hcn)return true;
      const prox={blond:{chatain:true},chatain:{blond:true,brun:true},brun:{chatain:true,noir:true},noir:{brun:true},sombre:{noir:true,brun:true}};
      return prox[h]&&prox[h][p.hcn];
    }))return false;
    if(f.textures.length){const t=TrombiSearch.ra((p.ht||'')+' '+(p.hco||''));if(!f.textures.some(tx=>{if(tx==='boucle')return/boucl|frise|ondule/.test(t);if(tx==='raide')return/raide|lisse/.test(t);if(tx==='ondule')return/ondule/.test(t);return false;}))return false;}
    if(f.longueurs.length){const l=TrombiSearch.ra(p.hl||'');if(!f.longueurs.some(lg=>{if(lg==='long')return/long|epaule/.test(l);if(lg==='milong')return/mi-long|milong/.test(l);if(lg==='court')return/court/.test(l);if(lg==='rases')return/ras|tres court|pixie/.test(l);return false;}))return false;}
    if(f.lunettes==='oui'&&p.lun!==true&&p.lun!=='maybe')return false;
    if(f.lunettes==='non'&&p.lun!==false)return false;
    if(f.lunettes==='peutetre'&&p.lun!=='maybe')return false;
    if(f.teints.length&&p.teint_norm&&!f.teints.includes(p.teint_norm))return false;
    if(f.yeux.length){const yc=TrombiSearch.ra(p.yc||'');if(!f.yeux.some(y=>yc.includes(y)))return false;}
    if(f.photo==='oui'&&!p.img)return false;
    if(f.photo==='non'&&p.img)return false;
    if(f.regimes.length){const reg=TrombiSearch.ra(p.regime||'');if(!f.regimes.some(r=>{if(r==='externe')return reg.includes('extern');if(r==='demi')return reg.includes('demi')||reg.includes('pension');if(r==='interne')return reg.includes('intern');return false;}))return false;}
    if(f.vcouleurs.length){const vc=TrombiSearch.ra((p.vc||'')+' '+(p.vt||''));if(!f.vcouleurs.some(c=>vc.includes(c)))return false;}
    if(f.classe&&!TrombiSearch.ra(p.classe).includes(TrombiSearch.ra(f.classe)))return false;
    if(f.ageMin&&p.age&&p.age<f.ageMin)return false;
    if(f.ageMax&&p.age&&p.age>f.ageMax)return false;
    return true;
  });
}

// ── Toggle filtres ─────────────────────────────────────────────────
R.btnToggleFilters.addEventListener('click',()=>{
  S.filtersOpen=!S.filtersOpen;
  R.filtersPanel.classList.toggle('hidden',!S.filtersOpen);
  document.querySelector('.app-layout').classList.toggle('no-sidebar',!S.filtersOpen);
});

// ── Reset all ──────────────────────────────────────────────────────
R.btnResetAll.addEventListener('click',()=>{
  document.querySelectorAll('.filters-panel input').forEach(i=>i.checked=false);
  R.filterClasse.value='';R.ageMin.value='';R.ageMax.value='';
  updateActiveBadges();triggerSearch();
});

// ── Init data ──────────────────────────────────────────────────────
function initData(){
  if(!window.PERSONS_DATA){R.dataStatus.innerHTML='❌ data.js manquant';return;}
  const stats=TrombiSearch.getStats();
  R.dataStatus.innerHTML=`✅ <strong>${stats.total}</strong> élèves · ${stats.avecPhoto} photos`;
  R.dataStatus.className='data-status ok';
  stats.classes.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;R.filterClasse.appendChild(o);});
  buildClassNav(stats.classes);
}

// ── Class nav ──────────────────────────────────────────────────────
const NIVEAU_GROUPS={'terminale':'Terminale','premiere':'1ère','seconde':'2nde','troisieme':'3ème','quatrieme':'4ème','cinquieme':'5ème','sixieme':'6ème','cp':'CP','ce1':'CE1','ce2':'CE2','cm1':'CM1','cm2':'CM2','multi':'Multi-âges','dnmade':'DNMADe','autre':'Autre'};

function buildClassNav(classes){
  const grid=R.classNavGrid;grid.innerHTML='';
  const groups={};
  classes.forEach(c=>{
    let niv='autre';
    const cn=TrombiSearch.ra(c).replace(/\s+/g,'');
    if(cn.match(/^(tle|terminale)/))niv='terminale';
    else if(cn.match(/^(1ere|premiere)/))niv='premiere';
    else if(cn.match(/^(2nde|seconde)/))niv='seconde';
    else if(cn.match(/^3[abcdpm]/)||cn==='3pm')niv='troisieme';
    else if(cn.match(/^4[abcd]/))niv='quatrieme';
    else if(cn.match(/^5[abcd]/))niv='cinquieme';
    else if(cn.match(/^6[abcd]/))niv='sixieme';
    else if(cn.includes('preparatoire'))niv='cp';
    else if(cn.includes('elementaire1'))niv='ce1';
    else if(cn.includes('elementaire2'))niv='ce2';
    else if(cn.includes('moyen1'))niv='cm1';
    else if(cn.includes('moyen2'))niv='cm2';
    else if(cn.includes('multi'))niv='multi';
    else if(cn.includes('dnmade'))niv='dnmade';
    if(!groups[niv])groups[niv]={label:NIVEAU_GROUPS[niv]||niv,classes:[]};
    groups[niv].classes.push(c);
  });
  const order=['terminale','premiere','seconde','troisieme','quatrieme','cinquieme','sixieme','cp','ce1','ce2','cm1','cm2','multi','dnmade','autre'];
  order.forEach(niv=>{
    if(!groups[niv])return;
    const wrap=document.createElement('div');wrap.className='class-group';
    wrap.innerHTML=`<div class="class-group-title">${groups[niv].label}</div><div class="class-chips"></div>`;
    groups[niv].classes.forEach(c=>{
      const chip=document.createElement('button');chip.className='class-chip';
      const count=(window.PERSONS_DATA||[]).filter(p=>p.classe===c).length;
      chip.innerHTML=`<span class="chip-label">${c}</span><span class="chip-count">${count}</span>`;
      chip.addEventListener('click',()=>browseClassFn(c));
      wrap.querySelector('.class-chips').appendChild(chip);
    });
    grid.appendChild(wrap);
  });
}

function browseClassFn(classeName){
  S.browseMode=true;R.classNavSection.style.display='none';
  const results=TrombiSearch.browseClass(classeName);
  renderResults(results,classeName,null,true);
  R.btnBackBrowse.classList.remove('hidden');
  window.scrollTo({top:0,behavior:'smooth'});
}

R.btnBackBrowse&&R.btnBackBrowse.addEventListener('click',()=>{
  S.browseMode=false;R.classNavSection.style.display='';
  R.resultsGrid.innerHTML='';R.resultsHdr.classList.add('hidden');
  R.noResults.classList.add('hidden');R.btnBackBrowse.classList.add('hidden');
});

// ── Recherche ──────────────────────────────────────────────────────
R.btnSearch.addEventListener('click',doSearch);
R.searchInput.addEventListener('keydown',e=>{if(e.key==='Enter')doSearch();});
R.btnClear&&R.btnClear.addEventListener('click',()=>{
  R.searchInput.value='';
  R.resultsGrid.innerHTML='';R.resultsHdr.classList.add('hidden');R.noResults.classList.add('hidden');
  if(S.browseMode){S.browseMode=false;R.classNavSection.style.display='';R.btnBackBrowse.classList.add('hidden');}
  R.searchInput.focus();
});

document.querySelector('.filters-panel').addEventListener('change',()=>{updateActiveBadges();triggerSearch();});
R.filterClasse.addEventListener('change',()=>{updateActiveBadges();triggerSearch();});
R.ageMin.addEventListener('input',debounce(()=>{updateActiveBadges();triggerSearch();},500));
R.ageMax.addEventListener('input',debounce(()=>{updateActiveBadges();triggerSearch();},500));
R.sortSelect.addEventListener('change',()=>{if(S.lastResults&&S.lastResults.length)renderResults(S.lastResults,S.lastQuery,S.lastPQ,S.browseMode);});

function debounce(fn,ms){let t;return(...args)=>{clearTimeout(t);t=setTimeout(()=>fn(...args),ms);};}
function triggerSearch(){if(R.searchInput.value.trim()||countActiveFilters(getFilters())>0)doSearch();}

S.lastResults=[];S.lastQuery='';S.lastPQ=null;

function doSearch(){
  const query=R.searchInput.value.trim();
  const f=getFilters();
  const hasFilters=countActiveFilters(f)>0;
  if(!query&&!hasFilters)return;
  if(S.searching)return;
  S.searching=true;
  R.btnSearch.disabled=true;R.btnSearch.innerHTML='<span class="spin"></span>';
  R.resultsGrid.innerHTML='';R.noResults.classList.add('hidden');R.resultsHdr.classList.add('hidden');
  S.browseMode=false;R.classNavSection.style.display='none';R.btnBackBrowse.classList.add('hidden');
  try{
    let results,pq;
    if(query){
      const res=TrombiSearch.search(query,{});
      results=res.results;pq=res.parsedQuery;
      results=results.filter(r=>applyFilters([r],f).length>0);
    }else{
      results=applyFilters(window.PERSONS_DATA,f).map(p=>({
        id:p.id,nom:p.nom,prenom:p.prenom,
        nom_display:p.nom_display||p.nom,prenom_display:p.prenom_display||p.prenom,
        classe:p.classe,sexe:p.sexe,age:p.age,ddn:p.ddn,regime:p.regime,
        img:p.img,resume:p.resume,su:p.su,si:p.si,
        hcr:p.hcr,hl:p.hl,ht:p.ht,lun:p.lun,lunf:p.lunf,
        vt:p.vt,vc:p.vc,yc:p.yc,teint:p.teint,teint_norm:p.teint_norm,
        score:100,matched:[],partial:[],missed:[]
      }));
      pq=null;
    }
    S.lastResults=results;S.lastQuery=query||'Filtres';S.lastPQ=pq;
    renderResults(results,query||'Filtres',pq,false);
  }catch(e){toast('Erreur: '+e.message,'error');}
  S.searching=false;R.btnSearch.disabled=false;R.btnSearch.innerHTML='Rechercher';
}

function sortResults(results){
  const mode=R.sortSelect.value;
  const copy=[...results];
  if(mode==='nom')copy.sort((a,b)=>(a.nom_display||a.nom).localeCompare(b.nom_display||b.nom));
  else if(mode==='classe')copy.sort((a,b)=>(a.classe||'').localeCompare(b.classe||''));
  else if(mode==='age')copy.sort((a,b)=>(a.age||99)-(b.age||99));
  else copy.sort((a,b)=>b.score-a.score);
  return copy;
}

function renderResults(results,query,pq,isBrowse){
  R.resultsGrid.innerHTML='';
  if(!results.length){R.noResults.classList.remove('hidden');R.resultsHdr.classList.add('hidden');return;}
  R.noResults.classList.add('hidden');R.resultsHdr.classList.remove('hidden');
  const sorted=sortResults(results);
  const understood=[];
  if(pq){
    if(pq.sexe)understood.push(pq.sexe==='M'?'👦':'👧');
    if(pq.niveau)understood.push('🏫 '+pq.niveau);
    if(pq.spec)understood.push('📚 '+pq.spec);
    if(pq.hair)understood.push('💇 '+pq.hair);
    if(pq.teint)understood.push('🎨 '+pq.teint.replace('peau_',''));
    if(pq.wantsLunettes)understood.push('👓');
    if(pq.wantsCurly)understood.push('〰️');
  }
  R.resultsCount.textContent=`${results.length} résultat${results.length>1?'s':''}`;
  R.resultsQuery.innerHTML=`"${esc(query)}"${understood.length?` · <span class="understood">${understood.join(' ')}</span>`:''}`;
  sorted.forEach(p=>R.resultsGrid.appendChild(buildCard(p,isBrowse)));
}

function sc(s){return s>=65?'high':s>=35?'medium':'low';}

function buildCard(p,isBrowse){
  const div=document.createElement('div');div.className='result-card';
  const s=sc(p.score);
  const dn=p.nom_display||p.nom,dp=p.prenom_display||p.prenom;
  const imgHtml=p.img
    ?`<img class="card-photo" src="/images/${encodeURIComponent(p.img)}" alt="${esc(dn)}" loading="lazy" onerror="this.outerHTML='<div class=card-photo-ph>👤</div>'"/>`
    :`<div class="card-photo-ph">👤</div>`;
  const sexeTag=p.sexe==='F'?'<span class="tag sexe-f">👧</span>':p.sexe==='M'?'<span class="tag sexe-m">👦</span>':'';
  const lunTag=p.lun===true?'<span class="tag lun">👓</span>':'';
  const teintDot=p.teint_norm?`<span class="teint-dot teint-${p.teint_norm}"></span>`:'';
  const matchShort=isBrowse?'':(p.matched||[]).slice(0,2).join(' · ');
  div.innerHTML=`${imgHtml}<div class="card-body">
    <div class="card-name">${esc(dp)} <span class="card-nom">${esc(dn)}</span></div>
    <div class="card-tags"><span class="tag">${esc(p.classe||'—')}</span>${sexeTag}${lunTag}${teintDot}${p.age?`<span class="tag">${p.age}a</span>`:''}</div>
    ${matchShort?`<div class="card-matched">${esc(matchShort)}</div>`:''}
    ${isBrowse?'':`<div class="card-score-row"><div class="score-track"><div class="score-fill ${s}" style="width:${p.score}%"></div></div><span class="score-num ${s}">${p.score}%</span></div>`}
  </div>`;
  div.addEventListener('click',()=>openModal(p));
  return div;
}

// ── Modal ──────────────────────────────────────────────────────────
R.modalClose.addEventListener('click',closeModal);
R.modalOverlay.addEventListener('click',e=>{if(e.target===R.modalOverlay)closeModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeReadme();R.commentsOverlay.classList.add('hidden');}});
function openModal(p){R.modalContent.innerHTML=buildModal(p);R.modalOverlay.classList.remove('hidden');document.body.style.overflow='hidden';}
function closeModal(){R.modalOverlay.classList.add('hidden');document.body.style.overflow='';}

function buildModal(p){
  const s=sc(p.score),dn=p.nom_display||p.nom,dp=p.prenom_display||p.prenom;
  const imgHtml=p.img?`<img src="/images/${encodeURIComponent(p.img)}" style="width:100%;border-radius:8px;display:block;" onerror="this.outerHTML='<div style=font-size:4rem;text-align:center;padding:20px>👤</div>'"/>`:`<div style="font-size:4rem;text-align:center;padding:20px">👤</div>`;
  const tl={'peau_noire':'Peau foncée','peau_mat':'Peau mat','peau_olive':'Peau olive','peau_claire':'Peau claire','peau_doree':'Peau dorée'};
  const mH=(p.matched||[]).map(c=>`<div class="crit ok">✅ ${esc(c)}</div>`).join('');
  const pH=(p.partial||[]).map(c=>`<div class="crit partial">⚠️ ${esc(c)}</div>`).join('');
  const miH=(p.missed||[]).map(c=>`<div class="crit miss">❌ ${esc(c)}</div>`).join('');
  const sH=(p.su||[]).map(s=>`<li>${esc(s)}</li>`).join('');
  const siH=(p.si||[]).map(s=>`<li style="color:var(--warning)">${esc(s)}</li>`).join('');
  return`<div class="modal-head">
    <div class="modal-photo">${imgHtml}</div>
    <div class="modal-id">
      <div class="modal-name">${esc(dp)} <strong>${esc(dn)}</strong></div>
      <div class="modal-tags2">
        <span class="tag">${esc(p.classe||'—')}</span>
        ${p.sexe==='F'?'<span class="tag sexe-f">👧 Fille</span>':p.sexe==='M'?'<span class="tag sexe-m">👦 Garçon</span>':''}
        ${p.age?`<span class="tag">${p.age} ans</span>`:''}
        ${p.lun===true?'<span class="tag lun">👓 Lunettes</span>':''}
        ${p.teint_norm?`<span class="tag">${tl[p.teint_norm]||p.teint_norm}</span>`:''}
        ${p.regime?`<span class="tag sm">${esc(p.regime)}</span>`:''}
      </div>
      <div class="modal-score-big ${s}">${p.score}%</div>
      <div style="font-size:.75rem;color:var(--text-3)">score de correspondance</div>
    </div>
  </div>
  <div class="modal-body">
    ${mH||pH||miH?`<div class="msec"><div class="msec-title">🔎 Critères</div><div class="crit-list">${mH}${pH}${miH}</div></div>`:''}
    ${p.resume?`<div class="msec"><div class="msec-title">👁️ Description</div><div class="modal-resume">${esc(p.resume)}</div></div>`:''}
    ${sH?`<div class="msec"><div class="msec-title">⭐ Signes distinctifs</div><ul class="signes-list">${sH}</ul>${siH?`<ul class="signes-list">${siH}</ul>`:''}</div>`:''}
    <div class="msec"><div class="msec-title">🧬 Données</div>
      <div class="detail-grid">
        ${di('Cheveux',(p.hcr||'—')+(p.hl?' · '+p.hl:'')+(p.ht?' · '+p.ht:''))}
        ${di('Lunettes',p.lun===true?`Oui (${p.lunf?'fiable':'incertain'})`:p.lun===false?'Non':'?')}
        ${di('Vêtements',(p.vt||'—')+(p.vc?' — '+p.vc:''))}
        ${di('Yeux',p.yc||'—')}
        ${p.teint?di('Teint',p.teint):''}
        ${p.ddn?di('Naissance',p.ddn):''}
        ${p.regime?di('Régime',p.regime):''}
      </div>
    </div>
  </div>`;
}

function di(k,v){return`<div class="detail-item"><div class="detail-k">${esc(k)}</div><div class="detail-v">${esc(v)}</div></div>`;}
function esc(s){return(s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}

initData();
updateActiveBadges();
