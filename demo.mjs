import { planDays } from './planner.mjs'

const visits = [
  { id: 'Print lab', hall: 'A', x: 60, y: 0 },
  { id: 'Motion lab', hall: 'A', x: 110, y: 0 },
  { id: 'Light lab', hall: 'B', x: 10, y: 0 },
]
const plan = planDays(visits, [
  { open: 540, close: 590, start: { hall: 'A', x: 0, y: 0 },
    events: [{ id: 'Workshop', hall: 'A', x: 90, y: 0, at: 565, minutes: 10 }] },
  { open: 540, close: 565, start: { hall: 'B', x: 0, y: 0 } }
])
function clock(n) {
  return [Math.floor(n / 60), n % 60].map(x => String(x).padStart(2, '0')).join(':')
}
console.log('Visit duration (min)', plan.duration)
for (const [i, day] of plan.days.entries()) {
  console.log('Day', i + 1)
  console.table(day.rows.map(({ id, begin, end, walk, late, overrun }) =>
    ({ id, start: clock(begin), end: clock(end), walk, late, overrun })))
}
console.log('Unscheduled', plan.remaining)
