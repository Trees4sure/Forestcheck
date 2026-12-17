#!/usr/bin/env node
'use strict';
// ForestCheck – Release-Versionen synchronisieren, ohne Messlogik zu ändern.
// Node.js >= 20, keine npm-Abhängigkeiten.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const files = ['wzp.html', 'sw.js', 'index.html', 'manifest.webmanifest', 'handbuch.html', 'README.md', 'tests/mehrbild.test.js'];
const token = String.raw`\d+\.\d+\.\d+_FC`;
const vpat = /^\d+\.\d+\.\d+(?:_FC)?$/;
const help = `ForestCheck Release\n  node tools/release.js --check\n  node tools/release.js 1.32.3\n  node tools/release.js 1.32.3 --apply [--note "Beschreibung"]\n  node tools/release.js 1.32.2 --apply   (aktuellen Stand reparieren)\n\nOhne --apply: Vorschau. Mit --apply: Änderungen und anschließend vorhandene Node-Tests. Kein Commit, kein Push.\n--check: Versionskonsistenz prüfen (Exitcode 1 bei Abweichung).`;
function fail(s) { throw new Error(s); }
function replaceChecked(s, regex, replacement, expected, label) {
  const count = [...s.matchAll(regex)].length;
  if (count !== expected) fail(`${label}: ${count} statt ${expected} erwarteter Treffer. Keine automatische Änderung; Struktur prüfen.`);
  return s.replace(regex, replacement);
}
function cmp(a,b) {
  const aa=a.split('_')[0].split('.').map(Number),bb=b.split('_')[0].split('.').map(Number);
  for(let i=0;i<3;i++) if(aa[i]!==bb[i]) return Math.sign(aa[i]-bb[i]);
  return 0;
}
function main() {
  const args=process.argv.slice(2);
  if (!args.length || args.includes('--help') || args.includes('-h')) { console.log(help); return; }
  const check=args.includes('--check'), apply=args.includes('--apply');
  let input, note;
  for(let i=0;i<args.length;i++) {
    const a=args[i];
    if(a==='--check'||a==='--apply') continue;
    if(a==='--note') { if(note!==undefined || !args[i+1] || args[i+1].startsWith('--')) fail('--note benötigt einen Text.'); note=args[++i]; continue; }
    if(input!==undefined || !vpat.test(a)) fail(`Unbekanntes Argument: ${a}`);
    input=a;
  }
  if(check && (apply || input || note!==undefined)) fail('--check steht allein.');
  if(!check && !input) fail('Zielversion fehlt.');
  if(note!==undefined && /[\r\n]/.test(note)) fail('Release-Notiz muss einzeilig sein.');
  const original=Object.fromEntries(files.map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]));
  const matches=[...original['wzp.html'].matchAll(new RegExp(`const VERSIONSNUMMER = "(${token})";`,'g'))];
  if(matches.length!==1) fail('Zentrale App-Versionsnummer nicht eindeutig gefunden.');
  const current=matches[0][1];
  const next=check?current:input.replace(/_FC$/,'')+'_FC';
  if(cmp(next,current)<0) fail(`Downgrade ${current} -> ${next} nicht erlaubt.`);
  if(note!==undefined && next===current) fail('Release-Notiz nur bei neuer App-Version angeben.');
  const out={...original};
  const update=(f,regex,repl,n,label)=>{out[f]=replaceChecked(out[f],regex,repl,n,`${f}: ${label}`);};
  const iconCounts={'index.html':2,'wzp.html':4,'handbuch.html':2,'manifest.webmanifest':3};
  for(const [f,n] of Object.entries(iconCounts)) {
    update(f,new RegExp(`(icons/[a-z0-9-]+\\.png\\?v=)${token}`,'g'),(_,p)=>p+next,n,'Icon-URLs');
  }
  update('wzp.html',new RegExp(`(const VERSIONSNUMMER = ")${token}(";)`,'g'),(_,a,b)=>a+next+b,1,'App-Version');
  update('wzp.html',new RegExp(`(Test MB1 · )${token}(?=</strong>)`,'g'),(_,p)=>p+next,1,'Speicherhinweis');
  update('handbuch.html',new RegExp(`(WZP Test · )${token}`,'g'),(_,p)=>p+next,3,'Handbuch-Titel');
  // Falls schon ein separater Cache-Refresh existiert: bei neuer Version normalisieren,
  // bei --check oder Reparatur derselben Version die gültige Revision beibehalten.
  update('sw.js',new RegExp(`(const VERSION = PRAEFIX \\+ ")(${token})(-r[1-9]\\d*)?(";)`,'g'),(_,a,base,rev,b)=>a+next+(base===next?(rev||''):'')+b,1,'Cache-Version');
  const cacheVersion=out['sw.js'].match(new RegExp(`const VERSION = PRAEFIX \\+ "(${token}(?:-r[1-9]\\d*)?)";`))[1];
  update('README.md',new RegExp('(`wzp\\.html` ist die Testfassung MB1 \\(`)'+token+'(`\\)\\.)','g'),(_,a,b)=>a+next+b,1,'aktuelle Testfassung');
  // Versionshistorie niemals global ersetzen. Optional einen neuen Eintrag einfügen.
  if(note!==undefined){
    const newline=out['README.md'].includes('\r\n')?'\r\n':'\n';
    if(out['README.md'].includes(`**${next}**`)) fail('Release-Notiz für diese Version existiert bereits.');
    update('README.md',/^## Versionen[ \t]*\r?\n/gm,m=>m+newline+`- **${next}** ${note}`+newline,1,'Versionshistorie');
  }
  const test='tests/mehrbild.test.js';
  update(test,new RegExp(`(aktiv=praefix\\+")${token}(?:-r[1-9]\\d*)?(";)`,'g'),(_,a,b)=>a+cacheVersion+b,1,'erwarteter Cache');
  update(test,new RegExp(`(App, Startdatei, Handbuch und Manifest tragen )${token}`,'g'),(_,p)=>p+next,1,'Testname');
  update(test,/(assert\.match\(read\(name\),\/)\d+\\\.\d+\\\.\d+_FC(\/\);)/g,(_,a,b)=>a+next.replace(/\./g,'\\.')+b,1,'Versionsregex');
  update(test,new RegExp(`(assert\\.equal\\(url\\.searchParams\\.get\\("v"\\),")${token}("\\);)`,'g'),(_,a,b)=>a+next+b,1,'erwartete Icon-Version');
  // Manifest prüfen; Dateinamen und Größen nicht verändern.
  const manifest=JSON.parse(out['manifest.webmanifest']);
  for(const icon of manifest.icons){
    if(!icon.src.endsWith('?v='+next)) fail('Inkonsistente Manifest-Icon-Version: '+icon.src);
    if(!fs.existsSync(path.join(root,icon.src.split('?')[0]))) fail('Icon fehlt: '+icon.src);
  }
  const changes=files.filter(f=>out[f]!==original[f]);
  console.log(`App: ${current} -> ${next}\nCache: ${cacheVersion}`);
  for(const f of files) console.log(`${changes.includes(f)?'ÄNDERN ':'OK      '} ${f}`);
  if(check){ if(changes.length){console.error('Inkonsistenter Versionsstand. Reparatur: node tools/release.js '+current+' --apply');process.exitCode=1;} return; }
  if(!apply){console.log('\nVorschau – keine Dateien geändert. Mit --apply übernehmen.');return;}
  // Erst nach vollständiger Vorprüfung schreiben; bei Schreib- oder Testfehler zurückrollen.
  const written=[];
  try {
    for(const f of changes){written.push(f);fs.writeFileSync(path.join(root,f),out[f],'utf8');}
    const result=spawnSync(process.execPath,['--test','tests/mehrbild.test.js','tests/wzp_calc.test.js'],{cwd:root,stdio:'inherit'});
    if(result.error) throw result.error;
    if(result.status!==0) fail(`Tests fehlgeschlagen (Exitcode ${result.status}).`);
  } catch(e) {
    for(const f of written)fs.writeFileSync(path.join(root,f),original[f],'utf8');
    throw new Error(`${e.message} Änderungen des Release-Skripts zurückgesetzt.`);
  }
  console.log('\nRelease vorbereitet. Tests bestanden. Änderungen prüfen, dann selbst committen und pushen.');
}
try {main();} catch(e) {console.error('FEHLER: '+e.message);process.exitCode=1;}
