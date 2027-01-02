"""Calm battle screen (owner 2026-12-25, variant Б «как в Classic 1.12» with the target of В) and the bugs of its review. Combined build,
Chromium, isolated synthetic saves, one engine event list against the screen:
- a party in the Stockade: numbers of the main hero (and his pet) and at him in full, small ones for the harm and the healing of his companions (owner 2027-01-02), none for their blows at the enemies, badges of every enemy, all of them (owner 2026-12-27), of the party
  apart: help over the bars, harm under the figure in the frame of its kind (owner 2026-12-31), one red ring, arrows
  only from enemies that attack him, a pet keeps its size when it strikes, figures do not cover each other on a wide screen;
- the health bars do not sink when the start-of-battle buffs raise the maximum;
- the enemy with the ring falls inside the hero's Blizzard: the ring moves to an enemy the channel still strikes;
- a spell of an enemy is one action with its name in the log, not a second «Атака»;
- the skill bar stays until the last blow;
- «Журнал»: opens while the fight goes on, grows, «Пауза» works with it; the window after the fight has the whole log with seconds."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_until, serve, shown
from lib_journal import pick_quest

srv = serve()
BASE = 'http://127.0.0.1:%d/' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/battle-calm'); out.mkdir(parents=True, exist_ok=True)
WATCH = """()=>{const w=window.__c={ev:[],st:null,n:0,nums:[],mate:[],bad:new Set(),low:1,ring:[],lit:0,bar:0,rows:0},o=Battle.step,$=i=>document.getElementById(i),me='h0';
  Battle.step=function(s){const r=o.apply(this,arguments);if(!s.test){if(!w.st)w.st=s;if(s===w.st){w.n++;r.forEach(e=>w.ev.push(e));const c=s.heroes[0].chan,t=document.querySelector('#tokens .tok.aim'),x=t&&s.enemies.find(e=>e.id===t.dataset.id);if(window.__fell&&!w.cut&&c&&c.skill==='blizzard'&&x&&x.hp>1&&s.enemies.filter(e=>e.hp>0).length>2){w.cut=x.id;x.hp=1}}}return r};
  const mine=e=>{const p=w.st.pets.find(x=>x.id===e.src);return e.src===me||e.tgt===me||p&&p.owner===me};
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(x=>{const v=/[0-9]+/.exec(x.textContent);if(v&&x.classList.contains('ffct'))(x.classList.contains('mate')?w.mate.push([x.classList.contains('heal')?'heal':'dmg',+v[0]]):w.nums.push(+v[0]))}))).observe($('fx'),{childList:true});
  const foesLive=()=>document.querySelectorAll('#tokens .tok.foe:not(.dead)').length;const t0=performance.now();setInterval(()=>{if(!w.st||$('battle').hidden)return;const over=!$('result').hidden,toks=[...document.querySelectorAll('#tokens .tok')];if(over)return;
    if(!$('skillbar').querySelector('.ab'))w.bad.add('empty skill bar'); w.rows++;
    const ring=toks.filter(t=>t.classList.contains('aim'));if(ring.length>1)w.bad.add('two rings');w.ring.push([w.st.sec,ring.length]);const h0=w.st.heroes[0],ch=w.ev.filter(e=>e.t==='dmg'&&e.chan&&e.src===me).pop(),end=w.ev[w.ev.length-1];if(h0.chan&&ch&&end.at-ch.at<1.6&&foesLive()>0){w.noRing=ring.length?0:(w.noRing||0)+1;w.noRingMax=Math.max(w.noRingMax||0,w.noRing)}else w.noRing=0;
    toks.forEach(t=>{if(!t.classList.contains('foe')){const u=w.st.heroes.concat(w.st.pets).find(x=>x.id===t.dataset.id),up=[...t.querySelectorAll('.bfs .bf')],down=[...t.querySelectorAll('.bgs .bf')];if(up.some(x=>x.classList.contains('bad')))w.bad.add('harm over the bars');if(down.some(x=>!x.classList.contains('bad')))w.bad.add('help under the figure');if(up.length>4||u&&u.pet&&up.length)w.bad.add('too much help');w.good=Math.max(w.good||0,up.length&&t.dataset.id!==me?1:0)}
      if(t.classList.contains('pet')&&!t.classList.contains('dead')){const c=t.querySelector('.tc'),k=c.getBoundingClientRect().width/c.offsetWidth;if(k>.66)w.bad.add('pet size '+k.toFixed(2))}});
    const lit=toks.filter(t=>t.classList.contains('foe')&&!t.classList.contains('dead')&&t.querySelector('.bfs').children.length);w.lit=Math.max(w.lit,lit.length);if(lit.some(t=>/\\+\\d/.test(t.querySelector('.bfs').textContent)))w.bad.add('hidden badges of an enemy');
    const foes=w.st.enemies.filter(e=>e.hp>0).length;const arrows=document.querySelectorAll('#aggro path[marker-end]').length;if(arrows>foes+1||arrows&&w.st.heroes.concat(w.st.pets).length<2)w.bad.add('arrows');
    if(w.ev.every(e=>e.t!=='dmg'||e.at>2)&&w.n)document.querySelectorAll('.tok.hero .hp i').forEach(i=>{w.low=Math.min(w.low,parseFloat((/scaleX.(.+?).$/.exec(i.style.transform)||[0,0])[1]))});
    if(innerWidth>innerHeight){const f=toks.filter(t=>!t.classList.contains('dead')&&t.classList.contains('foe')&&!t.getAnimations().length).map(t=>[t.dataset.id,t.querySelector('.tc').getBoundingClientRect()]);
      f.forEach((a,i)=>f.slice(i+1).forEach(b=>{const x=Math.min(a[1].right,b[1].right)-Math.max(a[1].left,b[1].left),y=Math.min(a[1].bottom,b[1].bottom)-Math.max(a[1].top,b[1].top);if(x>a[1].width*.12&&y>4)w.bad.add('enemy over enemy '+Math.round(x))}))}
  },30);w.mine=mine;}"""


def fight(b, vp, hero, room, speed):
    pg = game_clock(b.new_context(viewport=vp).new_page()); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(BASE + 'combined.html?ambush=0&testentry=1', wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(h.level)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:true,speed:d.v}))}",
                {'k': KEY, 'h': dict({'id': 'calm-1', 'name': 'Аэлин', 'race': 'human', 'xpCurve': 2, 'hxp': {}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'westfall', 'intro': {'elwynn': 1, 'westfall': 1},
                                      'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **hero), 'v': speed})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); pg.evaluate(WATCH)
    if room:
        pg.evaluate("(room)=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=[room];return r}}", room)
        pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()
    else:
        pick_quest(pg, 'wf_militia2'); shown(pg.locator('#q-take, #q-fight').first)
        if pg.locator('#q-take').is_visible():
            pg.locator('#q-take').click()
        play_until(pg, pg.locator('#q-fight').is_visible, 'the way to the place'); pg.locator('#q-fight').click()
    play_until(pg, lambda: pg.evaluate('()=>__c.n>0'), 'the fight begins')
    return pg, errors


def result(pg):
    play_until(pg, pg.locator('#result').is_visible, 'the end of the fight', 300, 1000)
    return pg.evaluate("()=>({bad:[...__c.bad],low:__c.low,ring:__c.ring,lit:__c.lit,good:__c.good,rows:__c.rows,nums:__c.nums,mate:__c.mate,ev:__c.ev.map(e=>Object.assign({mine:__c.mine(e)},e)),deaths:__c.ev.filter(e=>e.t==='death').length})")


def ring_rows(r):
    """The red ring in every moment when the enemies of the hero's last blow (not a tick) are all alive; a second of room on both sides: the engine is ahead of the
    screen. Between the death of a target and the next blow (an Evocation of 8 seconds) there is no target and no ring."""
    hits, dead = {}, {e['id']: e['at'] for e in r['ev'] if e['t'] == 'death'}
    for e in r['ev']:
        if e['t'] == 'dmg' and e['src'] == 'h0' and not e.get('dot') and not e.get('chan') and str(e['tgt']).startswith('e'):
            hits.setdefault(e['at'], set()).add(e['tgt'])
    out = []
    for sec, n in r['ring']:
        near = [t for t in hits if abs(t - sec) < 1]; last = max((t for t in hits if t <= sec - 1), default=None)
        if last is not None and not near and all(dead.get(x, 1e9) > sec + 1 for x in hits[last]):
            out.append((sec, n))
    return out


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # the enemy with the ring falls inside Blizzard: the ring goes to an enemy the channel still strikes
        pg, errors = fight(b, {'width': 412, 'height': 915}, {'cls': 'mage', 'level': 25, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'fire', 'warrior': 'prot'}, 'at': 'sentinel'}, 'stock_hall', 2)
        pg.evaluate('()=>{window.__fell=true}'); play_until(pg, lambda: pg.evaluate("()=>!!__c.cut&&__c.ev.some(e=>e.t==='chanEnd'&&e.id==='h0')"), 'the channel ends'); later(pg, 300)
        r = pg.evaluate("()=>({noRing:__c.noRingMax||0,bad:[...__c.bad]})"); assert r['noRing'] < 40 and not r['bad'] and not errors, ('the ring after the target fell inside Blizzard', r, errors); pg.context.close()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            pg, errors = fight(b, vp, {'cls': 'mage', 'level': 25, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'fire', 'warrior': 'prot'}, 'at': 'sentinel'}, 'stock_hall', 2)
            # the log: opened, the fight goes on and the log grows; the pause works beside it
            play_until(pg, lambda: pg.locator('#log p').count() > 12, 'the log')
            assert not pg.locator('#log').is_visible(), 'the log is closed until asked'
            pg.locator('#logbtn').click(); assert pg.locator('#log').is_visible() and pg.locator('#logbtn').get_attribute('aria-expanded') == 'true'
            a = pg.evaluate("()=>[__c.n,document.querySelectorAll('#log p').length]")
            play_until(pg, lambda: pg.evaluate("(a)=>__c.n>a[0]+5&&document.querySelectorAll('#log p').length>a[1]", a), 'the log grows')
            end = pg.evaluate("()=>{const l=document.getElementById('log');return l.scrollHeight-l.scrollTop-l.clientHeight}"); assert end < 24, ('the last line is in view', end)
            pg.screenshot(path=str(out / (name + '-log.png')))
            pg.locator('#pause').click(); later(pg, 400); a = pg.evaluate('()=>__c.n'); later(pg, 3000); assert pg.evaluate('()=>__c.n') == a, 'paused with the log open'
            pg.locator('#pause').click(); pg.locator('#logbtn').click(); assert not pg.locator('#log').is_visible()
            r = result(pg)
            assert not r['bad'], (name, r['bad'])
            assert r['low'] > 0.97, (name, 'health sinks before the first blow', r['low'])
            held = ring_rows(r); lit, moments = sum(n for _, n in held), len({sec for sec, _ in held})  # moments of the fight, not looks: a slow machine looks less often
            assert moments >= 8 and lit > len(held) * 0.9, (name, 'the ring stays on the living target of the hero', lit, len(held), moments)
            assert r['good'], (name, 'what helps a companion is seen')
            assert r['lit'] >= 2, (name, 'badges over several enemies at once', r['lit'])
            # every full number on the screen is one of the hero's (periodic damage is shown in sums, so only values of direct hits of others count)
            own = {round(e['amt']) for e in r['ev'] if e['t'] in ('dmg', 'heal') and e.get('amt') and e['mine']}
            other = {round(e['amt']) for e in r['ev'] if e['t'] in ('dmg', 'heal') and e.get('amt') and not e['mine'] and not e.get('dot') and not e.get('hot')} - own
            ticks = [n for n in r['nums'] if n in other]
            assert r['nums'] and len(ticks) <= 0.1 * len(r['nums']) and len(other) > 20, (name, 'numbers of others', ticks, len(r['nums']), len(other))
            # the harm and the healing of the companions: every direct one is on the screen, and nothing else is small
            team = {t: [round(e['amt'] + ((e.get('over') or 0) if t == 'heal' else 0)) for e in r['ev'] if e['t'] == t and e.get('amt') and not e['mine'] and not str(e['tgt']).startswith('e') and not e.get('dot') and not e.get('hot')] for t in ('dmg', 'heal')}
            small = {t: [n for k, n in r['mate'] if k == t] for t in team}; lost = {t: [n for n in team[t] if n not in small[t]] for t in team}
            assert len(team['dmg']) > 10 and len(lost['dmg']) <= 0.1 * len(team['dmg']) and small['heal'] and len(lost['heal']) <= 0.1 * len(team['heal']) + 1, (name, 'harm and healing of the party', lost, {t: (len(team[t]), len(small[t])) for t in team})
            pg.locator('[data-fight-more="log"]').click(); log = pg.locator('.res-log p').all_text_contents()
            assert len(log) > 40 and all(x[:1].isdigit() and ':' in x[:3] for x in log) and any('погибает' in x for x in log), log[-5:]
            assert pg.evaluate("()=>{const l=document.querySelector('#fightsheet-body');return l.scrollHeight-l.scrollTop-l.clientHeight}") < 24, 'the log of the result opens at its end'
            pg.screenshot(path=str(out / (name + '-result.png'))); assert not errors, errors
            print('ok', name, len(r['nums']), 'numbers,', len(log), 'log lines, lowest health at the start %.2f' % r['low']); pg.context.close()
        # the Fireball of a Defias Pillager: one action with its name; no second «Атака» with a lunge for its damage
        for _try in range(3):
            pg, errors = fight(b, {'width': 1280, 'height': 800}, {'cls': 'hunter', 'race': 'dwarf', 'level': 15, 'party': ['me'], 'specs': {'me': 'bm'}, 'at': 'beach'}, None, 4)
            pg.evaluate("()=>{__c.st.heroes.concat(__c.st.pets,__c.st.enemies).forEach(u=>{u.maxHp*=3;u.hp*=3})}")
            r = result(pg); pg.locator('[data-fight-more="log"]').click(); log = pg.locator('.res-log p').all_text_contents(); assert pg.locator('#log p').count() <= 100, 'the live log is short: a long one slows every frame'; assert not errors, errors
            casts = [e for e in r['ev'] if e['t'] == 'dmg' and e.get('fx') == 'Огненный шар' and not e.get('dot') and e.get('amt') and str(e['src']).startswith('e')]
            pg.context.close()
            if casts:
                break
        named = [x for x in log if '«Огненный шар» по' in x]
        assert casts and len(named) >= len(casts) * 0.8, ('Fireballs by name', len(casts), named)
        assert not [e for e in casts if any(x.endswith('«Атака» по Аэлин, %d' % round(e['amt'])) for x in log)], ('a Fireball as an attack', log)
        assert not [x for x in r['bad'] if 'pet' in x or 'skill bar' in x], r['bad']
        print('ok', len(casts), 'enemy Fireballs by name'); b.close()
finally:
    srv.shutdown()
print('Calm battle screen passed: only the main hero is loud, one ring, whole log, bars and sizes do not jump.')
