/* Rechenkern-Prüfungen aus ChatGPTs WZP 1.33.1 (12.12.2026), übernommen in 1.33.9. Ohne Fremdpakete. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { WZP: W, MESSUNG: M, probe } = require("./rechenkern_laden.cjs")(path.join(__dirname,"..",process.env.WZP_DATEI||"wzp.html"));
const nahe = (ist,soll,tol=1e-8)=>assert.ok(Number.isFinite(ist)&&Math.abs(ist-soll)<tol,ist+" statt "+soll);
const punkt={id:"p",punkt:1,k:4};
const baum=(art="RBU",d=30,h=26)=>({punktId:"p",baumart:art,zaehlung:1,bhd_cm:d,hoehe_m:h});
const aus=(baeume,ps=[punkt])=>W.bestandAuswerten(ps,baeume,()=>0.48,2);
test("Punktzahl für ±10 % trifft auch die drei früheren Pendelfälle",()=>{
  assert.deepEqual([0,5,8,10].map(v=>W.noetigePunkte(v,10)),[2,4,5,7]);
  assert.equal(W.noetigePunkte(null,10),null);
  assert.equal(W.noetigePunkte(5,0),null);
  assert.equal(W.noetigePunkte(-1,15),null);
});
test("3 000 Kombinationen aus VK und Ziel – kleinste ausreichende ganze Zahl",()=>{
  for(const ziel of [10,15,20]) for(let i=1;i<=1000;i++) {
    const vk=i/10,n=W.noetigePunkte(vk,ziel);
    const reicht=q=>W.tQuantil975(q-1)*vk/Math.sqrt(q)<=ziel;
    assert.ok(Number.isInteger(n)&&n>=2&&reicht(n)&&!(n>2&&reicht(n-1)),"VK "+vk+" und Ziel "+ziel);
  }
});
test("Oberhöhe bleibt bei offener Rangfolge leer",()=>{
  assert.equal(W.oberhoehe([{n:100,h:25,baum:{bhd_cm:30}},{n:null,h:30,baum:{bhd_cm:null}}],1),null);
  assert.equal(aus([baum(),baum("BAH",null,30)]).ober,null);
  assert.equal(aus([baum()],[punkt,{id:"p2",punkt:2,verfahren:"sechs",nullaufnahme:true}]).ober,null);
  assert.equal(W.oberhoehe([{n:100,h:25,baum:{bhd_cm:30}},{n:0,h:null,baum:{bhd_cm:null},zaehlt:false}],1).h100,25);
});
test("Tarif ohne Bergahorn – kein Gesamtwert, Artwert und Abdeckung bleiben erhalten",()=>{
  const e=aus([baum(),baum("BAH")]);
  assert.equal(e.st.VFH,null);assert.equal(e.punkte[0].vFH,null);
  nahe(e.fhAnteil,50);nahe(e.jeArt.find(a=>a.art==="RBU").vFH,51.6);nahe(e.st.V.mittel,99.84);
});
test("Voller Tarif mit Nullpunkt und mit ausgeschlossener Art",()=>{
  const e=aus([baum()],[punkt,{...punkt,id:"p2",nullaufnahme:true}]);nahe(e.fhAnteil,100);
  nahe(e.punkte[1].vFH,0);nahe(e.st.VFH.mittel,25.8);
  const a=aus([{...baum(),abstand_h_m:3},{...baum("BAH"),abstand_h_m:9}],[{...punkt,verfahren:"kreis",kreise:[{r:6,ab:7}]}]);
  nahe(a.fhAnteil,100);nahe(a.st.VFH.mittel,12.9*a.st.G.mittel);
});
test("Höhenkurve mit Über- und Unterlauf – keine Scheinwerte",()=>{
  for(const hs of [[5,20,45],[45,20,5]])assert.equal(W.hoehenkurveAnpassen(hs.map((h,i)=>({d:30+i/100,h}))),null);
  const k={a:5,b:-10000,n:3};
  assert.equal(W.hoeheAusKurve(k,10),null);
  assert.deepEqual(W.hoeheFuer(baum("RBU",10,null),{jeArt:{RBU:k}}),{h:null,quelle:""});
});
test("Michailoff – synthetische Kurve mit gültiger Höhe, Vorrang für die Messung",()=>{
  const h=d=>1.3+34*Math.exp(-12/d);
  const k=W.hoehenkurven([20,30,50].map(d=>baum("RBU",d,h(d))));
  nahe(W.hoeheFuer(baum("RBU",40,null),k).h,h(40));
  nahe(W.hoeheFuer(baum("RBU",40,19),k).h,19);
});
test("Laser und Peilung – geneigte Kamera mit zentriertem Stamm, 240 Projektionen",()=>{
  for(const grad of [-45,-30,-5,0,5,15,30,45])for(const D of [3,5,9,12,16,24])for(const d of [15,30,40,65,90]){
    const e=probe(D,d,grad);
    nahe(e.laser.bhd,d);nahe(e.laser.ah,D);nahe(e.peil.bhd_cm,d);nahe(e.peil.mitte_m,D);
  }
  assert.equal(M.bhdAusAbstand(3,10,Math.PI),null);
});
test("Kluppe – Radius horizontal zur Rindenstrecke, Grenzbaum knapp außerhalb",()=>{
  const q=probe(10.01,40,30,40).laser;nahe(q.ah,10.01);assert.equal(q.zaehlt,false);
  assert.equal(probe(9.99,40,-30,40).laser.zaehlt,true);
  nahe(probe(9,40,30,40).laser.ah,9);
});
test("WZP im ebenen Gelände und Hangkorrektur nach Geräteeinstellung",()=>{
  const b=[40,30,20].map(d=>baum("GFI",d,20));
  nahe(aus(b).st.G.mittel,12);nahe(aus(b).st.N.mittel,215.743367302347);
  nahe(aus(b,[{...punkt,hang_grad:30,hang_durch_geraet:true}]).st.G.mittel,12);
  nahe(aus(b,[{...punkt,hang_grad:30}]).st.G.mittel,12/Math.cos(Math.PI/6));
});
test("n-Baum mit n=3 und vertauschter Reihenfolge, darunter ein vierter Baum",()=>{
  const b=[5,2,4,3].map(d=>({...baum(),abstand_h_m:d}));
  const e=aus(b,[{...punkt,verfahren:"sechs",n_baeume:3}]);
  nahe(e.st.N.mittel,3*10000/(16*Math.PI));nahe(e.st.G.mittel,3*2500*.3**2/16);
  assert.deepEqual(e.punkte[0].zeilen.map(z=>z.zaehlt),[false,true,true,true]);
});
test("Winkelmaß – genau 72° und unvollständige Durchmesser",()=>{
  const e=W.strukturWerte(baum(),[0,72,144,216].map(r=>({baumart:"RBU",richtung_grad:r})));
  assert.equal(e.W,0);assert.equal(e.T,null);assert.equal(e.M,0);
});
test("Verjüngung und Totholz – Nullpunkt gehört nur bei aktivem Zusatz zum Mittel",()=>{
  const ps=["p","q","r"].map(id=>({id,zusatz:{verjuengung:id!=="r",totholz:id!=="r"},vj_r1:2,totholz:{art:"kreis",r:5}}));
  const e=W.zusatzAuswerten(ps,[{punktId:"p",baumart:"RBU",groesse:"20_50",verbiss:4,anzahl:2}],[{punktId:"q",typ:3,d1_cm:30,laenge_m:2,zersetzung:1}]);
  nahe(e.verjuengung.proHa,10000/(4*Math.PI));nahe(e.verjuengung.terminalProzent,100);
  nahe(e.totholz.stehend,9);nahe(e.totholz.liegend,0);nahe(e.totholz.st.mittel,9);
});
// Übertragungsformat für QR prüfen. Alte Browser kennen zwar die Schnittstelle, aber nicht deflate-raw.
const datei=require("node:fs").readFileSync(path.join(__dirname,"..",process.env.WZP_DATEI||"wzp.html"),"utf8");
const qrQuelle=datei.split("/* <wzp-calc> */")[1].split("/* </wzp-calc> */")[0];
const teilen=(kom,dekom)=>new Function("CompressionStream","DecompressionStream",qrQuelle+"\nreturn TEILEN;")(kom,dekom);
const quelle={kamera:{f_lang:0.75,lang:1920,kurz:1080,zoom:1,datum:"2026-12-12"},name:"Wald"};
test("QR-Kalibrierung ohne deflate-raw – vorhandenes ungepacktes Format",async()=>{
  class Alt {constructor(format){if(format==="deflate-raw")throw new TypeError("Format fehlt");}}
  for(const T of [teilen(Alt,Alt),teilen(undefined,undefined),teilen(globalThis.CompressionStream,Alt)]){
    assert.equal(T.kannPacken(),false);
    const [url]=await T.links(quelle,"https://beispiel.invalid/wzp.html",42);
    const q=T.ausLink(url);
    assert.equal(Buffer.from(q,"base64url")[1],0);
    const r=await T.ausText(q);assert.deepEqual(r.kamera,quelle.kamera);assert.equal(r.gruppe,42);
  }
});
test("QR-Kalibrierung und Fadenkreuz mit kompatiblen Streams bleiben lesbar",async()=>{
  const T=teilen(globalThis.CompressionStream,globalThis.DecompressionStream);
  const fk={x:{b:0,c:0},y:{b:0,c:0},messungen:[{a:1,x:0,y:0},{a:2,x:0,y:0}],datum:"2026-12-12"};
  const [url]=await T.links({...quelle,fadenkreuz:fk},"https://beispiel.invalid/wzp.html",44);
  const q=T.ausLink(url);
  if(T.kannPacken())assert.equal(Buffer.from(q,"base64url")[1],1);
  const r=await T.ausText(q);
  assert.deepEqual(r.kamera,quelle.kamera);assert.deepEqual(r.fadenkreuz,fk);
});

test("F1 – Punkt ohne Baum zählt erst als Nullaufnahme (1.33.11)",()=>{
  const p2={...punkt,id:"p2",punkt:2};
  const offen=aus([baum()],[punkt,p2]);
  assert.equal(offen.punkteAnzahl,1);assert.deepEqual(offen.ohneAufnahme,[2]);nahe(offen.st.G.mittel,4);
  const nullp=aus([baum()],[punkt,{...p2,nullaufnahme:true}]);
  assert.equal(nullp.punkteAnzahl,2);assert.deepEqual(nullp.ohneAufnahme,[]);nahe(nullp.st.G.mittel,2);
  assert.ok(W.ergebnisZeilen("B",offen).some(z=>z.kennwert==="punkte_ohne_aufnahme"&&z.wert===1));
});
test("F5 – Prodan mit halbem letzten Baum zusätzlich (Nothdurft 2011, 1.33.11)",()=>{
  const ps={id:"s",punkt:1,verfahren:"sechs"};
  const bs=[1,1.5,2,2.5,2.8,3].map((a,i)=>({punktId:"s",baumart:"RBU",bhd_cm:20+i,abstand_h_m:a,hoehe_m:20}));
  const e=W.bestandAuswerten([ps],bs,()=>0.5,null,null);
  const f=10000/(Math.PI*9);
  nahe(e.punkte[0].N,6*f,1e-6);nahe(e.punkte[0].Nhalb,5.5*f,1e-6);nahe(e.st.Nhalb.mittel,5.5*f,1e-6);
  assert.equal(e.jeVerfahren[0].Nhalb.mittel,e.st.Nhalb.mittel);
  assert.ok(W.ergebnisZeilen("B",e).some(z=>z.bereich==="punkt"&&z.kennwert==="N_ha_prodan_halb"));
  const w=aus([baum()]);assert.equal(w.st.Nhalb,null);nahe(w.punkte[0].Nhalb,w.punkte[0].N);
});
test("F2 – Baum außerhalb des Kreises mit Höhe ist „nur Höhe“ (1.33.12)",()=>{
  const p={id:"k",punkt:1,verfahren:"kreis",kreise:[{r:6,ab:7}]};
  const e=W.punktAuswerten(p,[{punktId:"k",baumart:"RBU",bhd_cm:30,abstand_h_m:3,hoehe_m:20},{punktId:"k",baumart:"RBU",bhd_cm:30,abstand_h_m:9,hoehe_m:30}],{jeArt:{},alle:null},()=>0.5);
  assert.deepEqual(e.zeilen.map(z=>z.nurHoehe),[false,true]);
});
test("F3 – Totholz Kreis und Linie getrennt, kein Gesamtmittel (1.33.12)",()=>{
  const ps=[{id:"a",zusatz:{totholz:true},totholz:{art:"kreis",r:5}},{id:"b",zusatz:{totholz:true},totholz:{art:"linie",linien:[0],laenge:10}}];
  const st=[{punktId:"a",typ:"stehend",d1_cm:30,laenge_m:10},{punktId:"b",d1_cm:20,zersetzung:2}];
  const t=W.zusatzAuswerten(ps,[],st).totholz;
  assert.equal(t.gemischt,true);assert.equal(t.st,null);assert.equal(t.stehend,null);
  assert.deepEqual(t.jeVerfahren.map(v=>v.art),["kreis","linie"]);assert.equal(t.jeVerfahren[1].stehend,null);
  nahe(t.jeVerfahren[1].st.mittel,Math.PI**2/80*400,1e-9);
});
test("F6 – Grenzbaum am Hang gegen Grenzkreis zum wirksamen Zählfaktor (1.33.12)",()=>{
  const eben={k:4,hang_grad:0},hang={k:4,hang_grad:20},geraet={k:4,hang_grad:20,hang_durch_geraet:true};
  nahe(W.grenzRadiusPunkt(40,eben),10);nahe(W.grenzRadiusPunkt(40,geraet),10);
  nahe(W.grenzRadiusPunkt(40,hang),10*Math.sqrt(Math.cos(20*Math.PI/180)));
  // Kreisfläche = Fläche der waagerechten Ellipse π R² cos α
  nahe(Math.PI*W.grenzRadiusPunkt(40,hang)**2,Math.PI*100*Math.cos(20*Math.PI/180),1e-9);
});
