import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {content} from './seo-content.mjs';
import {PROFILES} from '../public/ship-profiles.js';
import {ARENA_CAPACITY} from '../public/sim.js';
import {guideFleet} from '../public/guide/guide.js';
function buildCatalog(data,profiles,stats,caps){
 const displayDate=(date,lang)=>new Intl.DateTimeFormat(lang==="it"?"it-IT":"en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
 const origin="https://starfront-arena.pages.dev",out={},routes=[],core=["/","/it/","/en/","/guide/","/roadmap/","/privacy","/it/guide/"];
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll('"',"&quot;"), url=(lang,cat,slug="")=>`/${lang}/${cat}/${slug?slug+"/":""}`;

 const art={
  "open-space": {
    "src": "/assets/screenshots/maps/open-space.webp",
    "w": 1109,
    "h": 740,
    "alt": [
      "Astronave in volo tra Giove, Saturno e asteroidi in Open Space",
      "Starship flying among Jupiter, Saturn and asteroids in Open Space"
    ]
  },
  "leviathan": {
    "src": "/assets/screenshots/maps/leviathan.webp",
    "w": 1935,
    "h": 1049,
    "alt": [
      "Combattimento nella cupola panoramica di Leviathan con vista sulla Terra",
      "Combat inside Leviathan's observation dome overlooking Earth"
    ]
  },
  "neon-ruins": {
    "src": "/assets/screenshots/maps/neon-ruins.webp",
    "w": 1341,
    "h": 707,
    "alt": [
      "Astronave tra i grattacieli notturni di Neon Ruins",
      "Starship among the nighttime skyscrapers of Neon Ruins"
    ]
  },
  "fiordo-boreale": {
    "src": "/assets/screenshots/maps/fiordo-boreale.webp",
    "w": 1261,
    "h": 673,
    "alt": [
      "Astronave sopra il ponte sospeso e le montagne innevate di Fiordo Boreale",
      "Starship above the suspension bridge and snowy mountains of Fiordo Boreale"
    ]
  },
  "selva-del-sole": {
    "src": "/assets/screenshots/maps/selva-del-sole.webp",
    "w": 1249,
    "h": 670,
    "alt": [
      "Astronave sopra il tempio e la foresta tropicale di Selva del Sole",
      "Starship above the temple and tropical forest of Selva del Sole"
    ]
  },
  "sun-of-khemet": {
    "src": "/assets/screenshots/maps/sun-of-khemet.webp",
    "w": 1304,
    "h": 787,
    "alt": [
      "Astronave sopra il Nilo, i templi e le piramidi di Sun of Khemet",
      "Starship above the Nile, temples and pyramids of Sun of Khemet"
    ]
  }
};

 const accents={viper:"#75e9d9",raven:"#f4ad70",raptor:"#ff687f",falcon:"#e8c473",renegade:"#ff7b82",sentinel:"#8dc9ff",titan:"#b7d29a",turtle:"#91e1d5","open-space":"#a5baf5",leviathan:"#8ac9f4","neon-ruins":"#ec8eaa","fiordo-boreale":"#8cddf4","selva-del-sole":"#9dd6ac","sun-of-khemet":"#e6be83"};
 const shapes={
 viper:[24,63,38,95,12,22,10],raven:[33,74,52,84,20,27,15],raptor:[38,67,48,92,18,32,14],falcon:[23,71,34,88,10,26,10],renegade:[37,80,54,93,19,32,15],sentinel:[45,75,63,90,25,34,17],titan:[51,91,74,96,26,38,20],turtle:[65,108,88,103,34,43,26]};
 function schematic(slug){
  const [nose,span,shoulder,tail,pod,engine,core]=shapes[slug],accent=accents[slug],mirror=d=>d;
  const half="M180 31 L"+(180+core)+" 64 "+(180+nose)+" 100 "+(180+span)+" "+tail+" "+(180+span+5)+" 135 "+(180+shoulder)+" 149 "+(180+engine)+" 140 "+(180+core)+" 161 L180 149 Z";
  const wing="M"+(180+core)+" 79 L"+(180+shoulder)+" 103 "+(180+span-8)+" 131 "+(180+engine)+" 125 Z";
  const pods=[-1,1].map(s=>{const x=180+s*(engine+5);return '<rect x="'+(x-pod/2)+'" y="106" width="'+pod+'" height="45" rx="3" fill="#192d3e" stroke="'+accent+'" stroke-opacity=".65"/><path d="M'+(x-pod/2+3)+' 143 H'+(x+pod/2-3)+'" stroke="'+accent+'" stroke-width="3"/>';}).join("");
  return '<svg class="ship-schematic" viewBox="0 0 360 190" aria-hidden="true"><g fill="none" stroke="#7198ad" stroke-opacity=".32"><circle cx="180" cy="95" r="77"/><circle cx="180" cy="95" r="55" stroke-dasharray="3 7"/><path d="M180 7V183M55 95H305M180 14h12m-12 162h12M74 95v9m212-9v9"/></g><g stroke="'+accent+'" stroke-width="1.1" stroke-linejoin="round"><path d="'+half+'" fill="#244052"/><path d="'+half+'" transform="translate(360 0) scale(-1 1)" fill="#244052"/><path d="'+wing+'" fill="#142535"/><path d="'+wing+'" transform="translate(360 0) scale(-1 1)" fill="#142535"/>'+pods+'<path d="M180 26 L'+(180+core)+' 67 '+(180+core)+' 135 180 158 '+(180-core)+' 135 '+(180-core)+' 67Z" fill="#42596a"/><path d="M180 46 L'+(180+core*.52)+' 78 180 96 '+(180-core*.52)+' 78Z" fill="#8de5fa" fill-opacity=".72"/><path d="M'+(180-core*.7)+' 112H'+(180+core*.7)+' M180 96V150" fill="none" stroke="#0a1823"/></g><g stroke="'+accent+'" stroke-width="2" fill="none"><path d="M'+(180-engine)+' 155v9M'+(180+engine)+' 155v9"/></g></svg>';
 }
 function visual(cat,slug,lang,hero=false){
  const i=lang==="it"?0:1,accent=accents[slug]||"#83deed";
  if(cat==="ships"&&shapes[slug])return '<div class="catalog-visual ship-visual" style="--local-accent:'+accent+'">'+schematic(slug)+'<span class="visual-caption">'+(i===0?"SCHEMA ILLUSTRATIVO":"ILLUSTRATIVE SCHEMATIC")+'</span></div>';
  if(cat==="maps"&&art[slug]){const a=art[slug];return '<div class="catalog-visual map-visual map-screenshot" style="--local-accent:'+accent+'"><img src="'+a.src+'" width="'+a.w+'" height="'+a.h+'" alt="'+esc(a.alt[i])+'" '+(hero?'fetchpriority="high"':'loading="lazy"')+' decoding="async"></div>';}
  const labels={ships:"FLEET",maps:"SECTORS",modes:"OPERATIONS",devlog:"SIGNAL"};
  const motifs={ "free-for-all":"M180 28V152M118 90H242M146 56L214 124M214 56L146 124","team-deathmatch":"M125 48l-24 42 24 42h40l24-42-24-42z M195 48l-24 42 24 42h40l24-42-24-42z","practice":"M120 45H240V135H120Z M140 115L165 86 184 102 220 65","tutorial":"M130 38H230V142H130Z M150 65H210M150 88H210M150 111H190","free-flight":"M110 112Q180 17 250 112M180 44V145M152 117L180 145 208 117","overdrive":"M115 122L164 48 164 93 214 48 214 93 245 48","devlog":"M112 125V55H248V125Z M130 77H230M130 99H205"};
  const d=motifs[slug]||motifs[cat]||"M125 90H235M180 35V145M141 51L219 129M219 51L141 129";
  return '<div class="catalog-visual signal-visual"><svg viewBox="0 0 360 180" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="180" cy="90" r="70" opacity=".35"/><circle cx="180" cy="90" r="53" stroke-dasharray="4 8" opacity=".48"/><path d="'+d+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 25H105M76 25V55M284 25H255M284 25V55M76 155H105M76 155V125M284 155H255M284 155V125" opacity=".6"/></g></svg><span class="visual-caption">'+labels[cat]+' / STARFRONT</span></div>';
 }
 function radar(s,lang){
  const i=lang==="it"?0:1,fields=[["speed","Velocità","Speed"],["turn","Agilità","Agility"],["shield","Scudo","Shield"],["hp","Scafo","Hull"],["missileDamage","Missili","Missiles"],["dps","DPS laser","Laser DPS"]];
  const pt=(j,r)=>[150+Math.sin(j*Math.PI/3)*r,120-Math.cos(j*Math.PI/3)*r].map(v=>v.toFixed(2)).join(",");
  const poly=r=>fields.map((_,j)=>pt(j,r)).join(" ");
  const ratios=fields.map(([k])=>s[k]/Math.max(...Object.values(stats).map(x=>x[k])));
  const chart='<svg viewBox="0 0 300 240" class="catalog-radar" aria-hidden="true"><g fill="none" stroke="#47687e">'+[20,40,60,80].map(r=>'<polygon points="'+poly(r)+'" opacity=".65"/>').join("")+fields.map((_,j)=>'<path d="M150,120 L'+pt(j,80)+'" opacity=".6"/>').join("")+'</g><polygon points="'+ratios.map((v,j)=>pt(j,v*80)).join(" ")+'" fill="#83deed" fill-opacity=".2" stroke="#83deed" stroke-width="2"/>'+fields.map((f,j)=>{const [x,y]=pt(j,102).split(",");return '<text x="'+x+'" y="'+(+y+4)+'" text-anchor="middle" fill="#c6d9e7" font-size="10">'+esc(f[i+1])+'</text>';}).join("")+'</svg>';
  return '<div class="radar-panel"><div><p class="eyebrow">'+(i===0?"PROFILO RELATIVO":"RELATIVE PROFILE")+'</p><h3>'+ (i===0?"Prestazioni nella flotta":"Fleet performance")+'</h3><p>'+(i===0?"Il grafico confronta sei valori base con il massimo attuale della flotta. Non è un voto complessivo.":"The chart compares six base values with the current fleet maximum. It is not an overall rating.")+'</p></div>'+chart+'</div>';
 }

 const categories={ships:["Astronavi","Starships"],maps:["Mappe","Arenas"],modes:["Modalità","Game modes"],devlog:["Devlog","Devlog"]};
 const catIntro={ships:["Scopri le otto astronavi giocabili, dalle unità leggere alle cannoniere pesanti. Confronta caratteristiche, abilità e consigli di pilotaggio.","Explore eight playable starships, from light interceptors to heavy gunships. Compare their characteristics, abilities and flight tips."],maps:["Esplora le sei ambientazioni di Starfront Arena: spazio aperto, interni della nave madre, città, ghiaccio, giungla e deserto.","Explore six Starfront Arena battlefields: open space, mothership interiors, city ruins, ice, jungle and desert."],modes:["Combatti online, allenati contro l'IA o esplora liberamente. Scopri come funzionano tutte le modalità e la variante OVERDRIVE.","Fight online, train against AI or explore freely. Discover all game modes and the OVERDRIVE modifier."],devlog:["Note di sviluppo ufficiali di Starfront Arena: aggiornamenti del codice, bilanciamento e miglioramenti grafici. La pubblicazione delle build e il playtest possono seguire in un secondo momento.","Official Starfront Arena development notes: code updates, balancing and visual improvements. Build deployment and playtesting may follow later."]};
 const getName=(cat,row,i)=>cat==="ships"?stats[row[1]].name:cat==="maps"?row[2]:cat==="modes"?row[1]:row[1][i];
 const dataFor=cat=>cat==="devlog"?data.posts:data[cat];
 const anchor=(href,label)=>`<a href="${esc(href)}">${esc(label)}</a>`;
 function linkCards(lang,cat,slugs){const i=lang==="it"?0:1;return `<div class="grid">${dataFor(cat).filter(row=>!slugs||slugs.includes(row[0])).map(row=>{const desc=cat==="ships"?row[2][i]:cat==="maps"?row[3][i]:cat==="modes"?row[2][i]:row[2];return `<article class="panel catalog-card">${visual(cat,row[0],lang)}<div class="card-copy">${cat==="devlog"?`<time class="eyebrow" datetime="${row[2]}">${displayDate(row[2],lang)}</time>`:""}<h3>${anchor(url(lang,cat,row[0]),getName(cat,row,i))}</h3><p>${esc(cat==="devlog"?row[4][i]:desc)}</p><a class="detail-link" href="${url(lang,cat,row[0])}">${i===0?"Esplora →":"Explore →"}</a></div></article>`;}).join("")}</div>`;}
 function page(lang,cat,slug,name,subtitle,desc,body,article=null){
  const i=lang==="it"?0:1,other=i===0?"en":"it",path=url(lang,cat,slug),canonical=origin+path,title=`${name} – ${subtitle} | Starfront Arena`,guide=lang==="it"?"/it/guide/":"/guide/";
  const crumbs=[{"@type":"ListItem",position:1,name:"Starfront Arena",item:origin+`/${lang}/`},{"@type":"ListItem",position:2,name:categories[cat][i],item:origin+url(lang,cat)}];if(slug)crumbs.push({"@type":"ListItem",position:3,name,item:canonical});
  const schema={"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":canonical+"#page",url:canonical,name:title,description:desc,inLanguage:lang,isPartOf:{"@id":origin+"/#website"},about:{"@type":"VideoGame","@id":origin+"/#game",name:"Starfront Arena",url:origin+"/"}},{"@type":"BreadcrumbList",itemListElement:crumbs}]};
  if(article)schema["@graph"].push({"@type":"BlogPosting",headline:name,description:desc,datePublished:article[6]??article[2],inLanguage:lang,mainEntityOfPage:canonical,author:{"@type":"Person",name:"Gabriele Viola",url:"https://www.gabrieleviola.it/"},publisher:{"@type":"Person",name:"Gabriele Viola"},image:origin+"/starfront-logo.png"});
  const mapImage=cat==="maps"&&art[slug]?art[slug]:null;
  const socialImage=mapImage?origin+mapImage.src:origin+"/starfront-logo.png";
  const cssVersion=mapImage||body.includes('class="catalog-visual map-visual map-screenshot"')?"catalog3":"catalog2";
  const nav=Object.entries(categories).map(([k,v])=>anchor(url(lang,k),v[i])).join("");
  const html=`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#060b14"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="it" href="${origin+url("it",cat,slug)}"><link rel="alternate" hreflang="en" href="${origin+url("en",cat,slug)}"><link rel="alternate" hreflang="x-default" href="${origin+url("en",cat,slug)}"><meta property="og:type" content="${article?"article":"website"}"><meta property="og:site_name" content="Starfront Arena"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="${i===0?"it_IT":"en_US"}"><meta property="og:image" content="${socialImage}">${mapImage?`<meta property="og:image:alt" content="${esc(mapImage.alt[i])}"><meta property="og:image:width" content="${mapImage.w}"><meta property="og:image:height" content="${mapImage.h}">`:""}<meta name="twitter:card" content="${mapImage?"summary_large_image":"summary"}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${socialImage}"><link rel="icon" href="/starfront-logo.png" type="image/png"><link rel="stylesheet" href="/discover.css?v=${cssVersion}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<","\\u003c")}</script></head>
<body class="catalog-page catalog-${cat}" style="--page-accent:${accents[slug]||"#83deed"}"><header><a class="brand" href="/${lang}/"><img src="/starfront-logo.png" alt="" width="42" height="42">STARFRONT ARENA</a><nav aria-label="${i===0?"Navigazione":"Navigation"}">${nav}${anchor(guide,i===0?"Guida":"Guide")}<a href="${url(other,cat,slug)}" hreflang="${other}" lang="${other}">${i===0?"English":"Italiano"}</a></nav></header>
<main><nav class="catalog-crumb" aria-label="${i===0?"Percorso":"Breadcrumb"}">${anchor("/"+lang+"/","Starfront Arena")} / ${slug?anchor(url(lang,cat),categories[cat][i])+" / "+esc(name):esc(categories[cat][i])}</nav><section class="hero catalog-hero"><div class="hero-copy"><p class="eyebrow">STARFRONT / ${esc(cat.toUpperCase())}</p><h1>${esc(name)}</h1><p class="lead">${esc(subtitle)}</p>${article?`<p><time datetime="${article[2]}">${displayDate(article[2],lang)}</time> · ${i===0?"Note di sviluppo":"Development notes"}${article[6]?` · ${i===0?"Pubblicato il":"Published"} ${displayDate(article[6],lang)}`:""}</p>`:`<a class="cta" href="/?lang=${lang}">${i===0?"GIOCA GRATIS":"PLAY FREE"} →</a>`}</div>${visual(cat,slug,lang,true)}</section>${body}<section><a class="cta" href="/?lang=${lang}">${i===0?"GIOCA GRATIS":"PLAY FREE"} →</a><p>${anchor(guide,i===0?"Guida del pilota":"Pilot guide")} · ${anchor("/roadmap/?lang="+lang,i===0?"Roadmap di sviluppo":"Development roadmap")}</p></section></main>
<footer><span>© 2026 <a href="https://www.gabrieleviola.it/">Gabriele Viola</a></span>${anchor("/privacy?lang="+lang,i===0?"Privacy e condizioni":"Privacy & terms")}${anchor(url(lang,"devlog"),"Devlog")}</footer></body></html>\n`;
  out["public"+path+"index.html"]=html;routes.push(path);
 }
 const section=(title,body)=>`<section><h2>${esc(title)}</h2>${body}</section>`,p=s=>`<p>${esc(s)}</p>`;
 for(const lang of ["it","en"]){const i=lang==="it"?0:1,fmt=v=>new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(v);
  for(const cat of Object.keys(categories))page(lang,cat,"",categories[cat][i],i===0?"Esplora Starfront Arena":"Explore Starfront Arena",catIntro[cat][i],section(i===0?"Esplora il catalogo":"Explore the catalog",p(catIntro[cat][i])+linkCards(lang,cat)));
  for(const [slug,id,role,tip,relatedMaps,relatedShips] of data.ships){
   const s=stats[id],profile=i===0?profiles[id]:profiles[id].en,ability=id==="interceptor"?"Stealth":["heavy","sentinel","turtle"].includes(id)?"Energy Barrier":"Missile Storm";
   const abilityText=ability==="Stealth"?["Attiva l'invisibilità graduale prima di un aggancio. Sparare termina l'abilità; missili già in volo possono ancora colpire.","Activate gradual cloaking before a target lock. Firing ends the cloak; missiles already in flight can still hit."]:ability==="Energy Barrier"?["La barriera impedisce temporaneamente i danni e permette di continuare a sparare, senza ripristinare lo scudo ordinario.","The barrier temporarily prevents damage while letting you keep firing, without replenishing ordinary shields."]:["Una raffica di missili non guidati distribuita in file a rombo. Allinea il bersaglio prima di attivarla.","A diamond-shaped barrage of unguided missiles. Line up the target before activation."];
   const statRows=[["Scafo HP","Hull HP",s.hp],["Scudo SP","Shield SP",s.shield],["Velocità minima","Minimum speed",fmt(s.minSpeed)+" u/s"],["Velocità massima","Maximum speed",fmt(s.speed)+" u/s"],["Turbo","Boost",fmt(s.boost)+" u/s"],["Virata","Turn rate",fmt(s.turn)+" rad/s"],["Cannoni laser","Laser cannons",s.laserCannons],["Danno salva laser","Laser salvo damage",s.damage],["Intervallo laser","Laser interval",new Intl.NumberFormat(lang,{maximumFractionDigits:3}).format(s.rate)+" s"],["DPS laser teorico","Theoretical laser DPS",fmt(s.dps)],["Gittata laser","Laser range",fmt(s.laserRange)+" u"],["Distanza aggancio missili","Missile lock range",fmt(s.missileRange)+" u"],["Danno coppia missili","Missile pair damage",s.missileDamage],["Ricarica missili","Missile reload",fmt(s.missileReload)+" s"]];
   const table=`<dl class="catalog-stats">${statRows.map(r=>`<div><dt>${r[i]}</dt><dd>${r[2]}</dd></div>`).join("")}</dl><p>${i===0?"Valori base della modalità standard, generati dalla simulazione. Il DPS è teorico e presuppone che tutti i colpi vadano a segno; la distanza di aggancio non garantisce l’impatto.":"Standard-mode base values generated from the simulation. DPS is theoretical and assumes all shots hit; lock distance does not guarantee impact."} ${anchor(i===0?"/it/guide/":"/guide/",i===0?"Confronta tutte le statistiche":"Compare all statistics")}.</p>`;
   const desc=i===0?`Scopri ${s.name}, ${role[i].toLowerCase()} di Starfront Arena: statistiche, abilità ${ability}, caratteristiche e consigli di pilotaggio.`:`Discover ${s.name}, Starfront Arena's ${role[i].toLowerCase()}: stats, ${ability} ability, strengths and flight tips.`;
   const body=section(i===0?"Profilo operativo":"Operational profile",p(profile.desc)+`<div class="trait-grid"><article class="trait strength"><h3>${i===0?"Punto di forza":"Strength"}</h3>${p(profile.strength)}</article><article class="trait tradeoff"><h3>${i===0?"Limite tattico":"Trade-off"}</h3>${p(profile.weakness)}</article></div>`)+section(i===0?"Statistiche base":"Base statistics",radar(s,lang)+table)+section(ability,p(abilityText[i])+p(i===0?"Nelle partite competitive e in addestramento l'abilità si sblocca dopo cinque eliminazioni personali.":"In competitive matches and practice, the ability unlocks after five personal eliminations."))+section(i===0?"Come pilotarla":"Flight tactics",p(tip[i]))+section(i===0?"Arene da provare":"Arenas to try",linkCards(lang,"maps",relatedMaps))+section(i===0?"Confronta altre astronavi":"Compare other starships",linkCards(lang,"ships",relatedShips));
   page(lang,"ships",slug,s.name,role[i],desc,body);
  }
  for(const [slug,id,name,subtitle,overview,tactic,related] of data.maps){
   const c=caps[id],capacity=i===0?`Fino a ${c.online} piloti online, inclusi i bot. FFA di addestramento: ${c.practice} piloti; Team Deathmatch di addestramento: 6 contro 6.`:`Up to ${c.online} online pilots, including bots. FFA practice: ${c.practice} pilots; Team Deathmatch practice: 6 versus 6.`;
   const desc=i===0?`Scopri ${name}, arena 3D di Starfront Arena: ${subtitle[i].toLowerCase()}, percorsi, modalità e consigli di volo.`:`Explore ${name}, a 3D Starfront Arena map: ${subtitle[i].toLowerCase()}, routes, modes and flight tips.`;
   page(lang,"maps",slug,name,subtitle[i],desc,section(i===0?"Ambientazione":"Battlefield",p(overview[i]))+section(i===0?"Come affrontare la mappa":"How to fly the arena",p(tactic[i]))+section(i===0?"Modalità disponibili":"Available modes",`<div class="capacity-grid"><article><strong>${c.online}</strong><span>${i===0?"Piloti online (max.)":"Online pilots (max.)"}</span></article><article><strong>${c.practice}</strong><span>${i===0?"Piloti FFA locale":"Local FFA pilots"}</span></article><article><strong>6v6</strong><span>${i===0?"TDM locale":"Local TDM"}</span></article></div>`+p(capacity)+linkCards(lang,"modes",["free-for-all","team-deathmatch","free-flight"]))+section(i===0?"Astronavi da provare":"Starships to try",linkCards(lang,"ships",related)));
  }
  for(const [slug,name,subtitle,overview,how,related] of data.modes){
   const desc=i===0?`Gioca a ${name} in Starfront Arena: ${subtitle[i].toLowerCase()}, regole e consigli per iniziare nel browser.`:`Play ${name} in Starfront Arena: ${subtitle[i].toLowerCase()}, rules and tips to get started in your browser.`;
   page(lang,"modes",slug,name,subtitle[i],desc,section(i===0?"Come funziona":"How it works",p(overview[i]))+section(i===0?"Come iniziare":"Getting started",`<div class="launch-instructions"><span class="eyebrow">01 / HANGAR · 02 / LOADOUT · 03 / LAUNCH</span>${p(how[i])}</div>`)+section(i===0?"Astronavi da provare":"Starships to try",linkCards(lang,"ships",related))+section(i===0?"Scopri le ambientazioni":"Discover the arenas",linkCards(lang,"maps")));
  }
  for(const post of data.posts){const [slug,title,date,commit,first,second]=post;const desc=i===0?`Devlog Starfront Arena: ${title[i]}. Aggiornamento del codice del ${displayDate(date,lang)}.`:`Starfront Arena devlog: ${title[i]}. Code update from ${new Intl.DateTimeFormat("en-US",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"))}.`;
   page(lang,"devlog",slug,title[i],i===0?"Aggiornamento di sviluppo":"Development update",desc,section(i===0?"Cosa cambia":"What changed",`<div class="devlog-body">${p(first[i])+p(second[i])}</div>`)+section(i===0?"Riferimenti":"References",`<p>${anchor("https://github.com/gabrieleviolait/starfront-arena/commit/"+commit,i===0?"Commit di riferimento":"Reference commit")} · ${anchor(url(lang,"devlog"),i===0?"Tutti gli aggiornamenti":"All updates")}</p>`),post);
  }
 }
 out["public/sitemap.xml"]=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...core,...routes].map(path=>`  <url><loc>${origin+path}</loc></url>`).join("\n")}\n</urlset>\n`;
 return out;
}
const root=fileURLToPath(new URL('../',import.meta.url));
const stats=Object.fromEntries(guideFleet().map(s=>[s.id,s]));
const files=buildCatalog(content,PROFILES,stats,ARENA_CAPACITY);
const check=process.argv.includes('--check');
for(const [path,html] of Object.entries(files)){const target=resolve(root,path);if(check){if(readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==html)throw Error('Stale SEO page: '+path+' (run npm run seo:build)');}else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,html);}}
console.log((check?'Verified ':'Generated ')+Object.keys(files).length+' SEO files');
