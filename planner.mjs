// MIT © 2026 tina1yan. Adapted from the Expo Route Planner day planner.
// Clock times and durations are whole minutes, in the venue's local time.
function minutes(value, field, max = 1440) {
  if (!Number.isInteger(value) || value < 0 || value > max)
    throw new RangeError('Invalid ' + field)
  return value
}

function checkIds(items) {
  const seen = new Set()
  for (const item of items) {
    if (typeof item.id !== 'string' || !item.id.trim() || seen.has(item.id))
      throw new TypeError('Missing or duplicate id')
    seen.add(item.id)
  }
}

// Coordinates in metres. Supply a travel function for doors or real aisle paths.
export function walkingTime(a, b) {
  if (!a) return 0
  if (a.hall !== b.hall)
    return a.campus != null && a.campus === b.campus ? 15 : 45
  if (a.booth != null && a.booth === b.booth) return 0
  if (![a.x, a.y, b.x, b.y].every(Number.isFinite))
    throw new TypeError('Provide finite x and y or a travel function')
  return Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 105) + 2
}

export function planDay(stops, {
  open = 540, close = 1020, buffer = 5, start = null, travel = walkingTime
} = {}) {
  checkIds(stops)
  minutes(open, 'open')
  minutes(close, 'close')
  minutes(buffer, 'buffer')
  if (open >= close) throw new RangeError('Invalid opening hours')
  const fixed = [], free = [], deferred = []
  for (const s of stops) {
    if (minutes(s.minutes, 'visit duration') === 0) throw new RangeError('Zero duration')
    if (s.at != null) {
      minutes(s.at, 'appointment')
      fixed.push(s)
    } else {
      minutes(s.from ?? open, 'from')
      minutes(s.until ?? close, 'until')
      free.push(s)
    }
  }
  fixed.sort((a,b) => a.at - b.at)
  const hop = (a,b) => minutes(travel(a,b), 'travel')
  const earliest = s => Math.max(open, s.from ?? open)
  const latest = s => Math.min(close, s.until ?? close)
  const rows = []
  let prev = start, time = open
  function append(stop) {
    const walk = hop(prev, stop)
    const arrival = time + walk
    const begin = Math.max(arrival, stop.at ?? earliest(stop))
    const end = begin + stop.minutes
    rows.push({ id: stop.id, walk, arrival, begin, end,
      late: stop.at == null ? 0 : begin - stop.at,
      overrun: Math.max(0, end - (stop.at == null ? latest(stop) : close)) })
    time = end
    prev = stop
  }

  // Fill gaps before appointments. A miss propagates to every subsequent leg.
  for (const target of [...fixed, null]) {
    while (free.length) {
      let best = -1, score = Infinity
      for (let i = 0; i < free.length; i++) {
        const s = free[i], move = hop(prev, s)
        const arrival = time + move
        const begin = Math.max(arrival, earliest(s)), end = begin + s.minutes
        if (end > latest(s)) continue
        const onward = target ? hop(s, target) : 0
        if (target && end + onward + buffer > target.at) continue
        // Retain the original detour and deadline weights. Input order breaks ties.
        const cost = move + onward * 0.55 + (begin - arrival) + (latest(s) - close) * 0.2
        if (cost < score) { score = cost; best = i }
      }
      if (best < 0) break
      append(free.splice(best, 1)[0])
    }
    if (target) append(target)
  }
  deferred.push(...free)
  return { rows, deferred, walk: rows.reduce((sum, r) => sum + r.walk, 0), finish: time }
}

// Visits repeat their availability window each day. Appointments stay on their day.
export function planDays(visits, days, { durations = [20, 12, 8], travel = walkingTime } = {}) {
  if (!days.length || !durations.length) throw new RangeError('Provide days and durations')
  if (visits.some(s => s.at != null)) throw new TypeError('Place appointments on a day')
  const appointments = days.flatMap(d => d.events ?? [])
  if (appointments.some(s => s.at == null)) throw new TypeError('An event needs an appointment time')
  checkIds([...visits, ...appointments])
  for (const n of durations)
    if (!minutes(n, 'duration')) throw new RangeError('Zero duration')
  let best
  for (const duration of [...durations].sort((a,b) => b-a)) {
    let pending = visits.map(s => ({ ...s, minutes: s.minutes ?? duration }))
    const plans = days.map(({ events = [], ...options }) => {
      const { deferred, ...day } = planDay([...events, ...pending], { travel, ...options })
      pending = deferred
      return day
    })
    if (!best || pending.length < best.remaining.length)
      best = { duration, days: plans, remaining: pending.map(s => s.id) }
    if (!pending.length) break
  }
  return best
}
