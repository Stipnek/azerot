'use strict';
/* The loot of a fight and the reward of a quest are one list (lootBoxHtml, script-06/310): a WoW item row per item already in the bag, a tap opens its card.
   The trophies of a run that are not in the bag keep the row with the details behind a tap (azItemReceiptHtml, compact). */
const vm=require('node:vm'),assert=require('node:assert/strict');
const source=require('./lib_engine_load.cjs').source('src/scripts/script-06.txt');
new vm.Script(source);
const start=source.indexOf('  function azItemReceiptHtml('),end=source.indexOf('  function turnIn(',start);
assert.ok(start>=0&&end>start);
const c={B:require('./lib_engine_load.cjs')(),S:{hero:{}},mark:'',gearMark:()=>c.mark,gearWearKey:()=>null,azGearRemoving:()=>false,azItemIconHtml:()=>'<svg></svg>',esc:s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))};
vm.createContext(c);const at=source.indexOf('  const GEAR_MARK ='),to=source.indexOf('  /* Ячейка для кнопки',at);assert.ok(at>=0&&to>at);
vm.runInContext(source.slice(at,to)+source.slice(start,end),c);
const item={id:1,name:'Жилет Североземья · кольчуга',slot:'chest',label:'Грудь',questProfile:'mail:strength',requiredLevel:1,armorFlat:32,stamina:1,strength:1,color:'#1eff00'};
const box=(items,title)=>c.lootBoxHtml([{items,saved:true}],title);
assert.equal(box([]),'');assert.equal(c.lootBoxHtml([null]),'');
for(const count of [1,2,12]){
 const html=c.azItemReceiptHtml(item,count,true),row=box([{item,count}]);
 assert.ok(row.includes('data-loot="1" data-count="'+count+'"')&&row.includes('data-loot-open')&&row.includes(item.name)&&!row.includes('data-loot-wear')&&!/<details|Броня/.test(row));assert.equal(row.includes('<small>'+count+'</small>'),count>1);
 assert.ok(html.includes("<details class='ui-item'>")&&!/<details\b[^>]*\sopen(?:\s|=|>)/i.test(html));
 const summary=html.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/)[1];
 assert.ok(summary.includes(item.name)&&summary.includes('<svg'));
 assert.equal(summary.includes('<small>'),count>1,'the number is shown only for a stack, as in WoW');if(count>1)assert.ok(summary.includes('<small>'+count+'</small>'));
 assert.ok(!/Броня|Выносливость|Требуется уровень/.test(summary));
 for(const x of ['Броня +32','Выносливость +1','Сила +1','Требуется уровень 1'])assert.ok(html.includes(x),x);
 const full=c.azItemReceiptHtml(item,count);assert.ok(!full.includes('<details')&&full.includes('Броня +32'));
}
assert.ok(box([{item,count:1}]).includes('Добыча, уже в сумке')&&box([{item,count:1}],'Награда, уже в сумке').includes('Награда, уже в сумке'));
for(const [mark,sign,word] of [['up','▲',', лучше надетого'],['down','▼',', хуже надетого']]){c.mark=mark;const row=box([{item,count:1}]);assert.ok(row.includes('ui-cmp '+mark)&&row.includes(sign)&&row.includes(word)&&c.azItemReceiptHtml(item,1,true).includes(sign));}
c.mark='';assert.ok(!box([{item,count:1}]).includes('ui-cmp'));
const rows=html=>(html.match(/data-loot=/g)||[]).length;
assert.equal(rows(box([{item,count:1},{item:{...item,id:2,name:'Второй предмет'},count:3}])),2);
const same=box([{item,count:1},{item,count:3}]);assert.equal(rows(same),1);assert.ok(same.includes('<small>4</small>'));
const unsafe=box([{item:{...item,name:'<img src=x onerror=alert(1)>',color:'red;position:fixed'},count:1}]);
assert.ok(unsafe.includes('&lt;img')&&!unsafe.includes('<img')&&!unsafe.includes('red;position:fixed'));
console.log('Loot and reward list passed: collapsed details, icon, name, number of a stack, equal items in one row, escaping, both titles. HTML/VM only.');
