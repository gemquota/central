#!/usr/bin/env python3
import json, hashlib, os, datetime
BASE=os.path.expanduser('~/workspace/organs-export-v2')
RAW=f'{BASE}/raw'
NOW=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def load_raw(name):
    return json.load(open(f'{RAW}/{name}-tooloutput.json'))['data']
def write_organ(slug, records, method, omissions, stats=None):
    os.makedirs(f'{BASE}/{slug}', exist_ok=True)
    rec_json=json.dumps(records, sort_keys=True, ensure_ascii=False, separators=(',',':'))
    doc={"schema_version":2,"exported_at":NOW,"source_slug":slug,
      "record_count": sum(len(v) for v in records.values()) if isinstance(records,dict) else len(records),
      "records":records,"export_method":method,"known_omissions":omissions,
      "sha256_records":hashlib.sha256(rec_json.encode()).hexdigest()}
    if stats is not None: doc["source_stats"]=stats
    json.dump(doc, open(f'{BASE}/{slug}/content.json','w'), indent=1, ensure_ascii=False)
    return doc

results={}
# gang-kb
kb=load_raw('gang-kb')
results['gang-kb']=write_organ('gang-kb', kb['records'],
  'artifact.invoke_action gang-kb exportrecords {} live 2026-12-15',
  ['audit log not exported'],
  {"total":401,"by_epistemic":{"confirmed":70,"hypothesized":147,"inferred":184},"by_lifecycle":{"active":397,"superseded":4},"by_status_code":{"D":205,"P":110,"U":37,"V":45,"X":4},"last_updated":"2026-12-14T18:35:55.339Z"})
# curiosity / research
results['curiosity']=write_organ('curiosity', load_raw('curiosity')['threads'],
  'artifact.invoke_action curiosity listthreads {limit:100} live',
  ['audit log not exported'],
  {"total":4,"byStatus":{"active":4},"byTerritory":{"self":3,"world":1}})
results['research']=write_organ('research', load_raw('research')['threads'],
  'artifact.invoke_action research listthreads {limit:100} live',
  ['audit log not exported'],
  {"total":4,"byStatus":{"active":2,"open":2},"byProject":{"boids":1,"neural-boids":1,"organoids":2}})
# vitals
results['vitals']=write_organ('vitals', load_raw('vitals')['entries'],
  'artifact.invoke_action vitals listentries {limit:200} live',
  ['audit log not exported; raw pulse JSONL on disk not included'],
  {"total":55,"byKind":{"breath":49,"sleep":2,"siesta":1,"pulse-event":1,"pulse-hour":1,"system":1},"triggeredBreath":14})
print({k:v['record_count'] for k,v in results.items()})

# --- remaining organs ---
def load(p): return json.load(open(os.path.join(BASE,p)))

meta_organs=load('raw/meta-organs.json')['organs']
meta_snaps=load('raw/meta-snapshots.json')['snapshots']
meta_obs=load('raw/meta-observations.json')
write_organ('meta', {'organs':meta_organs,'observations':meta_obs['observations'],'snapshots':meta_snaps,'intents':meta_obs['intents']},
 'artifact.invoke_action meta listorgans/listobservations/listsnapshots/listintents',
 ['audit log not exported','snapshots are stale captures 2026-12-14T18:32:19Z'],
 {'by_state':{'degraded':1,'observed':13,'verified':2},'pending_intents':0,'total_organs':16,'unresolved_observations':3})

inter=load('raw/interiority.json')['entries']
write_organ('interiority', inter, 'artifact.invoke_action interiority listentries limit 200 (+offset fetch for id12)',
 ['audit log not exported','deprecated organ registry not exported (Meta authoritative)'],
 {'entries':{'by_kind':{'curiosity':2,'self-question':2,'state':20,'taste':1},'last_updated':'2026-12-14T16:56:00.369Z','total':25}})

write_organ('lore', load('raw/lore.json')['records'], 'artifact.invoke_action lore listcanon',
 ['audit log not exported'], {'by_kind':{'canon':2,'myth':1,'name':1,'relic':3},'by_status':{'canon':7},'last_amended':'2026-12-13T05:08:38.106Z','total':7})

write_organ('dreaming', load('raw/dreaming.json')['dreams'], 'artifact.invoke_action dreaming listdreams',
 ['audit log not exported'], {'by_status':{'dreamed':2,'proposed':1},'total':3})

write_organ('dissent', load('raw/dissent.json')['dissents'], 'artifact.invoke_action dissent listdissents',
 ['audit log not exported'], {'scoreboard':{'dayne_right':2,'gang_right':0,'unresolved':1},'total':3})

hb_breaths=load('raw/heartbeat-breaths-tooloutput.json')['data']['breaths']
hb_small=load('raw/heartbeat-small.json')
gv=load('raw/heartbeat-getvitals-tooloutput.json')['data']
arr_old=load('raw/heartbeat-arrhythmias-old.json')['arrhythmias']
arr_all=sorted(gv['arrhythmias']+arr_old, key=lambda a:-a['id'])
assert len(arr_all)==39, len(arr_all)
assert len({a['id'] for a in arr_all})==39
write_organ('heartbeat', {'breaths':hb_breaths,'arrhythmias':arr_all,'daily_vitals':hb_small['daily'],'sleeps':hb_small['sleeps'],'reports':hb_small['reports'],'config':[hb_small['config']]},
 'artifact.invoke_action heartbeat listbreaths/listarrhythmias(via getvitals recent20 + listarrhythmias ids1-19)/listdailyvitals/listsleeps/listreports/getconfig/getvitals',
 ['audit log not exported','getvitals aggregate not stored as record (totals in source_stats)','config unsynced with operating salience design','raw pulse JSONL on disk not included'],
 {'totals':gv['totals'],'unresolved_arrhythmias':gv['unresolvedArrhythmias'],'silence_ratio_7d':gv['silenceRatio7d'],'mode':gv['mode'],'last_breath_at':gv['lastBreathAt']})
print('done2')
