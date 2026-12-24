const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=path=>fs.readFileSync(path,'utf8');
function sharedCopy(){return vm.runInNewContext('('+read('app/src/main/assets/web/app.js').match(/const strings = (\{[\s\S]*?)\n  const icons/)[1].replace(/;\s*$/,'')+')');}
function complete(copy,allowed=new Set()){
 assert.deepEqual(Object.keys(copy.es).sort(),Object.keys(copy.en).sort());
 for(const key of Object.keys(copy.en)){
  assert.ok(copy.en[key]&&copy.es[key],key);
  if(!allowed.has(key))assert.notEqual(JSON.stringify(copy.es[key]),JSON.stringify(copy.en[key]),'Untranslated Spanish: '+key);
 }
}
test('Shared interface has complete, distinct English and Spanish translations',()=>{
 const copy=sharedCopy();complete(copy);
 const source=read('app/src/main/assets/web/app.js')+read('app/src/main/assets/web/dictation.js');
 for(const [,key] of source.matchAll(/\bt\('([^']+)'\)/g))assert.ok(key in copy.en,'Missing UI key: '+key);
});
test('Both languages show the Android release version in the shared interface',()=>{
 const version=read('app/build.gradle').match(/versionName\s+'([^']+)'/)[1];
 const copy=sharedCopy();
 for(const locale of ['en','es'])assert.ok(copy[locale].version.includes('Brújula '+version+' '));
});
test('The website offers the stable APK and its checksum even without JavaScript',()=>{
 const html=read('docs/index.html');
 const apk='https://github.com/anderrow/brujula/releases/latest/download/Brujula.apk';
 const links=Array.from(html.matchAll(/<a\b[^>]*\bdata-download\b[^>]*>/g),match=>match[0]);
 assert.equal(links.length,2);
 for(const link of links)assert.ok(link.includes('href="'+apk+'"'));
 assert.ok(html.match(/<a\b[^>]*\bdata-checksum\b[^>]*>/)[0].includes('href="'+apk+'.sha256"'));
});
test('Website translations cover every marked element and include native installation',()=>{
 const context={window:{}};vm.runInNewContext(read('docs/translations.js'),context);
 const copy=context.window.BRUJULA_TRANSLATIONS;complete(copy);
 for(const [,key] of read('docs/index.html').matchAll(/data-i18n(?:-aria|-alt)?="([^"]+)"/g))assert.ok(key in copy.es,key);
 assert.match(copy.es.iphoneDownload,/iPhone/);assert.match(copy.es.demoFoot,/español/);
});
test('Generated browser app retains Spanish and language selection',()=>{
 const source=read('docs/web-app/app.js');assert.match(source,/es: \{/);
 for(const locale of ['es','en'])assert.ok(source.includes('data-lang="'+locale+'" lang="'+locale+'"'));
 assert.doesNotMatch(source,/if\s*\(web\)\s*state\.locale\s*=\s*'en'/);
 for(const area of ['Salud','Trabajo','Finanzas','Familia','Amistades','Pareja','Ocio','Crecimiento'])assert.ok(read('docs/web-app/core.js').includes(area));
});
test('The download page names the actual opt-in switch and the privacy policy explains the public request',()=>{
 const context={window:{}};
 vm.runInNewContext(read('docs/translations.js'),context);
 vm.runInNewContext(read('app/src/main/assets/web/privacy-copy.js'),context);
 for(const locale of ['es','en']){
  const site=context.window.BRUJULA_TRANSLATIONS[locale];
  assert.ok(site.updateTip?.includes(sharedCopy()[locale].updatesLabel));
  assert.ok(site.faqLatestBody.includes('TestFlight'));
  const policy=context.window.BrujulaPrivacy[locale];
  assert.ok(policy.sections.some(([,body])=>body.includes('GitHub')&&body.includes('IP')&&body.includes('Android')));
 }
});
test('Privacy paragraphs are translated in both locales',()=>{
 const context={window:{}};vm.runInNewContext(read('app/src/main/assets/web/privacy-copy.js'),context);
 const {en,es}=context.window.BrujulaPrivacy;assert.equal(en.sections.length,es.sections.length);
 en.sections.forEach((section,index)=>section.forEach((text,column)=>assert.notEqual(text,es.sections[index][column])));
 assert.notEqual(en.updated,es.updated);
});
