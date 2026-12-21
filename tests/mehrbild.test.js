/* node --test tests/*.test.js • synthetische Szenen und Bedienabläufe ohne Browser */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root,f), "utf8");
const html = read("wzp.html");
function teil(anfang, ende) {
  const i = html.indexOf(anfang), j = html.indexOf(ende, i+1);
  assert.ok(i >= 0 && j > i, anfang + " fehlt");
  return html.slice(i,j);
}
const calc = teil("/* <wzp-calc> */","/* </wzp-calc> */");
const { MEHRBILD:M, MESSUNG:G, WZP, CSV } = new Function(calc+"\nreturn { MEHRBILD, MESSUNG, WZP, CSV }")();
const nah = (a,b,tol=1e-6) => assert.ok(Math.abs(a-b) < tol, a+" statt "+b);
function testbild(w,h,b=40,opt={}) {
  const data = new Uint8ClampedArray(w*h*4);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const s = Math.floor(y*7/h);
    const dx = x+0.5 - w/2 - Math.round((opt.schraeg || 0)*(y-h/2)) - (opt.versatz || 0);
    const innen = dx >= -b/2 && dx < b/2 && !(opt.fehlt||[]).includes(s);
    const riss = opt.riss && Math.abs(dx-6)<2;
    let v = innen ? (riss ? 91 : 50) : 184;
    if (opt.hell) v = 255-v;
    if (opt.rauschen) v += ((x*13+y*3)%11)-5;
    data.fill(v,(y*w+x)*4,(y*w+x)*4+3); data[(y*w+x)*4+3]=255;
  }
  return data;
}
const streifen = (b, opt) => M.streifen(testbild(360,56,b,opt),360,56,40);
const frame = (b=40, opt={}, neig=0) => M.bild(streifen(b,opt),1,1000,4,neig);
const stabil = (f, n=5) => {
  const s = M.serie(); let z;
  for(let i=0;i<n;i++) z=s.neu(f,i*150,i);
  return z;
};

test("App und Worker sind syntaktisch gültig, vier Bereichssymbole (plus Forschung) folgen dem Inhalt", () => {
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,2);
  scripts.forEach(s => new Function(s[1]));
  new vm.Script(read("sw.js"));
  const nav = teil('<nav class="unten"', '</nav>');
  assert.ok(html.indexOf(nav) > html.indexOf('</main>'));
  assert.deepEqual([...nav.matchAll(/data-ziel="([^"]+)"/g)].map(t=>t[1]),["b-punkt","b-auswertung","b-daten","b-forschung","b-einstellungen"]);
  assert.equal((nav.match(/<svg /g)||[]).length,5);
  assert.match(nav,/data-ziel="b-forschung"[^>]*data-forschung/);
  assert.match(html,/safe-area-inset-bottom/);
});
test("Heller und dunkler Stamm, Borkenriss und Rauschen", () => {
  for (const opt of [{}, {hell:true}, {riss:true}, {rauschen:true}, {versatz:6,schraeg:0.11}]) {
    const k=streifen(40,opt); assert.ok(k); nah(k.b,40,1.3); nah(k.x,opt.versatz||0,1.5);
  }
});
test("Zwei gestörte äußere Streifen toleriert, fehlende Mitte und drei Ausfälle verworfen",()=>{
  assert.equal(streifen(40,{fehlt:[0,6]}).streifen,5);
  assert.equal(streifen(40,{fehlt:[3]}),null);
  assert.equal(streifen(40,{fehlt:[0,1,6]}),null);
  assert.equal(streifen(0),null);
  assert.equal(streifen(40,{versatz:18}),null);
  assert.equal(M.streifen([],0,0,0),null);
});
test("Schmale, annähernd gleiche und breite Stämme relativ zum festen Zählfaktor",()=>{
  for (const [b,status] of [[30,"schmaler"],[40,"grenz"],[48,"breiter"]]) {
    const s=stabil(frame(b)); assert.equal(s.zustand,status); nah(s.r-s.l,b,0.1);
  }
  const b=G.spaltPx(4,1000);
  nah(M.bild({x:0,b},1,1000,4,0).v,1);
  assert.equal(M.bild({x:0,b},1,0,4,0),null);
});
test("Vier verschiedene Bilder nötig, Dubletten zählen nicht, Fenster endet bei sechs",()=>{
  const s=M.serie(), p=frame();
  for(let i=0;i<3;i++) {
    assert.equal(s.neu(p,150*i,i),null);
    assert.equal(s.neu(p,150*i+1,i),null);
  }
  assert.equal(s.neu(p,450,3).anzahl,4);
  for(let i=4;i<10;i++) assert.equal(s.neu(p,i*150,i).anzahl,Math.min(i+1,6));
});
test("Lücke, Zielwechsel, Polaritätswechsel und Bildverlust entwerten die Serie sofort",()=>{
  for (const [q,t] of [[null,600],[frame(60),600],[frame(40,{hell:true}),600],[frame(),1200]]) {
    const s=M.serie(); for(let i=0;i<4;i++) s.neu(frame(),150*i,i);
    assert.equal(s.neu(q,t,4),null);
    assert.equal(s.neu(frame(),t+150,5),null);
  }
});
test("Aktueller Ausreißer erzeugt kein altes Ergebnis, nach Rückkehr wirkt der Median",()=>{
  const s=M.serie(); for(let i=0;i<5;i++) s.neu(frame(),150*i,i);
  assert.equal(s.neu(frame(46),750,5),null);
  const a=s.neu(frame(),900,6); assert.equal(a.anzahl,5); nah(a.mad,0);
});
test("Exakte Kreisgeometrie bei 40 cm und 9,80 m bis Rinde, auch mit geneigter Kamera",()=>{
  for (const neig of [-20,0,20]) {
    const e=M.bild({x:0,b:G.spaltPx(4,1000)*Math.cos(neig*Math.PI/180)},1,1000,4,neig);
    nah(M.bhd(9.8,e.rad),40);
  }
  assert.equal(frame(40,{},55).rad,null);
  assert.equal(frame(40,{},null).neig,null);
  for(const a of [null,NaN,-1,0,0.4,61]) assert.equal(M.bhd(a,0.04),null);
  assert.equal(M.bhd(9.8,null),null);
});
test("Protokoll trennt Ausfall, kurze Folge und unkalibrierte Kamera",()=>{
  assert.equal(M.protokoll(null,null,null,4).mb_status,"unkalibriert");
  assert.equal(M.protokoll(null,null,1000,4).mb_status,"ohne_kante");
  const e=frame(), r=M.protokoll(e,null,1000,4);
  assert.equal(r.mb_status,"instabil"); assert.ok(r.mb_einzel_rad);
  assert.equal(r.mb_winkel_rad,null);
  assert.equal(M.ausgabe({...r,mb_rinde_h_m:9.8}).mb_bhd_cm,"");
});
test("Baum-CSV und JSON behalten die Rohdaten, der Kluppwert bleibt unabhängig",()=>{
  const e=frame(), s=stabil(e);
  const b={...M.protokoll(e,s,1000,4),mb_rinde_h_m:9.8,bhd_cm:33,bhd_quelle:"kluppe"};
  const z=M.ausgabe(b); nah(Number(z.mb_bhd_cm.replace(",",".")),40,0.03);
  const csv=CSV.schreiben(M.spalten,[z]), r=CSV.lesen(csv).zeilen[0];
  const zahl=t=>Number(String(t).replace(",","."));
  const werte=M.einlesen(r,zahl);
  assert.deepEqual(werte,M.einlesen(M.ausgabe(JSON.parse(JSON.stringify(b))),zahl));
  assert.equal(b.bhd_cm,33);
  assert.equal(M.ausgabe({...b,bhd_cm:68}).mb_bhd_cm,z.mb_bhd_cm);
  assert.deepEqual(M.einlesen({},zahl),{});
  assert.throws(()=>M.einlesen({...r,mb_winkel_rad:""},zahl));
  assert.throws(()=>M.einlesen({...r,mb_rinde_h_m:"-2"},zahl));
  assert.equal(M.einlesen({...r,mb_bhd_cm:"999"},zahl).mb_bhd_cm,undefined);
});
test("WZP-Ergebnis bleibt unabhängig vom ergänzten Messprotokoll",()=>{
  const p={id:"a",punkt:1,k:4,hang_grad:null};
  const b={punktId:"a",baumart:"RBU",zaehlung:1,bhd_cm:38,hoehe_m:null};
  const aus=t=>WZP.punktAuswerten(p,[t],WZP.hoehenkurven([t]),()=>0.48);
  const alt=aus(b), neu=aus({...b,...M.protokoll(frame(),stabil(frame()),1000,4),mb_rinde_h_m:9.8});
  for (const k of ["G","N","dg","dm"]) assert.equal(alt[k],neu[k]);
});

function plot(baeume, kurven=WZP.hoehenkurven(baeume)) {
  const ticks=[], punkte=[], linien=[];
  let pfad=[];
  const ctx={
    beginPath(){pfad=[];}, moveTo(x,y){pfad.push([x,y]);}, lineTo(x,y){pfad.push([x,y]);},
    stroke(){if(pfad.length>2)linien.push(pfad);},setLineDash(){},
    arc(x,y){punkte.push([x,y]);}, fill(){}, rotate(){}, save(){}, translate(){}, restore(){},
    fillText(t,x){if (this.textAlign==="right" && x===51) ticks.push(t);}
  };
  const fn = new Function("WZP","leinwand",[
    'const HEFT_TEXT="black", HEFT_GRAU="gray", HEFT_LINIE="gray";',
    teil('  const fmt = (x, dez)', '  function zahlLesen('),
    teil("  function teilung(", "  /** Farben je Baumart im Bestand"),
    teil("  function heftHoehen(", "  /** Lage der Punkte:"),
    "return heftHoehen;"
  ].join("\n"))(WZP,()=>({ctx}));
  const arten=[...new Set(baeume.map(b=>b.baumart))];
  const l=fn({kurven},baeume,arten,new Map(arten.map(a=>[a,"green"])));
  return {ticks,punkte,linien,l};
}
const serieH = [{bhd_cm:30,hoehe_m:24},{bhd_cm:31,hoehe_m:22},{bhd_cm:32,hoehe_m:14}]
  .map(b=>({...b,baumart:"RBU"}));
test("Regression 50.000.000 im HTML-Heft – BHD ohne Höhe verzerrt keine Achse",()=>{
  const mit=[...serieH,{baumart:"RBU",bhd_cm:11,hoehe_m:null}];
  const k=WZP.hoehenkurven(mit).alle;
  assert.ok(1.3+k.a*Math.exp(-k.b/11)>2e8);  // Reproduktion der alten unbeschränkten Extrapolation
  const p=plot(mit);
  assert.deepEqual(p.ticks,plot(serieH).ticks);
  assert.ok(p.ticks.length>=2);
  assert.ok(p.ticks.every(t=>Number(t.replace(",","."))<=30),p.ticks);
  assert.equal(p.punkte.length,3);
  assert.equal(p.linien.length,2);
  assert.equal(WZP.hoeheFuer(mit[3],WZP.hoehenkurven(mit)).h,null);
  assert.equal(WZP.hoeheFuer(mit[0],WZP.hoehenkurven(mit)).h,24);
  const a=WZP.punktAuswerten({k:4},mit.map(b=>({...b,zaehlung:1})),WZP.hoehenkurven(mit),()=>0.5);
  assert.equal(a.V,null); assert.equal(a.G,16);
});
test("Mischbestand – Linien nur über den artspezifischen Messpaaren",()=>{
  const p=plot([...serieH,{baumart:"GKI",bhd_cm:11,hoehe_m:12}]);
  assert.equal(p.punkte.length,4); assert.equal(p.linien.length,2);
  for(const [x,y] of [...p.punkte,...p.linien.flat()]) {
    assert.ok(x>=56 && x<=686 && y>=10 && y<=254);
  }
  assert.ok(p.linien[1][0][0]>500);  // Buche beginnt erst bei 30 cm
  assert.ok(p.ticks.every(t=>Number(t.replace(",","."))<=35),p.ticks);
});
test("Fehlende, einzelne, ungültige und gleich dicke Messungen bleiben darstellbar",()=>{
  assert.equal(plot([]).l,null);
  assert.equal(plot([{bhd_cm:10,hoehe_m:Infinity}]).l,null);
  assert.equal(plot([{bhd_cm:10,hoehe_m:100000000}]).l,null);
  assert.ok(plot([{bhd_cm:12,hoehe_m:70}]).ticks.length>0);
  assert.equal(plot(serieH.map(t=>({...t,bhd_cm:30}))).linien.length,0);
  const k=WZP.hoehenkurven(serieH);
  assert.equal(WZP.hoeheAusKurve(k.alle,11),null);
  assert.ok(WZP.hoeheAusKurve(k.alle,31)>14);
  assert.equal(WZP.hoeheAusKurve({a:Infinity,b:4},31),null);
  k.alle={a:23,b:4,n:4};
  assert.equal(WZP.hoeheFuer({baumart:"RBU",bhd_cm:11},k).quelle,"kurve_alle");
});

test("Kamera mit simuliertem Stamm – die Auswertung setzt sich nach dem Zählen und bei Stillstand zurück",()=>{
  let t=0, frameNummer=0, baum;
  const p={id:"p",k:4}, kam={modus:"zaehlen",offen:true,stream:{},neigung:0};
  const ctx={drawImage(){},getImageData(x,y,w,h){return {data:testbild(w,h,40)};}};
  const knopf={dataset:{kZaehlung:"1"},addEventListener(art,fn){this.klick=fn;}};
  const doc={hidden:false,createElement:()=>({getContext:()=>ctx}),querySelectorAll:()=>[knopf]};
  const video={videoWidth:1080,videoHeight:1920,readyState:4,
    getVideoPlaybackQuality:()=>({totalVideoFrames:frameNummer})};
  const beschreibung={document:doc, WZP, MESSUNG:G, MEHRBILD:M, kam, video, geraet:{forschung:true}, aktPunkt:()=>p, fPx:()=>1000,
    performance:{now:()=>t}, setInterval(){}, navigator:{}, zeichneOverlay(){}, ARTEN:new Map([["RBU",1]]),
    $:()=>({value:"RBU"}), baumHinzufuegen(b){baum=b;}, richtungJetzt(){return 45;},vib(){},ansicht(){},zahlZeigen(){}};
  const reihe=teil("  const KANTEN_MS =", "  /* Bild für die Anzeige:");
  const zaehlen=teil('  document.querySelectorAll("[data-k-zaehlung]").forEach((knopf)',"  /* ----- n Bäume und Probekreis in der Kamera:");
  const schritt=new Function(...Object.keys(beschreibung),reihe+zaehlen+"\nreturn kantenSchritt;")(...Object.values(beschreibung));
  for (let i=0;i<5;i++){frameNummer++;t+=150;schritt();}
  assert.equal(kam.kanten.anzahl,5); knopf.klick();
  assert.equal(baum.mb_status,"stabil"); assert.equal(baum.bhd_cm,null); assert.equal(kam.kanten,null);
  for (let i=0;i<4;i++){frameNummer++;t+=150;schritt();}
  assert.equal(kam.kanten.anzahl,4); t+=700; schritt(); assert.equal(kam.kanten,null);
  knopf.klick(); assert.equal(baum.mb_status,"ohne_kante"); assert.equal(baum.mb_winkel_rad,null);
});

test("Nachtragen mit dem echten Tastenfeld – Abstand, Kluppwert und Auswahl bleiben getrennt",async()=>{
  const b={id:"a",punktId:"p",baumart:"RBU",nr:1,zaehlung:1,bhd_cm:35,bhd_quelle:"kluppe",hoehe_m:null,
    ...M.protokoll(frame(),stabil(frame()),1000,4)};
  const p={id:"p",k:4}, knoepfe={};
  function el(tag,opt={}) {
    return {textContent:opt.text||"",kinder:[],strong:{},addEventListener(ev,fn){this[ev]=fn;},setAttribute(){},
      querySelector(){return this.strong;},querySelectorAll(){return this.kinder;},replaceChildren(...args){this.kinder=args;}};
  }
  function $(id) {
    assert.ok(html.includes('id="'+id+'"'),id);
    return knoepfe[id] ||= el();
  }
  let speicher=0;
  const umgebung={MEHRBILD:M,WZP,el,$,aktPunkt:()=>p,daten:{baeume:[b]},kam:{richtung:null},baumWarnungen:()=>[],
    speichern:()=>speicher++,zeichneAlles(){},melde(){},
    TX:(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o&&k in o?o[k]:m)};
  const start =teil("  const fmt = (x, dez)", "  /** 2026-12-09")+teil("  function tastenfeld(box, taste)", "  /* ----- Grenzbaum mit dem Maßband prüfen:");
  const {nach,nachGehe,nachText,nachSpeichern}=new Function(...Object.keys(umgebung),
    start+"\nreturn {nach,nachGehe,nachText,nachSpeichern};")(...Object.values(umgebung));
  nach.liste=[b.id];nachGehe(0);nachText();assert.equal($("k-nach-rinde").hidden,false);
  $("k-nach-rinde").click();
  const tippen=s=>[...s].forEach(t=>$("k-nach-tasten").kinder.find(e=>e.textContent===t).click());
  tippen("9,80");
  assert.match($("k-nach-mb").textContent,/40,0 cm/);
  assert.equal(await nachSpeichern(),true);assert.equal(speicher,1);
  assert.equal(b.mb_rinde_h_m,9.8); assert.equal(b.bhd_cm,35);assert.equal(b.bhd_quelle,"kluppe");
  nachGehe(0);nachText();$("k-nach-rinde").click();tippen("66");
  assert.equal(await nachSpeichern(),false);assert.equal(b.mb_rinde_h_m,9.8);
  nachGehe(0);nachText();$("k-nach-bhd").click();tippen("37,3");assert.equal(await nachSpeichern(),true);
  assert.equal(b.bhd_cm,37.3);assert.equal(b.mb_rinde_h_m,9.8);
  p.verfahren="sechs";nachText();assert.equal($("k-nach-rinde").hidden,true);
});

function worker(scope="https://beispiel.invalid/Forestcheck/", fehlt=null) {
  const events={}, speicher=new Map(),meldungen=[];
  let claimed=false, skip=false;
  const praefix="forestcheck-mb1:"+scope+":", aktiv=praefix+"1.36.0_FC";
  for (const key of ["wzp-v58","Andere-App","forestcheck-mb1:https://beispiel.invalid/Forestcheck/test/:0",praefix+"0"]) speicher.set(key,new Map());
  const caches={
    keys:async()=>[...speicher.keys()],delete:async key=>speicher.delete(key),
    open:async key=>{
      if(!speicher.has(key))speicher.set(key,new Map());
      const files=speicher.get(key);
      return {
        async addAll(requests) {
          for(const req of requests) {
            assert.equal(req.cache,"reload");
            assert.ok(req.url.startsWith(scope));
            const name=req.url.slice(scope.length)||"index.html";
            if (name === fehlt) throw Error("Datei fehlt " + name);
            files.set(req.url,fs.readFileSync(path.join(root,name)));
          }
        },
        async match(url){return files.get(url);},
        async keys(){return [...files.keys()].map(url=>({url}));}
      };
    }
  };
  const self={registration:{scope},addEventListener(art,fn){events[art]=fn;},skipWaiting(){skip=true;},
    clients:{claim(){claimed=true;},matchAll(){return [{url:scope+"wzp.html",postMessage:m=>meldungen.push(m.typ)}];}}};
  vm.runInNewContext(read("sw.js"),{self,URL,Request,caches,fetch(){throw Error("offline");}});
  async function fire(art,werte={}) {
    let auftrag;
    const start=p=>{auftrag=p;};
    events[art]({waitUntil:start,respondWith:start,...werte});
    return auftrag;
  }
  return {fire,scope,praefix,speicher,aktiv,meldungen,uebernommen:()=>skip||claimed,bereit:()=>skip&&claimed};
}
test("Service Worker lädt alle Dateien, löscht ausschließlich ältere eigene Test-Caches und startet offline", async()=>{
  for (const scope of ["https://beispiel.invalid/Forestcheck/","https://beispiel.invalid/test/"]) {
    const w=worker(scope);
    await w.fire("install");await w.fire("activate");
    assert.ok(w.bereit());assert.equal(w.speicher.has(w.praefix+"0"),false);
    assert.ok(w.speicher.has("wzp-v58"));assert.ok(w.speicher.has("Andere-App"));
    assert.equal(w.speicher.size,4);assert.deepEqual(w.meldungen,["neue-fassung"]);
    const cache=w.speicher.get(w.aktiv); assert.equal(cache.size,80);
    for(const url of [scope,scope+"wzp.html?test=1",scope+"index.html",scope+"handbuch.html#hilfe"]){
      assert.ok(await w.fire("fetch",{request:new Request(url)}));
    }
    for(const url of ["https://example.org/wzp.html",scope+"fremd.html",scope+"../extern/wzp.html"]) {
      assert.equal(await w.fire("fetch",{request:new Request(url)}),undefined);
    }
    const status=[];
    const abfragen=()=>w.fire("message",{source:{postMessage:m=>status.push(m.ok)},data:{typ:"mb1-pruefen"}});
    await abfragen();cache.delete(scope+"wzp.html");await abfragen();assert.deepEqual(status,[true,false]);
  }
});
test("App, Startdatei, Handbuch und Manifest tragen 1.36.0_FC, der Testspeicher ist getrennt",()=>{
  for(const name of ["wzp.html","sw.js","index.html","handbuch.html","manifest.webmanifest"]) assert.match(read(name),/1\.36\.0_FC/);
  const m=JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.start_url,"./wzp.html");assert.equal(m.scope,"./");assert.equal(m.display,"standalone");
  for(const i of m.icons) {
    const png=fs.readFileSync(path.join(root,i.src.split("?")[0]));assert.equal(i.sizes,png.readUInt32BE(16)+"x"+png.readUInt32BE(20));
  }
  assert.doesNotMatch(html,/"wzp\.(?:geraet\.|rinde\.)?v1"/);
  for(const s of ["wzp.test.mb.v1","wzp.test.mb.rinde.v1","wzp.test.mb.geraet.v1"])assert.ok(html.includes(s));
});

test("Alle sieben ForestCheck-Symbole sind nach dem Update mit Versionsangabe offline abrufbar", async()=>{
  const w=worker(), alt=w.praefix+"1.32.2_FC";
  w.speicher.set(alt,new Map());
  await w.fire("install");
  await w.fire("activate");
  assert.ok(!w.speicher.has(alt));
  const links=new Set(JSON.parse(read("manifest.webmanifest")).icons.map(i=>i.src));
  for (const datei of ["index.html","wzp.html","handbuch.html"]) {
    for (const m of read(datei).matchAll(/(?:src|href)="(icons\/[^"]+)"/g)) links.add(m[1]);
  }
  assert.equal(links.size,7);
  for (const src of links) {
    const url=new URL(src,w.scope);
    assert.equal(url.searchParams.get("v"),"1.36.0_FC");
    const png=fs.readFileSync(path.join(root,src.split("?")[0]));
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.deepEqual(await w.fire("fetch",{request:new Request(url)}),png);
  }
});

test("Realer Baumexport und Sicherung mit Rundlauf, einschließlich kleiner Streuungen",()=>{
  const baum={id:"a",punktId:"p",baumart:"RBU",nr:1,zaehlung:1,bhd_cm:37.5,bhd_quelle:"kluppe",hoehe_m:23,
    ...M.protokoll(frame(),stabil(frame()),1000,4),mb_rinde_h_m:9.8,mb_mad_v:0.00000004};
  const daten={punkte:[{id:"p",punkt:1,k:4,bestand:"Test",datum:"2026-12-13"}],baeume:[baum],formzahlen:{},bestaende:{}};
  const stub={daten,geraet:{},WZP,MEHRBILD:M,CSV,ARTEN:new Map([["RBU",{}]]),strukturZeilen:()=>[],vjZeilen:()=>[],thZeilen:()=>[],
    punktVfFelder:()=>({}), formzahl:()=>0.5, fmBaum:()=>null,baeumeDesBestands:()=>daten.baeume};
  const exportCode=[
    teil("  const VERSIONSNUMMER = ", "  const $ = (id)"),
    teil("  function zahlLesen(text)", "  /** 2026-12-09"),
    teil("  const BAUM_KOPF =", "  /* Weitere Verfahren und Zusatzaufnahmen:"),
    teil("  const blickText = ", '  $("x-baeume").addEventListener'),
    teil("  function sicherungText(stand)", "  function alsGesichertMerken()"),
    teil("  function sicherungLesen(text)", "  /* ----- Import -----"),
    "return {sicherungLesen,sicherungStand,sicherungText,csvBaeume,zahlLesen};"
  ].join("\n");
  const e=new Function(...Object.keys(stub),exportCode)(...Object.values(stub));
  const sicherung=e.sicherungText(e.sicherungStand());
  assert.match(JSON.parse(sicherung).app,/1\.36\.0_FC$/);
  for (const z of [CSV.lesen(e.csvBaeume()).zeilen[0], e.sicherungLesen(sicherung).baeume[0]]) {
    assert.equal(z.bhd_cm,"37,5"); assert.equal(z.bhd_quelle,"kluppe");
    assert.equal(z.mb_einzel_cm,z.mb_bhd_cm);
    assert.ok(e.zahlLesen(z.mb_bhd_cm)>39);
    const ein=M.einlesen(z,e.zahlLesen);
    assert.equal(ein.mb_mad_v,baum.mb_mad_v);
    assert.equal(ein.mb_rinde_h_m,9.8); assert.equal(ein.mb_winkel_rad,baum.mb_winkel_rad);
  }
  const alt=JSON.parse(sicherung);
  for(const key of M.spalten)delete alt.daten.baeume[0][key];
  assert.deepEqual(M.einlesen(e.sicherungLesen(JSON.stringify(alt)).baeume[0],e.zahlLesen),{});
});

test("Nur die explizite Online-Prüfung umgeht das gespeicherte Manifest", async () => {
  const w = worker();
  await w.fire("install");
  await w.fire("activate");
  const abruf = (pfad, extra) => w.fire("fetch", {request:new Request(w.scope + pfad, extra)});
  const vorher = await abruf("manifest.webmanifest");
  assert.deepEqual(vorher, fs.readFileSync(path.join(root, "manifest.webmanifest")));
  const pruefung = {headers:{"X-ForestCheck":"name"}};
  assert.equal(await abruf("manifest.webmanifest", pruefung), undefined);
  assert.deepEqual(await abruf("manifest.webmanifest"), vorher);
  assert.ok(await abruf("wzp.html?beispiel=1", pruefung));
  assert.equal(w.speicher.get(w.aktiv).size, 80);
  assert.equal(await abruf("CLAUDE.md"), undefined);
  assert.equal(await abruf("BRANCH-ZIEL.md"), undefined);
});

test("Eine fehlende Offline-Datei verhindert die Aktivierung und erhält den vorigen Vorrat", async () => {
  const w = worker(undefined, "blaetter/RBU.webp");
  const alt = w.praefix + "0";
  w.speicher.get(alt).set(w.scope + "wzp.html", "vorherige Fassung");
  await assert.rejects(w.fire("install"), /blaetter\/RBU\.webp/);
  assert.equal(w.uebernommen(), false);
  assert.equal(w.speicher.get(alt).get(w.scope + "wzp.html"), "vorherige Fassung");
  assert.deepEqual(w.meldungen, []);
});
