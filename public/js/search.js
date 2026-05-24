'use strict';
// ─────────────────────────────────────────────────────────────────────────────
// search.js v3 — teint, multi-prénoms, navigation classe, précision maximale
// ─────────────────────────────────────────────────────────────────────────────

function ra(s){return(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}

const TYPOS={'cheuveux':'cheveux','chveux':'cheveux','blondes':'blond','blonde':'blond','chatains':'chatain','chataigne':'chatain','premere':'premiere','1ere':'premiere','1re':'premiere','termianle':'terminale','treminal':'terminale','troiseme':'troisieme','quatrieme':'quatrieme','cinquieme':'cinquieme','sixieme':'sixieme','secondes':'seconde','2eme':'seconde','2nde':'seconde','filles':'fille','garcons':'garcon','garçon':'garcon','garçons':'garcon','bouclees':'boucle','lunete':'lunettes','lunet':'lunettes','metisse':'metis','metice':'metis','peau noire':'peau_noire','peau sombre':'peau_mat','peau claire':'peau_claire','peau mate':'peau_olive','peau mat':'peau_olive','noir de peau':'peau_noire'};
function fixTypos(s){let t=ra(s);for(const[b,g]of Object.entries(TYPOS))t=t.replace(new RegExp('\\b'+b.replace(/[-]/g,'[-]')+'\\b','g'),g);return t;}

const NIVEAU_ALIASES={'terminale':['terminale','tle','term','terminal','bac'],'premiere':['premiere','1ere','1re','1g','premiere generale','premiere pro','1ere ga','1ere gb','premiere ga','premiere gb'],'seconde':['seconde','2nde','2e','second'],'troisieme':['troisieme','3eme','3e','3a','3b','3c','3d','3pm'],'quatrieme':['quatrieme','4eme','4e','4a','4b','4c','4d'],'cinquieme':['cinquieme','5eme','5e','5a','5b','5c','5d'],'sixieme':['sixieme','6eme','6e','6a','6b','6c','6d'],'cp':['cp','cours preparatoire','preparatoire'],'ce1':['ce1','cours elementaire 1'],'ce2':['ce2','cours elementaire 2'],'cm1':['cm1','cours moyen 1'],'cm2':['cm2','cours moyen 2'],'multi':['multi','multi-ages','multiages','classe multi'],'dnmade':['dnmade','design'],'college':['college'],'lycee':['lycee'],'primaire':['primaire','elementaire']};
const SPEC_ALIASES={'ga':['ga','gestion administration','premiere ga','terminale ga','1ere ga','tle ga'],'gb':['gb','premiere gb','terminale gb','1ere gb','tle gb'],'gta':['gta','2nde gta','seconde gta'],'gtb':['gtb','2nde gtb','seconde gtb'],'gtc':['gtc','2nde gtc','seconde gtc'],'assp':['assp','assp-mv'],'std2a':['std2a','design'],'st2s':['st2s','st2s-stmg'],'stmg':['stmg'],'pro':['pro cv','bac pro']};
const HAIR_ALIASES={'blond':['blond','blonde','blonds','blondes','blond clair','blond fonce','blond dore','blond venitien','blond roux','dore','golden'],'chatain':['chatain','chataigne','chatain clair','chatain fonce','noisette','brun clair'],'brun':['brun','brune','brun fonce','brun tres fonce','marron fonce','brun sombre'],'noir':['noir','noire','tres sombre','presque noir','ebene'],'roux':['roux','rousse','roux clair','carotte','cuivre','auburn','rouquin'],'gris':['gris','grise','blanc','blanche','sel']};
const TEINT_ALIASES={'peau_noire':['noir','noire','ebene','tres sombre','tres fonce','peau noire','peau sombre','personne noire','peau_noire','black'],'peau_mat':['mat','mate','mats','mates','brun','brune','caramel','chocolat','sombre','marron','fonce','hale','basane','arabe','rebeu'],'peau_olive':['olive','mediterr','metis','metisse','peau olive'],'peau_claire':['clair','claire','pale','blanc','blanche','rose','peau claire'],'peau_doree':['dore','doree','bronze','hale']};
const HAIR_PROX={'blond':{'chatain':0.45,'roux':0.3,'chatain_clair':0.55},'chatain':{'blond':0.45,'brun':0.45,'roux':0.2,'chatain_clair':0.85,'chatain_fonce':0.85},'brun':{'chatain':0.45,'noir':0.3,'chatain_fonce':0.65},'noir':{'brun':0.3,'chatain':0.1},'roux':{'blond':0.3,'chatain':0.2},'chatain_clair':{'chatain':0.85,'blond':0.55},'chatain_fonce':{'chatain':0.85,'brun':0.65}};
function hairProx(a,b){if(!a||!b)return 0;if(a===b||a.startsWith(b)||b.startsWith(a))return 1;return(HAIR_PROX[a]&&HAIR_PROX[a][b])||(HAIR_PROX[b]&&HAIR_PROX[b][a])||0;}

function detectHair(q){for(const[c,al]of Object.entries(HAIR_ALIASES))for(const a of al)if(q.includes(a))return c;return null;}
function detectNiveau(q){for(const[n,al]of Object.entries(NIVEAU_ALIASES))for(const a of al)if(q.includes(a))return n;return null;}
function detectSpec(q){for(const[s,al]of Object.entries(SPEC_ALIASES))for(const a of al)if(q.includes(a))return s;return null;}
function detectSexe(q){const f=['fille','femme','feminine','elle ','une ','la '],m=['garcon','homme','masculin','gars','mec','il ','un ','le '];for(const w of m)if(q.includes(w))return 'M';for(const w of f)if(q.includes(w))return 'F';return null;}
function detectTeint(q){for(const[c,al]of Object.entries(TEINT_ALIASES))for(const a of al)if(q.includes(a))return c;return null;}

function parseQuery(raw){
  const norm=fixTypos(raw);
  return{raw,norm,sexe:detectSexe(norm),niveau:detectNiveau(norm),spec:detectSpec(norm),hair:detectHair(norm),teint:detectTeint(norm),
    wantsLunettes:norm.includes('lunette')||norm.includes('loupe'),wantsSansLun:norm.includes('sans lunette'),
    wantsCurly:norm.includes('boucl')||norm.includes('frise')||norm.includes('ondule'),
    wantsStraight:norm.includes('raide')||norm.includes('lisse'),
    wantsLong:/\blong(s|ue|ues)?\b/.test(norm),wantsShort:/\bcourt(s|e|es)?\b/.test(norm)||norm.includes('tres court'),
    wantsVetement:norm.match(/\b(pull|sweat|veste|chemise|tshirt|hoodie|manteau|jean|robe|gilet|blouson)\b/),
    vetementMot:(norm.match(/\b(pull|sweat|veste|chemise|tshirt|hoodie|manteau|jean|robe|gilet|blouson)\b/)||[])[0],
    couleurVet:(norm.match(/\b(noir|blanc|rouge|bleu|vert|gris|jaune|rose|violet|orange|beige|marron)\b/)||[])[0],
    keywords:norm.split(/\s+/).filter(w=>w.length>2)};
}

const W={sexe:22,niveau:28,spec:10,hair:18,teint:12,lunettes:12,description:8};

function fuzzyMatch(a,b){if(!a||!b)return false;if(a===b)return true;if(a.includes(b)||b.includes(a))return true;if(Math.abs(a.length-b.length)>2)return false;let d=0;const len=Math.min(a.length,b.length);for(let i=0;i<len;i++){if(a[i]!==b[i])d++;if(d>2)return false;}return true;}

function scoreOne(p,pq){
  let score=0;const matched=[],partial=[],missed=[];
  
  if(pq.sexe){if(p.sexe===pq.sexe){score+=W.sexe;matched.push(pq.sexe==='M'?'Garçon ✓':'Fille ✓');}else if(!p.sexe){score+=W.sexe*0.2;partial.push('Sexe inconnu');}else{score-=18;missed.push(pq.sexe==='M'?'Pas garçon ✗':'Pas fille ✗');}}
  
  if(pq.niveau){const pn=p.cn;if(pn===pq.niveau){score+=W.niveau;matched.push(p.classe+' ✓');}else if((pq.niveau==='college'&&['troisieme','quatrieme','cinquieme','sixieme'].includes(pn))||(pq.niveau==='lycee'&&['terminale','premiere','seconde'].includes(pn))||(pq.niveau==='primaire'&&['cp','ce1','ce2','cm1','cm2','multi'].includes(pn))){score+=W.niveau*0.6;partial.push(p.classe+' (approx)');}else{score-=12;missed.push(p.classe+' ✗');}}
  
  if(pq.spec){if(p.cs&&(p.cs.includes(pq.spec)||pq.spec.includes(p.cs))){score+=W.spec;matched.push('Spécialité ✓');}else partial.push('Spécialité ?');}
  
  if(pq.hair){const pr1=hairProx(pq.hair,p.hcn),pr2=hairProx(pq.hair,p.hcan),bp=Math.max(pr1,pr2),unc=p.hf&&(p.hf.includes('faible')||p.hf.includes('incertain'));if(bp>=0.95){score+=W.hair*(unc?0.8:1);matched.push('Cheveux '+pq.hair+' ✓');}else if(bp>=0.4){score+=W.hair*bp*(unc?0.65:0.85);partial.push('~Cheveux '+pq.hair);}else missed.push('Cheveux ✗ ('+p.hcr+')');}
  if(pq.wantsCurly){if(ra((p.ht||'')+' '+(p.hco||'')).match(/boucl|ondule|frise/)){score+=5;matched.push('Bouclés ✓');}else missed.push('Bouclés non confirmés');}
  if(pq.wantsStraight&&ra(p.ht||'').match(/raide|lisse|plat/)){score+=4;matched.push('Raides ✓');}
  if(pq.wantsLong&&ra(p.hl||'').match(/long|epaule|mi-long/)){score+=4;matched.push('Longs ✓');}
  if(pq.wantsShort&&ra(p.hl||'').match(/court|tres court|pixie|ras/)){score+=4;matched.push('Courts ✓');}
  
  if(pq.teint){const pt=p.teint_norm||'';if(pt===pq.teint){score+=W.teint;matched.push('Teint ✓');}else if(pt){score+=W.teint*0.3;partial.push('Teint ~');}else partial.push('Teint: inconnu');}
  
  if(pq.wantsLunettes&&!pq.wantsSansLun){if(p.lun===true){score+=W.lunettes*(p.lunf?1:0.75);matched.push('Lunettes ✓');}else if(p.lun==='maybe'){score+=W.lunettes*0.45;partial.push('Lunettes peut-être');}else if(p.lun===false){score-=5;missed.push('Pas de lunettes ✗');}else{score+=W.lunettes*0.2;partial.push('Lunettes: inconnu');}}
  if(pq.wantsSansLun){if(p.lun===false){score+=W.lunettes;matched.push('Sans lunettes ✓');}else if(p.lun===true){score-=5;missed.push('Porte lunettes ✗');}}
  
  if(pq.wantsVetement){const vt=ra((p.vt||'')+' '+(p.vc||''));if(pq.vetementMot&&vt.includes(pq.vetementMot)){score+=6;matched.push(pq.vetementMot+' ✓');}if(pq.couleurVet&&vt.includes(pq.couleurVet)){score+=4;matched.push('Couleur '+pq.couleurVet+' ✓');}}
  
  {const desc=p.st,stop=new Set(['avec','sans','dans','pour','les','des','une','qui','que','est','par','sur','son','ses','pas','plus','tres','bien','mais','tout','elle','lui','leur']),struct=new Set([...Object.values(NIVEAU_ALIASES).flat(),...Object.values(HAIR_ALIASES).flat(),'fille','garcon','homme','femme','lunette','lunettes','boucle','raide','long','court','noir','blanc','brun','blond','roux']);const kws=pq.keywords.filter(k=>k.length>3&&!stop.has(k)&&!struct.has(k));if(kws.length>0){const found=kws.filter(k=>desc.includes(k)).length;score+=(found/kws.length)*W.description;}else score+=W.description*0.3;}
  
  // Recherche nom/prénom multi-token (supporte doubles prénoms comme "Nayla Selma")
  {
    const nomN=ra(p.nom||'').replace(/-/g,'');
    const nomD=ra(p.nom_display||p.nom||'').replace(/-/g,'');
    // ALL tokens from prenom (json + display) for multi-firstname support
    const prenomToks=[...ra(p.prenom||'').split(/[\s-]+/),...ra(p.prenom_display||p.prenom||'').split(/[\s-]+/)].filter(t=>t.length>=2);
    const q=pq.norm.replace(/-/g,'');
    const exactN=q.includes(nomN)||q.includes(nomD);
    const exactP=prenomToks.some(t=>t.length>=3&&q.includes(t));
    if(exactN&&exactP){score+=20;matched.push('Nom+Prénom ✓');}
    else if(exactN){score+=12;matched.push('Nom ✓');}
    else if(exactP){score+=10;matched.push('Prénom ✓');}
    else{for(const w of pq.keywords)if(w.length>=3&&(fuzzyMatch(w,nomN)||fuzzyMatch(w,nomD)||prenomToks.some(t=>fuzzyMatch(w,t)))){score+=8;partial.push('Nom approx ~');break;}}
  }
  
  return{score:Math.round(Math.max(0,Math.min(100,score))),matched,partial,missed};
}

function search(rawQuery,filters={}){
  if(!window.PERSONS_DATA?.length)return{results:[],error:'Données non chargées.'};
  const pq=parseQuery(rawQuery);
  let persons=window.PERSONS_DATA;
  if(filters.sexe)persons=persons.filter(p=>!p.sexe||p.sexe===filters.sexe);
  if(filters.classe)persons=persons.filter(p=>ra(p.classe).includes(ra(filters.classe)));
  if(filters.lunettes!==undefined&&filters.lunettes!==''){const want=filters.lunettes==='true'||filters.lunettes===true;persons=persons.filter(p=>p.lun===null||p.lun===undefined||p.lun==='maybe'||p.lun===want);}
  const hasCriteria=pq.sexe||pq.niveau||pq.hair||pq.teint||pq.wantsLunettes||pq.wantsSansLun||pq.spec;
  const minScore=hasCriteria?5:18;
  const results=persons.map(p=>{const s=scoreOne(p,pq);return{...s,p};}).filter(r=>r.score>=minScore).sort((a,b)=>b.score-a.score).slice(0,120).map(r=>({id:r.p.id,nom:r.p.nom,prenom:r.p.prenom,nom_display:r.p.nom_display||r.p.nom,prenom_display:r.p.prenom_display||r.p.prenom,classe:r.p.classe,sexe:r.p.sexe,age:r.p.age,ddn:r.p.ddn,regime:r.p.regime,img:r.p.img,resume:r.p.resume,su:r.p.su,si:r.p.si,hcr:r.p.hcr,hl:r.p.hl,ht:r.p.ht,lun:r.p.lun,lunf:r.p.lunf,vt:r.p.vt,vc:r.p.vc,yc:r.p.yc,teint:r.p.teint,teint_norm:r.p.teint_norm,conf:r.p.conf,score:r.score,matched:r.matched,partial:r.partial,missed:r.missed}));
  return{results,total:results.length,parsedQuery:pq};
}

function browseClass(classeName){
  if(!window.PERSONS_DATA?.length)return[];
  const cn=ra(classeName);
  return window.PERSONS_DATA.filter(p=>ra(p.classe).includes(cn)||ra(p.classe)===cn).map(p=>({id:p.id,nom:p.nom,prenom:p.prenom,nom_display:p.nom_display||p.nom,prenom_display:p.prenom_display||p.prenom,classe:p.classe,sexe:p.sexe,age:p.age,img:p.img,resume:p.resume,su:p.su,lun:p.lun,hcr:p.hcr,hl:p.hl,vt:p.vt,vc:p.vc,teint:p.teint,score:100,matched:['Classe '+classeName],partial:[],missed:[]})).sort((a,b)=>(a.nom_display||a.nom).localeCompare(b.nom_display||b.nom));
}

function getStats(){if(!window.PERSONS_DATA)return{};const p=window.PERSONS_DATA;return{total:p.length,filles:p.filter(x=>x.sexe==='F').length,garcons:p.filter(x=>x.sexe==='M').length,avecPhoto:p.filter(x=>x.img).length,avecLunettes:p.filter(x=>x.lun===true).length,classes:[...new Set(p.map(x=>x.classe).filter(Boolean))].sort()};}

window.TrombiSearch={search,parseQuery,ra,browseClass,getStats};
