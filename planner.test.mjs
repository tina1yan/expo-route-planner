import test from 'node:test'
import assert from 'node:assert/strict'
import { walkingTime, planDay, planDays } from './planner.mjs'
const flat = { open: 0, close: 60, travel: () => 0 }
const visit = (id, extra = {}) => ({ id, minutes: 10, ...extra })

test('waiting, detours and the buffer are charged before appointments', () => {
  const next = visit('event', { at: 20 })
  const result = planDay([next, visit('later', { from: 9 }), visit('early')], flat)
  assert.deepEqual(result.rows.map(r => [r.id, r.begin]), [['early',0],['event',20],['later',30]])
})
test('an unreachable event stays visible and delays propagate', () => {
  const s = planDay([visit('b',{ at: 10 }), visit('a',{ at: 5 })],
    { ...flat, close: 20, travel: () => 6 })
  assert.deepEqual(s.rows.map(r => [r.id,r.late,r.overrun]), [['a',1,0],['b',12,12]])
})
test('co-located exhibitors and campus transfers', () => {
  const a = { hall:'A', campus:1, booth:'9', x:0, y:0 }
  assert.equal(walkingTime(a,a),0)
  assert.equal(walkingTime(a,{ ...a, booth:'10', x:106 }),4)
  assert.equal(walkingTime(a,{ ...a, hall:'B' }),15)
  assert.equal(walkingTime(a,{ ...a, hall:'C', campus:2 }),45)
})
test('adapts visit length and leaves inputs untouched', () => {
  const visits = Object.freeze([Object.freeze({id:'a'}), {id:'b'}, {id:'c'}])
  const plan = planDays(visits, [{...flat,close:25},{...flat,close:12}])
  assert.equal(plan.duration,12)
  assert.deepEqual(plan.remaining,[])
  assert.deepEqual(plan.days.map(x=>x.rows.length),[2,1])
})
test('respects a manual duration and a closing deadline', () => {
  const plan = planDays([visit('a',{minutes:61}),visit('b',{until:9}),{id:'c'}],[flat])
  assert.deepEqual(plan.remaining,['a','b'])
  assert.equal(plan.duration,20)
})
test('invalid IDs, times and legs fail clearly', () => {
  assert.throws(()=>planDay([visit('a'),visit('a')],flat),/duplicate/)
  assert.throws(()=>planDay([visit('a',{minutes:-1})],flat),/duration/)
  assert.throws(()=>planDay([visit('a')],{...flat,travel:()=>NaN}),/travel/)
  assert.throws(()=>planDays([visit('a',{at:2})],[flat]),/appointments/)
})
test('every visit appears exactly once across a range of budgets', () => {
  const pool = Array.from({length:25}, (_, i)=>({id:String(i),x:i*17,y:4,hall:'A'}))
  for(let close=1;close<=360;close+=7) {
    const result = planDays(pool,[{open:0,close},{open:0,close}])
    const ids = result.days.flatMap(d=>d.rows.map(r=>r.id)).concat(result.remaining)
    assert.deepEqual(ids.sort(),pool.map(x=>x.id).sort())
    for(const day of result.days) assert.ok(day.finish <= close)
  }
})
