"use strict";
const fs=require("node:fs"),path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const h=read("wzp.html"),calc=h.slice(h.indexOf("/* <wzp-calc> */"),h.indexOf("/* </wzp-calc> */"));
const {FC:F,CSV,M,W}=new Function(calc+"\nreturn {FC,CSV,M:MEHRBILD,W:WZP}")();
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
const q=(x,z=0,D=10,d=40)=>{const s=Math.hypot(x,D+z);return{x,z,dx:-x/s,dz:-(D+z)/s,width:2*Math.asin(d/(200*s))}};
const sweep=(D=10,d=40)=>Array.from({length:14},(_,i)=>q(.1*i,0,D,d));
const solve=(rows,a=null)=>F.solve(rows,{x:0,z:0},rows.at(-1),4,a);
const paired=id=>({id,zaehlung:1,bhd_cm:42,bhd_quelle:"kluppe",fc_ref:1,mb_status:"stabil",mb_winkel_rad:2*Math.asin(.02),mb_rinde_h_m:9.8,mb_f_px:1100,mb_bilder:5,mb_streifen:7,mb_neigung_grad:0});
test("Kopfzeile, untere Navigation und Messplatz sind in der Testfassung enthalten",()=>{
 assert.match(h,/Forest<em>Check<\/em>/);assert.match(h,/id="fc-bar"/);assert.match(h,/id="fc-jump"/);
 for(const x of ["fc-dist","fc-map","fc-side","fc-connect","fc-seven","fc-learn","fc-export","fc-chart"])assert.ok(h.includes('id="'+x+'"'));
 assert.match(h,/wzp\.test\.mb\.v1/);assert.match(h,/wzp-sicherung-1/);
 for(const icon of JSON.parse(read("manifest.webmanifest")).icons)assert.equal(icon.src.split("?v=")[1],h.match(/const VERSIONSNUMMER = "(.*?)"/)[1]);
});
test("Räumliche Peilung in 14 Positionen, 40 cm bei 10 m",()=>{
 const r=solve(sweep());assert.equal(r.ok,true);close(r.center,10);close(r.bhd,40);close(r.basis,1.3);close(r.ratio,1);close(r.rms,0);
 assert.ok(r.auto);assert.ok(r.gap<2*Math.asin(.02));close(r.factor,r.center/r.here);
});
test("Der virtuelle Spalt korrigiert Vor- und Rückschritt und lässt k konstant",()=>{
 for(const a of [5,10,20])close(Math.sin(F.adjusted(4,10,a)/2)*a,.2);
 assert.equal(F.adjusted(4,100,1),null);
});
test("Fehlende Parallaxe, nur Vorwärtsbewegung und unzureichende Basis verwerfen",()=>{
 for(const arr of [sweep().slice(0,5),sweep().map((_,i)=>q(0,i*.1)),sweep().map((_,i)=>q(.02*i)),sweep(50)])assert.equal(solve(arr).ok,false);
});
test("Fehlpeilung in der Serie ist robust, Wechsel des aktuellen Zieles sperrt Merken",()=>{
 const a=sweep();a[6]={...a[6],dx:.6,dz:-.8};const r=solve(a);
 assert.ok(r.ok);assert.equal(r.n,13);close(r.center,10);
 a[a.length-1]={...a.at(-1),dx:.6,dz:-.8};assert.equal(solve(a).ok,false);
});
test("Ohne AR-Kanten nur Entfernung, außer bei unabhängigem Winkel am Punkt",()=>{
 const a=sweep().map(({width,...x})=>x);
 assert.equal(solve(a).bhd,null);assert.equal(solve(a,2*Math.asin(.02)).bhd,40);assert.equal(solve(a,.04).auto,false);
});
test("Kamerasicht wird horizontal projiziert, fast senkrechte Sicht verworfen",()=>{
 const m=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,3,1];
 close(F.angle(F.ray(m,-.02),F.ray(m,.02)),2*Math.atan(.02));
 m[10]=0;assert.equal(F.ray(m),null);
});
test("Lokales Modell verwendet nur bestätigte Referenzen ähnlicher Optik, ohne Selbstbezug",()=>{
 const rows=Array.from({length:6},(_,i)=>paired(i));const x=rows[0];close(F.raw(x),40);
 const fit=F.model(rows,x);assert.equal(fit.n,5);close(fit.estimate,41);
 const old=F.model(rows,x).estimate;x.bhd_cm=68;assert.equal(F.model(rows,x).estimate,old);
 rows[4].fc_ref=0;assert.equal(F.model(rows,x).estimate,null);
 rows[4].fc_ref=1;rows[1].mb_f_px=1130;rows[2].mb_neigung_grad=null;rows[3].bhd_quelle="berechnet";
 assert.equal(F.model(rows,x).n,2);
});
// Mitschnittwerte aus matom-642/Bosch-GLM-BLE, python/tests/test_protocol.py (68bc3c3).
const bytes=s=>Buffer.from(s.replaceAll(" ",""),"hex");
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const beat=bytes("c011003a"),reply=bytes("001002014b0000000000000000000000000070");
const status=bytes("c0551002004b000000000000000000000000005a");
const failed=bytes("c05510fe0062000000803f000000000000000050");
const good=bytes("c05510060054008d97f23f00000000000000004a");
test("GLM: Heartbeat, Antwort, Status, Messfehler und Ergebnis im selben Empfang",()=>{
 const got=F.glmReceiver()(view(Buffer.concat([beat,reply,status,failed,good])),0);
 assert.deepEqual(got.map(e=>e.type),["heartbeat","reply","status","error","distance"]);
 assert.equal(got[2].on,false); assert.equal(got[4].counter,84);assert.equal(got[4].m,1.8952);
 for(const q of [beat,reply,status,failed])assert.equal(F.glm(view(q)),null);
});
test("GLM: CRC-Fehler verwirft den Paketrest, der nächste Empfang funktioniert",()=>{
 const receive=F.glmReceiver(),bad=Buffer.from(good);bad[7]^=1;
 assert.equal(F.glm(view(bad)),null);
 assert.deepEqual(receive(view(Buffer.concat([bad,good])),0),[{type:"crc"}]);
 assert.equal(receive(view(good),1)[0].m,1.8952);
 assert.equal(F.crc8(bytes("c055020100")),0x1a);
});
test("GLM: alle Trennstellen eines Messpakets und Fragmentablauf",()=>{
 for(let i=1;i<good.length;i++){
   const receive=F.glmReceiver();
   assert.deepEqual(receive(view(good.subarray(0,i)),0),[]);
   assert.equal(receive(view(good.subarray(i)),100)[0].m,1.8952);
 }
 const receive=F.glmReceiver(); receive(view(good.subarray(0,5)),0);
 assert.deepEqual(receive(view(beat),1800),[{type:"heartbeat"}]);
});
test("GLM: Befehle zum Auslösen und Laserzustand aus Antwort und Ereignissen",()=>{
 // C0 56 01 00 1E (Messen wie Gerätetaste), C0 55 02 01 00 1A (Status) laut protocol.py.
 assert.equal(Buffer.from(F.GLM_MESSEN).toString("hex"),"c05601001e");
 assert.equal(Buffer.from(F.GLM_STATUS).toString("hex"),"c0550201001a");
 for(const c of [F.GLM_MESSEN,F.GLM_STATUS])assert.equal(F.crc8(c.subarray(0,c.length-1)),c[c.length-1]);
 const mit=(b,i,v)=>{const x=Buffer.from(b);x[i]=v;x[x.length-1]=F.crc8(x.subarray(0,x.length-1));return x;};
 // Mitschnitt-Antwort: Art 02, Laser 01 (an). Abgewandelt: Laser 00 (aus).
 const an=mit(status,4,1),replyAus=mit(reply,3,0);
 const got=F.glmReceiver()(view(Buffer.concat([reply,an,good])),0);
 assert.deepEqual(got.map(e=>[e.type,e.on]),[["reply",true],["status",true],["distance",false]]);
 assert.equal(F.glmReceiver()(view(replyAus),0)[0].on,false);
 assert.equal(F.glmReceiver()(view(bytes("000000")),0)[0].on,undefined);
});
test("GLM-Scan: Rohwert C0 40, Stämme im Ring, Abgleich mit dem Baumplot",()=>{
 assert.equal(Buffer.from(F.GLM_ROH).toString("hex"),"c04000ee");
 assert.equal(F.crc8(F.GLM_ROH.subarray(0,3)),0xee);
 // 0,05-mm-Schritte: 200000 Schritte = 10 m; 0 = keine Messung
 assert.equal(F.glmRohM([0x40,0x0d,0x03,0x00]),10);assert.equal(F.glmRohM([0,0,0,0]),0);assert.equal(F.glmRohM([1]),null);
 const reply=F.glmReceiver()(view(bytes("0004400d0300"+F.crc8(bytes("0004400d0300")).toString(16).padStart(2,"0"))),0)[0];
 assert.equal(reply.type,"reply");assert.equal(F.glmRohM(reply.data),10);
 // Ring alle 1°: Hintergrund 20 m, Stamm A bei 30° (6 m, 2 Treffer), Stamm B über 359°/0°/1° (8 m)
 const pts=[];for(let w=0;w<360;w++)pts.push({w,m:20});
 pts[30].m=6;pts[31].m=6.02;pts[359].m=8;pts[0].m=8.01;pts[1].m=8;pts[200].m=0;
 const st=F.scanStaemme(pts);
 assert.deepEqual(st.map(x=>[x.w,x.m,x.n]),[[0,8,3],[30.5,6,2]]);
 // Lücke im Ring zählt nicht als Sprung; zu breite Wand ist kein Stamm
 const wand=[];for(let w=100;w<160;w++)wand.push({w,m:5});assert.deepEqual(F.scanStaemme(wand),[]);
 const ab=F.scanAbgleich(st,[{nr:1,w:33,m:6.1},{nr:2,w:358,m:null},{nr:3,w:90,m:5}]);
 assert.deepEqual(ab.paare.map(x=>[x.nr,x.w_scan,x.dw,x.dm]),[[1,30.5,2.5,-0.1],[2,0,2,null]]);
 assert.deepEqual(ab.ohneScan,[3]);assert.equal(ab.ohneBaum.length,0);
});
test("Rundumscan am Baumplot ausrichten: Kompass 12° falsch, Standpunkt 0,3 m O / 0,2 m S",()=>{
 const rad=Math.PI/180,baeume=[{nr:1,w:30,m:6},{nr:2,w:120,m:9},{nr:3,w:250,m:4},{nr:4,w:300,m:7},{nr:5,w:80,m:null}];
 const st=baeume.filter(b=>b.m).map(b=>{const x=b.m*Math.sin(b.w*rad)-.3,y=b.m*Math.cos(b.w*rad)+.2;return{w:((Math.atan2(x,y)/rad-12)%360+360)%360,m:Math.hypot(x,y)};});
 st.push({w:200,m:12});
 const r=F.scanAusrichten(st,baeume);
 assert.equal(r.drehung_grad,12);assert.equal(r.dx_m,.3);assert.equal(r.dy_m,-.2);assert.equal(r.n,4);assert.equal(r.rest_m,0);
 assert.equal(F.scanAusrichten([],baeume),null);
});
test("Bosch 0.2 – Einzelwert, falsche Kennung, Länge und Bereich",()=>{
 const d=new DataView(new ArrayBuffer(20));[192,85,16,6].forEach((v,i)=>d.setUint8(i,v));d.setFloat32(7,9.8,true);d.setUint8(19,F.crc8(new Uint8Array(d.buffer,0,19)));
 assert.equal(F.glm(d),9.8);assert.equal(F.glm(new DataView(new ArrayBuffer(10))),null);
 d.setFloat32(7,65,true);d.setUint8(19,F.crc8(new Uint8Array(d.buffer,0,19)));assert.equal(F.glm(d),null);
 d.setFloat32(7,9.8,true);d.setUint8(19,F.crc8(new Uint8Array(d.buffer,0,19)));d.setUint8(0,3);assert.equal(F.glm(d),null);
 close(F.horizontal(10,60,10),5.05);assert.equal(F.horizontal(12,82,0),null);
});
test("7 m gilt einschließlich, 30 cm ausschließlich. Halbe und unsichere Bäume bleiben prüfbar",()=>{
 const x={bhd_cm:40,bhd_quelle:"kluppe",mb_rinde_h_m:6.8,zaehlung:1};
 assert.equal(F.category(x),"in");assert.equal(F.category({...x,bhd_cm:30}),"aus");
 assert.equal(F.category({...x,mb_rinde_h_m:6.81}),"aus");
 for(const y of [{...x,zaehlung:.5},{...x,bhd_quelle:"berechnet"},{...x,mb_rinde_h_m:null},{...x,bhd_cm:null}])assert.equal(F.category(y),"prüfen");
 const r=F.seven({k:4},[x,{...x,mb_rinde_h_m:3,bhd_cm:50}]);close(r.dg,Math.sqrt(2050));close(200*Math.sqrt(r.G/(Math.PI*r.N)),r.dg);
 assert.equal(r.coverage,true);assert.equal(F.seven({k:5},[x]).coverage,false);assert.equal(F.seven({k:4,hang_grad:20},[x]).coverage,false);
});
test("AR- und Laserfelder bleiben auch mit Dezimalkomma erhalten",()=>{
 const x={...paired(1),...F.arFields(solve(sweep()),1797121500000),fc_laser_m:9.8,fc_offset_cm:0,fc_laser_grad:0,fc_quelle:"bosch",fc_ble_ms:1797121500000,fc_alt_json:JSON.stringify({sp:'Kiefer; "Feld"',az:0})};
 const t=CSV.schreiben(M.spalten,[M.ausgabe(x)]),row=CSV.lesen(t).zeilen[0],zahl=k=>Number(String(k).replace(",","."));
 const b=M.einlesen(row,zahl);for(const n of F.keys)assert.equal(b[n],x[n],n);
 assert.equal(M.einlesen({},zahl).fc_ref,undefined);assert.throws(()=>M.einlesen({...row,fc_ar_basis_m:"-3"},zahl));
});


test("Der installierte Name bleibt ForestCheck, auch wenn die Testversion wechselt",()=>{
  const m=JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name,"ForestCheck");
  assert.equal(m.short_name,"ForestCheck");
  for (const page of [h,read("index.html")]) {
    assert.match(page,/<title>ForestCheck<\/title>/);
    for(const k of ["apple-mobile-web-app-title","application-name"])
      assert.ok(page.includes('<meta name="'+k+'" content="ForestCheck">'));
  }
  assert.equal(m.start_url,"./wzp.html");
  assert.equal(m.scope,"./");
  assert.ok(h.includes('href="./wzp.html?beispiel=1"'));
  for(const key of ["wzp.test.mb.demo.v1","wzp.test.mb.demo.rinde.v1","wzp.test.mb.demo.geraet.v1"])assert.ok(h.includes(key));
});

test("Kopfzeile und Handbuch zeigen die Versionsnummer ohne Testmarke", () => {
  const version = h.match(/const VERSIONSNUMMER = "([^"]+)_FC"/)[1];
  const header = h.match(/<header class="kopf">[\s\S]*?<\/header>/)[0];
  for (const id of ["kopf-verfahren", "kopf-version"]) assert.ok(header.includes('id="' + id + '"'));
  assert.ok(h.includes("Version " + version + "<"));
  assert.ok(read("handbuch.html").includes("ForestCheck · " + version + "<"));
  for (const file of ["wzp.html", "index.html", "handbuch.html"]) {
    assert.doesNotMatch(read(file), /WZP Test|Test MB[12]|Testfassung|Testversion/i);
  }
  assert.ok(h.includes("Namensaktualisierung prüfen"));
});

const checkSource = h.slice(h.indexOf("  async function installationsnamePruefen()"), h.indexOf('  nameCheck.addEventListener('));
function namensprobe({online=true, fehler=false, lokal="ForestCheck", server="ForestCheck", andererBereich=false, neu=false}={}) {
  const scope = "https://wald.invalid/app/";
  const aufrufe = [];
  const reg = {
    scope: andererBereich ? "https://wald.invalid/" : scope,
    active: {scriptURL: scope + "sw.js"},
    async update() { aufrufe.push("update"); if (neu) this.installing = {}; }
  };
  const nav = {onLine:online, serviceWorker:{getRegistration:async () => reg}};
  const hole = async (url, opts) => {
    assert.equal(url, "./manifest.webmanifest");
    const vergleich = opts.headers?.["X-ForestCheck"] === "name";
    aufrufe.push(vergleich ? "server" : "lokal");
    if (vergleich && fehler) throw TypeError("ohne Netz");
    return {ok:true, json:async () => ({name:"ForestCheck", short_name:vergleich ? server : lokal})};
  };
  const start = new Function("window", "location", "navigator", "fetch",
    checkSource + "\nreturn installationsnamePruefen();");
  return {aufrufe, ergebnis:start({isSecureContext:true}, new URL("wzp.html?beispiel=1", scope), nav, hole)};
}

test("Namensprüfung aktualisiert nur den eigenen Worker und meldet ausstehende Updates", async () => {
  const normal = namensprobe(), fremd = namensprobe({andererBereich:true}), neu = namensprobe({neu:true});
  assert.match(await normal.ergebnis, /^Name und Kurzname/);
  assert.deepEqual(normal.aufrufe, ["server", "update", "lokal"]);
  assert.match(await fremd.ergebnis, /^Name und Kurzname/);
  assert.deepEqual(fremd.aufrufe, ["server", "lokal"]);
  assert.match(await neu.ergebnis, /neue Fassung/);
});

test("Fehlendes Netz und unterschiedliche Namen auf Server und Gerät werden getrennt gemeldet", async () => {
  const offline = namensprobe({online:false});
  assert.match(await offline.ergebnis, /^Offline geprüft/);
  assert.deepEqual(offline.aufrufe, ["lokal"]);
  assert.match(await namensprobe({fehler:true}).ergebnis, /^Offline geprüft/);
  assert.match(await namensprobe({lokal:"Alt"}).ergebnis, /weicht von ForestCheck ab/);
  assert.match(await namensprobe({server:"Alt"}).ergebnis, /auf dem Server passen nicht/);
});

test("7-m-Auswahl: BHD-Schwelle frei wählbar, Standard 30 cm",()=>{
 const x={zaehlung:1,bhd_cm:25,bhd_quelle:"kluppe",mb_rinde_h_m:5};
 assert.equal(F.category(x),"aus");assert.equal(F.category(x,20),"in");assert.equal(F.category({...x,bhd_cm:20},20),"aus");
 assert.equal(F.schwelle(undefined),30);assert.equal(F.schwelle(3),30);assert.equal(F.schwelle(40),40);
 const r=F.seven({k:1},[x,{...x,bhd_cm:18}],20);assert.equal(r.count,1);assert.equal(r.schwelle,20);assert.equal(r.coverage,true);
 assert.equal(F.seven({k:4},[x],20).coverage,false);assert.equal(F.seven({k:4},[x]).count,0);
});
test("Modellprüfung: Bias, MAE, RMSE, Ausfall (1.34.0, Beispiel aus dem Plan)",()=>{
 const bs=[1,2,3,4,5,6].map(i=>({...paired("b"+i),punktId:"p",baumart:"RBU"}));
 const t=F.pruefTabelle(F.pruefPaare(bs));
 const roh=t.find(z=>z.verfahren==="roh"),m1=t.find(z=>z.verfahren==="median1");
 assert.equal(roh.n,6);close(roh.bias,-2);close(roh.mae,2);close(roh.rmse,2);assert.equal(roh.ausfall,0);
 assert.equal(m1.n,6);close(m1.bias,-1);close(m1.rmse,1);
 // Ein Baum ohne stabile Messung ist ein Ausfall
 const b7={...paired("b7"),punktId:"p",mb_status:"instabil"};
 const r2=F.pruefTabelle(F.pruefPaare([...bs,b7])).find(z=>z.verfahren==="roh");assert.equal(r2.ausfall,1);close(r2.ausfallquote,1/7);
 // Gruppen nach BHD-Klasse
 assert.deepEqual(F.pruefTabelle(F.pruefPaare(bs),"bhdKlasse").map(z=>z.gruppe),["> 40 cm","> 40 cm"]);
 const f=F.fehler([{ist:10,soll:12},{ist:14,soll:12},{ist:null,soll:12}]);
 close(f.bias,0);close(f.mae,2);close(f.rmse,2);assert.equal(f.ausfall,1);
});
test("Modellprüfung: Grenzbaum-Vierfeldertafel Kluppe gegen optisch (1.34.0)",()=>{
 // Achse 10 m, k = 4: Grenz-BHD 40 cm. Kluppe 42 zählt, optisch 40 zählt knapp (10 ≤ 10); schmalerer Winkel (38 cm) zählt optisch nicht.
 const p={id:"p",k:4,hang_grad:0};
 const t=F.grenzTafel([p],[{...paired("a"),punktId:"p"},{...paired("b"),punktId:"p",mb_winkel_rad:2*Math.asin(.019)}],W.grenzRadiusPunkt);
 assert.equal(t.n,2);assert.equal(t.beide,1);assert.equal(t.nurRef,1);
});
test("Modellprüfung: Abstand der App gegen Maßband (1.34.2)",()=>{
 const f=F.abstandFehler([{abstand_h_m:10.2,ref_abstand_m:10},{abstand_h_m:7.8,ref_abstand_m:8},{ref_abstand_m:5},{abstand_h_m:3}]);
 assert.equal(f.n,2);assert.equal(f.ausfall,1);close(f.bias,0);close(f.mae,.2);close(f.rmse,.2);
});
test("GLM: Funktionen mit Winkel (Kennung 0x29), Teilstrecke (5) und Laser an (1), Mitschnitt 16.12.",()=>{
 const an=bytes("c05510010184000000000000000000000000006a"),teil=bytes("c05510050083 00e848663f0000000000000000ea".replace(/ /g,""));
 const winkel=bytes("c05510290086 00b780ff3ffed40c4060fb81424 2".replace(/ /g,""));
 const got=F.glmReceiver()(view(Buffer.concat([an,teil,winkel])),0);
 assert.deepEqual(got.map(e=>e.type),["status","distance","winkel"]);
 assert.equal(got[0].on,true); assert.equal(got[1].m,0.8995);
 assert.equal(got[2].m,2.2005); assert.equal(got[2].grad,64.99); assert.equal(got[2].erg,1.9961);
});
