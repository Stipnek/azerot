"""What is on the own party in battle (owner 2026-12-30: «надо распределить, чтобы было понятно, что это хорошее, а что плохое повесили»), script-06/130 and 230.
Combined build, phone, isolated synthetic save, a party of five in the Deadmines. Real spells of Classic creatures are laid on the party; the kind is the Dispel of the base, the colours are DebuffTypeColor of 1.12.1.
- help is over the bars, three and «+N»; harm is under the figure, all of it, in the frame of its kind (owner: «хорошее сверху, плохое снизу»); the companions have both rows, not the hero alone;
- the rows of neighbours do not cover each other; the card has the harm first, with the name of its kind. Frames: test-results/party-auras."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, play_for, serve, settle, shown

srv = serve(); URL = 'http://127.0.0.1:%d/combined.html?testentry=1&testspeed=1&testwalk=8' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/party-auras'); OUT.mkdir(parents=True, exist_ok=True)
SPELLS = json.loads(Path('src/generated/classic-creature-spells.json').read_text(encoding='utf-8'))['spells']
POISON, CURSE, DISEASE, MAGIC, PLAIN = 744, 3105, 3150, 122, 6016
COLOUR = {'poison': 'rgb(0, 153, 0)', 'curse': 'rgb(153, 0, 255)', 'disease': 'rgb(153, 102, 0)', 'magic': 'rgb(51, 153, 255)', 'plain': 'rgb(204, 0, 0)'}
kind = lambda k: SPELLS[str(k)].get('dispel') or 'plain'
ON = [[POISON, CURSE], [DISEASE, PLAIN], [MAGIC, POISON], [], [POISON, CURSE, DISEASE, MAGIC, PLAIN]]
harm = [[dict({'kind': 'dot', 'flat': 1, 'mult': 1, 'sec': 90, 'dur': 90, 'spell': k, 'name': SPELLS[str(k)]['nameRu'], 'school': 'nature'}, **({kind(k): True} if kind(k) != 'plain' else {})) for k in l] for l in ON]
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}"
# The enemies hardly strike and cast nothing: only the harm of the test is on the party, and nobody of the party takes it off.
HOOK = """(harm)=>{const make=Battle.createBattle;Battle.createBattle=function(a){const s=make.call(this,Object.assign({},a,{seed:7}));if(a.preview||a.encounter==='test')return s;window.__st=s;s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=1;e.eskills=[]});return s};
 const step=Battle.step;Battle.step=function(s){const r=step.apply(this,arguments);if(s===window.__st)s.heroes.forEach((h,i)=>harm[i].forEach(f=>{if(!h.effects.some(x=>x.spell===f.spell))h.effects.push(Object.assign({src:s.enemies[0].id},f))}));return r}}"""
mate = lambda cls, sp, name: {'cls': cls, 'n': name, 'sp': sp, 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
MATES = {'g1': mate('priest', 'holy', 'Мирелла'), 'g2': mate('warrior', 'prot', 'Торбин'), 'g4': mate('mage', 'fire', 'Ианта'), 'g5': mate('paladin', 'ret', 'Галад')}
HERO = {'id': 'auras-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 30, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g2', 'g1', 'g4', 'g5'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'hogger': 1}, 'zone': 'westfall', 'at': 'deadm',
        'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': MATES}}
LOOK = """()=>__st.heroes.map(h=>{const t=document.getElementById('t-'+h.id),y=x=>x.getBoundingClientRect(),bar=y(t.querySelector('.bars')),face=y(t.querySelector('.tc'));
 const row=(q)=>[...t.querySelectorAll(q+' .bf')].map(b=>{const i=b.querySelector('.az-skill-icon'),r=y(b);return {more:i?'':b.textContent,frame:b.classList.contains('bad')?getComputedStyle(i).borderTopColor:'',box:[r.left,r.top,r.right,r.bottom]}});
 return {name:h.name,bar:bar.top,face:face.bottom,bad:row('.bgs'),good:row('.bfs')}})"""

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('landscape', 844, 390)):
        pg = game_clock(b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000); pg.evaluate(SEED, {'h': HERO, 'k': KEY}); pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate(HOOK, harm)
        pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')).click()
        # everybody is at his place: a warrior in his charge runs past the others
        play_for(pg, "(n)=>window.__st&&__st.heroes.length===5&&__st.heroes.every((h,i)=>{const t=document.getElementById('t-'+h.id);return t&&!t.getAnimations().length&&t.querySelectorAll('.bgs .bf').length===n[i]&&t.querySelectorAll('.bfs .bf img').length===3})", [len(l) for l in ON])
        pg.locator('#pause').click(); settle(pg); pg.screenshot(path=str(OUT / (name + '.png'))); look = pg.evaluate(LOOK)
        for who, on in zip(look, ON):
            assert sorted(x['frame'] for x in who['bad']) == sorted(COLOUR[kind(k)] for k in on), (name, who['name'], 'the frame is of the kind', who['bad'])
            assert all(x['box'][3] <= who['bar'] + 4 for x in who['good']) and all(x['box'][1] >= who['face'] - 4 for x in who['bad']), (name, who['name'], 'help over the bars, harm under the figure', who)
            assert not any(x['frame'] for x in who['good']) and [x['more'][:1] for x in who['good']][3:] in ([], ['+']), (name, who['name'], who['good'])
        bar = pg.locator('#skillbar').bounding_box(); assert all(x['box'][3] <= bar['y'] for who in look for x in who['bad']), (name, 'harm over the skill bar', bar, look)
        rows = [[(i, x['box']) for x in who['bad'] + who['good']] for i, who in enumerate(look)]; flat = [x for r in rows for x in r]
        for i, a in flat:
            for j, c in flat: assert i >= j or min(a[2], c[2]) - max(a[0], c[0]) < 2 or min(a[3], c[3]) - max(a[1], c[1]) < 2, (name, 'badges of neighbours cover each other', look[i]['name'], look[j]['name'])
        # the card of a companion: harm first, with its kind
        pg.locator('#tokens #t-%s .tc' % pg.evaluate('()=>__st.heroes[4].id')).click(); shown(pg.locator('#card')); lines = pg.locator('#card .az-card-eff li').all_inner_texts(); settle(pg); pg.screenshot(path=str(OUT / (name + '-card.png')))
        for k, line in zip(ON[4], lines): assert SPELLS[str(k)]['nameRu'] in line and {'poison': 'Яд', 'curse': 'Проклятие', 'disease': 'Болезнь', 'magic': 'Магия', 'plain': ''}[kind(k)] in line, (name, k, lines)
        assert len(lines) > 5 and 'Благословение' in ' '.join(lines[5:]), lines
    assert not errors, errors
    b.close(); print('PASS: harm and help on the own party are apart, harm in the frame of its kind')
srv.shutdown()
