'use strict';
/* The look of the hero (owner 2026-12-24): five pictures for each gender of every race and class of the game, a kept choice, old saves. */
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const load=require('./lib_engine_load.cjs'),ui=load.source('src/scripts/script-06.txt'),gallery=load.source('src/scripts/script-08.txt');
const a=ui.indexOf('  var heroFigures;'),b=ui.indexOf('  function setHeroLook(',a),end=ui.indexOf('\n',ui.indexOf('  function cleanLook(',b));assert.ok(a>=0&&b>a&&end>b);
const r=ui.indexOf('  const RACES = {'),races=ui.slice(r,ui.indexOf('\n  };',r)+5);
const c={document:{getElementById:id=>id==='looks-look-data'?{textContent:gallery}:null}};vm.createContext(c);
vm.runInContext(races+ui.slice(a,end)+';this.RACES=RACES;this.api={heroLooks,heroLookAt,setHeroLook,cleanLook};',c);const {heroLooks,heroLookAt,setHeroLook,cleanLook}=c.api,plain=x=>JSON.parse(JSON.stringify(x));
let n=0;
for(const race of Object.keys(c.RACES))for(const cls of c.RACES[race].classes){
  const all=heroLooks({race,cls});assert.equal(all.length,10,race+' '+cls);assert.equal(new Set(all.map(l=>l.src)).size,10);
  for(const gender of ['male','female'])assert.deepEqual(plain(heroLooks({race,cls,gender})).map(l=>l.id),[1,2,3,4,5].map(k=>gender+'-'+k));
  for(const l of all){const key=/^data:image\/webp;base64,__AZEROT_HTML_ASSET_([a-f0-9]{64})__$/.exec(l.src);assert.ok(key,l.src);assert.ok(fs.existsSync(path.join(__dirname,'..','src/html-assets',key[1]+'.b64')));n++;}
}
// the choice is the only change of the hero; an unknown or missing look shows the first picture
const h={race:'human',cls:'warrior',gear:{},items:{1:2}},looks=heroLooks(h);assert.equal(heroLookAt(h,looks),0);assert.equal(heroLookAt({look:'x'},looks),0);
setHeroLook(h,looks[6]);assert.deepEqual(plain(h),{race:'human',cls:'warrior',gear:{},items:{1:2},look:'female-2'});assert.equal(heroLookAt(h,looks),6);
// the save: an old hero stays without the fields, foreign values are dropped, the look follows the gender chosen at creation
for(const [from,to] of [[{},{}],[{look:'female-2'},{look:'female-2'}],[{gender:'male',look:'male-5'},{gender:'male',look:'male-5'}],[{gender:'male',look:'female-2'},{gender:'male'}],[{gender:'x',look:'male-6'},{}],[{look:{}},{}]])assert.deepEqual(plain(cleanLook(from)),to,JSON.stringify(from));
// cleanChar runs while the script loads: the lists must stand above it, or every hero of an old save is lost
assert.ok(ui.includes('cleanLook(h)'));assert.ok(a<ui.indexOf('  function cleanChar('),'the look lists are declared before the saves are read');
console.log('Hero looks: '+n+' figures, ten for a hero of an old save and five for a chosen gender; the save keeps only known values.');
