"""Class features, PR 2 «Battle» (owner 2026-12-08, 2026-12-23): the choices before the fight in «Отряд» (script-06/182-class-choices.js).
Combined build, isolated synthetic saves, phone 412x915: the priest's Mind Control switch, the warrior's style (the main hero puts on items of the bag,
a companion's set changes), the druid's backup, the paladin's aura; the choices are saved, survive a reload and reach the battle; an old save without them opens; the
quest card says when the enemies are undead. Frames: test-results/class-choices. The engine rules: scripts/test_battle_prep.cjs."""
import functools, http.server, threading
from pathlib import Path
from browser_test_page import open_tab
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/class-choices'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;for(const k of [...h.party,'g3','g4'])h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
OBS = "()=>{const o=Battle.createBattle;window.__arg=null;Battle.createBattle=function(a){if(a.encounter!=='test')window.__arg=a.party.map(p=>({cls:p.cls,prep:p.prep,two:!!(p.weapons&&p.weapons.main&&p.weapons.main.twoHand),shield:!!(p.statBonuses&&p.statBonuses.shield)}));return o.apply(this,arguments);};}"

def hero(level, items, gear):
    specs = {'me': 'arms', 'warrior': 'arms', 'g1': 'holy', 'g2': 'cat', 'g3': 'arms'}
    coll = {k: {'cls': c, 'n': n, 'sp': sp, 'br': 0, 'r': 0, 'k': 1, 'race': r, 't': 1} for k, c, n, sp, r in (('g1', 'priest', 'Ианта', 'holy', 'human'), ('g2', 'druid', 'Лиара', 'cat', 'nelf'), ('g3', 'warrior', 'Вариан', 'arms', 'human'), ('g4', 'paladin', 'Альрик', 'holy', 'human'))}
    return {'id': 'cc-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2'], 'specs': specs,
            'items': items, 'gear': gear, 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(8000)
    saved = lambda: pg.evaluate("(k)=>{const h=JSON.parse(localStorage.getItem(k)).chars[0];return [h.prep||{},h.gear]}", KEY)
    def enter():
        pg.reload(wait_until='load'); pg.evaluate(OBS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    def party(k): # the main hero — in «Состав», a companion — in his window from «Каталог» (as pets, traps and poisons)
        shut = pg.locator('dialog[open] button', has_text='Закрыть')
        if shut.count(): shut.first.click()
        open_tab(pg, 'party'); pg.locator('.az-modes button', has_text='Состав' if k == 'me' else 'Каталог').first.click(); pg.wait_for_timeout(200)
        if k != 'me': pg.locator('#roster [data-catalog="%s"]' % {'g1': 'priest:holy:0', 'g2': 'druid:cat:0', 'g3': 'warrior:arms:0', 'g4': 'paladin:holy:0'}[k]).click(); pg.wait_for_timeout(200)
    card = lambda k, i, v: pg.locator('.pt-card:visible [data-cprep="%s"][data-v="%s"][data-pk="%s"]' % (i, v, k)).first
    on = lambda k, i, v: card(k, i, v).get_attribute('aria-checked') == 'true'
    def shot(name, k, i):
        card(k, i, 'tank' if i == 'backup' else 'off' if i == 'mc' else 'devotion' if i == 'aura' else 'two').scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        wide = pg.evaluate("()=>[...document.querySelectorAll('.az-spec-card[data-cprep]')].filter(b=>b.offsetParent).filter(b=>{const r=b.getBoundingClientRect();return [...b.children].some(c=>{const g=document.createRange();g.selectNodeContents(c);const q=g.getBoundingClientRect();return q.width&&(q.left<r.left-1||q.right>r.right+1)})}).map(b=>b.innerText)"); assert wide == [], ('the text fits its button', wide)
        pg.screenshot(path=str(OUT / (name + '.png')))
    # low level, an empty bag: closed cards say why; a save without the new field opens and is not changed by looking
    pg.evaluate(SEED, {'k': KEY, 'h': hero(18, {'5194': 1}, {'mainhand': 5194})}); enter(); party('me')
    assert on('me', 'style', 'two') and card('me', 'style', 'shield').is_disabled() and 'нет в сумке' in card('me', 'style', 'shield').inner_text() and 'с 20 ур.' in card('me', 'style', 'dual').inner_text()
    # a shield in the bag without a one-handed weapon: the card names what is missing
    pg.evaluate(SEED, {'k': KEY, 'h': hero(18, {'5194': 1, '1547': 1}, {'mainhand': 5194})}); enter(); party('me'); shot('warrior-shield', 'me', 'style')
    assert card('me', 'style', 'shield').is_disabled() and 'нужно одноручное оружие' in card('me', 'style', 'shield').inner_text()
    party('g1'); assert card('g1', 'mc', 'on').is_disabled() and 'с 30 ур.' in card('g1', 'mc', 'on').inner_text()
    assert saved()[0] == {}, saved()
    # level 32: the hero puts on his best sword and shield, then two swords, then the axe again
    pg.evaluate(SEED, {'k': KEY, 'h': hero(32, {'5194': 1, '5191': 1, '2089': 1, '5192': 1, '1547': 1}, {'mainhand': 5194})}); enter(); party('me'); shot('warrior', 'me', 'style')
    card('me', 'style', 'shield').click(); assert on('me', 'style', 'shield') and (saved()[1]['mainhand'], saved()[1]['offhand']) == (5191, 1547), saved()
    card('me', 'style', 'dual').click(); g = saved()[1]; assert on('me', 'style', 'dual') and g['mainhand'] == 5191 and g['offhand'] in (5192, 2089), g
    card('me', 'style', 'two').click(); g = saved()[1]; assert on('me', 'style', 'two') and g == {'mainhand': 5194}, g
    card('me', 'style', 'shield').click()
    party('g3'); assert on('g3', 'style', 'two'); card('g3', 'style', 'dual').click(); assert on('g3', 'style', 'dual')
    party('g1'); assert on('g1', 'mc', 'on'); shot('priest', 'g1', 'mc'); card('g1', 'mc', 'off').click(); assert on('g1', 'mc', 'off')
    party('g2'); assert pg.locator('.pt-card:visible [data-cprep="backup"]').count() == 2 and not on('g2', 'backup', 'tank') and not on('g2', 'backup', 'heal'), 'two buttons, nothing chosen'
    card('g2', 'backup', 'heal').click(); assert on('g2', 'backup', 'heal'); card('g2', 'backup', 'heal').click(); assert not on('g2', 'backup', 'heal'), 'the second tap takes the choice off'
    card('g2', 'backup', 'tank').click(); assert on('g2', 'backup', 'tank'); shot('druid', 'g2', 'backup')
    party('g4'); now = [v for v in ('devotion', 'retaura', 'concaura') if on('g4', 'aura', v)]; assert now == ['concaura'], now; hint = pg.locator('.pt-card:visible [data-prep="aura"] .hint'); was = hint.inner_text()
    card('g4', 'aura', 'devotion').click(); assert on('g4', 'aura', 'devotion') and hint.inner_text() != was; shot('paladin', 'g4', 'aura')
    want = {'g4': {'aura': 'devotion'}, 'g3': {'style': 'dual'}, 'g1': {'mc': False}, 'g2': {'backup': 'tank'}}; assert saved()[0] == want, saved()
    enter(); party('g2'); assert on('g2', 'backup', 'tank') and saved()[0] == want, 'the choices survive a reload'
    pg.locator('dialog[open] button', has_text='Закрыть').first.click(); pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger'); pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
    assert pg.locator('#jd [data-undead]').count() == 0, 'Hogger is no undead'
    if pg.locator('#q-take').is_visible(): pg.locator('#q-take').click()
    pg.locator('#q-fight').click(); pg.wait_for_function('()=>!!window.__arg', timeout=60000); a = pg.evaluate('()=>window.__arg')
    assert a[0]['prep'] == {'style': 'shield'} and a[0]['shield'] and not a[0]['two'], a
    assert [x['prep'] for x in a[1:]] == [{'mc': False}, {'backup': 'tank'}], a # Hogger is for three
    assert not errors, errors
    b.close()
srv.shutdown()
print('Class choices passed: styles put on items of the bag, Mind Control and backup are saved and reach the battle, old saves open.')
