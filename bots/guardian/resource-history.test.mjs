import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,compareSnapshots} from './resource-history.mjs';
const make=(gold,date,id='fake-1')=>snapshot({updated_at:date,player:{characterId:id,gold,level:1}});
const a=make(100,'2026-12-04T10:00:00Z');
test('reports resource change without accusing player',()=>assert.deepEqual(compareSnapshots(a,make(100000,'2026-12-04T10:30:00Z')),[{field:'gold',before:100,after:100000,delta:99900,classification:'unverified_change'}]));
test('unchanged resources',()=>assert.deepEqual(compareSnapshots(a,make(100,'2026-12-04T10:30:00Z')),[]));
test('rejects cross-character comparisons',()=>assert.throws(()=>compareSnapshots(a,make(100,'2026-12-04T10:30:00Z','fake-2'))));
test('rejects stale snapshots',()=>assert.throws(()=>compareSnapshots(a,a)));
