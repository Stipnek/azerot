"""The effects of the others are drawn dimmer (src/core/spell-fx.js, SOFT). The dimming is done with destination-out, because destination-in costs a
layer of the size of the canvas in every frame of a big fight. The picture must stay the same to the last bit: every recipe, the two ways side by side."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later
src=Path('src/core/spell-fx.js').read_text(encoding='utf-8')
JS="""(src)=>{const NEW=src,cut="g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1 - SOFT;";if(src.split(cut).length!==2)throw 'the dimming line';
 const OLD=src.replace(cut,"g.globalCompositeOperation = 'destination-in'; g.globalAlpha = SOFT;");
 const U={me:[206,645],a:[206,425],b:[99,425],c:[313,425]},unit=id=>({id,x:U[id][0],y:U[id][1],r:32});let seed;Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
 const make=s=>{const fx=(0,eval)(s)(unit),c=document.createElement('canvas');c.width=390;c.height=844;return {fx,g:c.getContext('2d',{willReadFrequently:true})}},A=make(OLD),B=make(NEW);
 let most=0,px=0,seen=0,shots=0;
 Object.keys(A.fx.skills).forEach((id,n)=>{const shot=[A,B].map(({fx,g})=>{seed=n+7;fx.clear();const out=[];const s=fx.skills[id];fx.soft=true;fx.cast('me',id,.4);for(let i=0;i<4;i++)fx.step(1/30);
   const t=s.beam||s.rain?(fx.channel(id,'me',['a','b'],1),0):fx.launch(id,'me',s.me?['me']:['a','b']);for(let i=0;i<5;i++)fx.step(1/30);(s.me?['me']:['a','b']).forEach(x=>fx.land(id,'me',x,{crit:true}));fx.soft=false;fx.land('fireball','me','c');
   for(let i=0;i<6;i++){fx.step(1/30);if(i%3===2)for(const l of ['under','over']){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,390,844);fx.draw(g,l);out.push(g.getImageData(0,0,390,844).data)}}return out});
  shot[0].forEach((a,k)=>{const b=shot[1][k];shots++;
   for(let i=0;i<a.length;i+=4){if(!a[i+3]&&!b[i+3])continue;seen++;
    let d=0;for(let j=0;j<4;j++){const A1=j===3?a[i+3]:a[i+j]*a[i+3]/255,B1=j===3?b[i+3]:b[i+j]*b[i+3]/255;d=Math.max(d,Math.abs(A1-B1))}d=Math.round(d);if(d)px++;if(d>most)most=d}})});
 return {most,px,seen,shots}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=game_clock(b.new_page()); pg.goto('about:blank'); r = pg.evaluate(JS, src); b.close()
assert r['shots'] > 1000 and r['seen'] > 1e6, ('the recipes are drawn', r)
assert not r['px'], ('the dimmed effects look the same', r)
print('Dimmed effects: the same picture in', r['shots'], 'shots,', r['seen'], 'painted points')
