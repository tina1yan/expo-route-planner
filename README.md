# Expo Route Planner

Plan a day at a trade show when you have a long booth list and a few appointments you cannot move. This small JavaScript module runs locally, with no dependencies, network calls or API keys.

I adapted the scheduling logic from my [independent CES 2027 route planner](https://expo-route-planner-ces2027.pages.dev/). The public module accepts your own stops and walking times. It includes a fictional example and omits the live site's exhibitor directory, maps, event feeds, branding and interface. This is an independent project with no event sponsorship or affiliation.

## Try it in one minute

Use Node.js 20 or newer. From the repository folder, run

```sh
node demo.mjs
node --test planner.test.mjs
```

The demo fits two labs around a 09:25 workshop and sends the third lab to day two. Twenty minutes per lab would leave a stop out. Twelve minutes fits all three.

| Day | Start | Stop | Walk in | Visit |
| --- | --- | --- | ---: | ---: |
| 1 | 09:03 | Print lab | 3 min | 12 min |
| 1 | 09:25 | Workshop | 3 min | 10 min |
| 1 | 09:38 | Motion lab | 3 min | 12 min |
| 2 | 09:03 | Light lab | 3 min | 12 min |

## Bring your own stops

```js
import { planDays } from './planner.mjs'

const plan = planDays(
  [{ id: 'Demo A' }, { id: 'Demo B', minutes: 15 }],
  [{ open: 540, close: 600, events: [{ id: 'Talk', at: 565, minutes: 10 }] }],
  { travel: (from, to) => from ? 3 : 0 }
)
console.log(plan.days[0].rows, plan.remaining)
```

- Use unique string IDs and whole minutes from local midnight. Each day needs an opening and closing time or defaults to 09:00–17:00. Split overnight schedules at midnight.
- Put fixed events in the day's `events` array with `at` and `minutes`. Give flexible visits optional `from` and `until` windows that repeat daily. A manual `minutes` value overrides automatic sizing.
- `planDays(visits, days, options)` tries 20, 12 and 8 minutes. It selects the plan with the fewest unplaced visits, preferring a longer duration on ties. Customize `options.durations` to change the choices. Unscheduled IDs appear in `remaining`.
- `planDay(stops, options)` accepts a mixed list with explicit durations. It returns timing rows, total walking minutes, finish time and deferred stop objects. A fixed appointment stays on the schedule even when it is unreachable. Check `late` and `overrun` in minutes.
- Set `start` on each day for the entrance. Supply `hall`, `campus`, `booth` and metre coordinates `x`, `y` for the default travel model. Without an entrance the first walk costs zero.

## How the schedule works

The scheduler sorts appointments and fills each gap using walking time, the detour to the next appointment, waiting time and deadline urgency. It leaves a five-minute buffer when inserting a visit before an appointment. Existing conflicts remain visible. This greedy search can miss a better route. A single day can take quadratic time in the number of stops.

The default estimates use straight-line distance at 105 metres per minute plus two minutes within a hall, 15 minutes across halls on the same known campus and 45 minutes across campuses. Crowds, barriers, accessible paths and exit travel require local knowledge. Pass a custom `travel(from, to)` in minutes for a measured travel matrix. Handle a null origin when no entrance is set.

## Contributing

Run the tests and include a small fictional itinerary that reproduces the problem. Keep personal schedules and third-party datasets out of issues and patches.

## 中文

这是从个人 CES 路线规划器提取并改写的排程模块。它会在固定预约之间插入展位，考虑步行和等候时间，按多天容量调整参观时长，并保留未排入的地点。示例数据均为虚构。运行上方两条命令即可查看示例和测试结果。

[MIT license](LICENSE) applies to the code and example files in this repository.
