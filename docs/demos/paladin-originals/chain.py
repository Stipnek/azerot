import csv,collections,json,sys
D=sys.argv[1]
rd=lambda t:list(csv.DictReader(open(f'{D}/{t}.csv',encoding='utf-8')))
def by(rows,k):
    d=collections.defaultdict(list)
    for r in rows:d[r[k]].append(r)
    return d
xs=by(rd('SpellXSpellVisual'),'SpellID');ev=by(rd('SpellVisualEvent'),'SpellVisualID');ke=by(rd('SpellVisualKitEffect'),'ParentSpellVisualKitID')
at={r['ID']:r for r in rd('SpellVisualKitModelAttach')};en={r['ID']:r for r in rd('SpellVisualEffectName')};nm={r['ID']:r['Name_lang'] for r in rd('SpellName')}
sv={r['ID']:r for r in rd('SpellVisual')};mi=by(rd('SpellVisualMissile'),'SpellVisualMissileSetID');proc={r['ID']:r for r in rd('SpellProceduralEffect')}
spells=[int(x) for x in sys.argv[2:]]
models=set()
for s in spells:
    vs=xs[str(s)]
    print('##',s,nm.get(str(s)),'visuals',[(v['SpellVisualID'],v['Priority']) for v in vs])
    for v in vs:
        V=v['SpellVisualID']
        for e in ev[V]:
            for k in ke[e['SpellVisualKitID']]:
                line=f"  v{V} ev{e['StartEvent']}->{e['EndEvent']} tgt{e['TargetType']} kit{e['SpellVisualKitID']} type{k['EffectType']} eff{k['Effect']}"
                if k['EffectType']=='2' and k['Effect'] in at:
                    a=at[k['Effect']];n=en.get(a['SpellVisualEffectNameID'],{});models.add(n.get('ModelFileDataID'))
                    line+=f" ATTACH att{a['AttachmentID']} scale{a['Scale']} off{a['Offset_2']} en{a['SpellVisualEffectNameID']} MODEL {n.get('ModelFileDataID')} tex{n.get('TextureFileDataID')} nscale{n.get('Scale')} type{n.get('Type')}"
                elif k['EffectType']=='1': line+=' PROC '+str({k2:v2 for k2,v2 in proc.get(k['Effect'],{}).items()})
                elif k['EffectType']=='5':continue
                print(line)
        for m in mi[sv.get(V,{}).get('SpellVisualMissileSetID','')] if sv.get(V,{}).get('SpellVisualMissileSetID','0')!='0' else []:
            n=en.get(m['SpellVisualEffectNameID'],{});models.add(n.get('ModelFileDataID'));print('  missile',n.get('ModelFileDataID'))
print('MODELS',sorted(x for x in models if x))
