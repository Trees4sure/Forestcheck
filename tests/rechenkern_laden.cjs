/* Liest die Berechnungen direkt aus der angegebenen HTML-Datei.
   Aufruf zum Vergleich zweier Stände: node tests/vergleich.cjs alt.html wzp.html */
"use strict";
const fs = require("node:fs");
function rechenstand(datei) {
  const html = fs.readFileSync(datei, "utf8");
  const block = html.split("/* <wzp-calc> */")[1].split("/* </wzp-calc> */")[0];
  const api = new Function(block + "\nreturn {WZP,MESSUNG,CSV,ORT};")();
  const { WZP, MESSUNG } = api;
  const code = html.match(/  function laserRechnen\(\) \{[\s\S]*?\n  \}\r?\n/)[0];
  // Aufgerufene Originalfunktion aus der Oberfläche, simulierte Felder statt Kamera und DOM.
  const laser = new Function("MESSUNG","WZP","abstand","grad","kluppe","kanten",[
    'const p={k:4}, aktPunkt=()=>p, geraet={bhd_berechnen:true}, fPx=()=>1200, fadenkreuzPos=()=>[0];',
    'const kam={modus:"laser",angehalten:true,neigungStand:grad,taps:kanten.map(x=>[x,0])};',
    'const zahlLesen=x=>x===""?null:Number(x), fmt=(x,n)=>Number(x).toFixed(n);',
    'const felder={"k-abstand":{value:abstand},"k-bhd":{value:kluppe??""}}, $=id=>felder[id]||(felder[id]={});',
    'let laserErgebnis=null;',code,'laserRechnen();return laserErgebnis;'
  ].join("\n"));
  function probe(D=9,d=40,grad=30,kluppe=null) {
    // Unabhängige Vorwärtsprojektion der Tangenten an einen senkrechten Kreiszylinder.
    const r=d/200, a=grad*Math.PI/180, c=Math.cos(a);
    const z=D-r*r/D, x=Math.sqrt(z*(D-z)), y=Math.tan(a)*z;
    const px=1200*x/(z*c+y*Math.sin(a));
    const s=(D-r)/c;
    return {s, laser:laser(MESSUNG,WZP,s,grad,kluppe,[-px,px]),
      peil:MESSUNG.bhdAusAbstand(D-r,grad,2*Math.atan(px/1200))};
  }
  return {...api,probe};
}
module.exports=rechenstand;
if (require.main===module) for (const datei of process.argv.slice(2)) {
  const {WZP,probe}=rechenstand(datei), p={id:"p",punkt:1,k:4};
  const b=["RBU","BAH"].map(baumart=>({baumart,punktId:"p",bhd_cm:30,hoehe_m:26,zaehlung:1}));
  const e=WZP.bestandAuswerten([p],b,()=>0.48,2);
  const paare=[5,20,45].map((h,i)=>({d:30+i/100,h}));
  const h=WZP.oberhoehe([{n:100,h:25,baum:{bhd_cm:30}},{n:null,h:30,baum:{bhd_cm:null}}],1);
  let vkFehler=0, zuWenig=0;
  for (const ziel of [10,15,20]) for(let i=1;i<=1000;i++) {
    const vk=i/10, n=WZP.noetigePunkte(vk,ziel);
    const halb=n=>WZP.tQuantil975(n-1)*vk/Math.sqrt(n);
    if(halb(n)>ziel){zuWenig++;vkFehler++} else if(n>2&&halb(n-1)<=ziel) vkFehler++;
  }
  console.log(datei, {
    punkte:[5,8,10].map(v=>WZP.noetigePunkte(v,10)),
    vkFehler,zuWenig,oberhoehe:h,kurve:WZP.hoehenkurveAnpassen(paare),
    fhAnteil:e.fhAnteil, FH:e.jeArt.map(a=>[a.art,a.fh,a.vFH]),gesamt:e.st.VFH?.mittel??null,
    laser:probe(),kluppe:probe(9,40,30,40).laser,
    grenzfall:probe(10.01,40,30,40).laser
  });
}
