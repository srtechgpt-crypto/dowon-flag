// 전투 흐름(화면 없음): 아군 차례 끝 → 동맹 → 적 → 턴 넘김. 결과를 다 계산한 뒤 일어난 일 목록을 돌려줌(⑤ #5)
import { startPhase, judge, runEvents } from './rules.js';
import { runSide } from './ai.js';
import { turnField } from './field.js';

// 플레이어가 [턴 끝]을 눌렀을 때. st를 바꾸고 {events, result}
export function endPlayerTurn(st) {
  const events = [];
  for (const side of ['a', 'e']) {
    if (!st.units.some((u) => u.side === side && !u.out)) continue;
    events.push({ k: 'phase', side });
    events.push(...startPhase(st, side));
    events.push(...runEvents(st, side));
    const r = runSide(st, side);
    events.push(...r.events);
    if (r.result) { st.result = r.result; return { events, result: r.result }; }
  }
  const r = judge(st, 'endTurn');
  if (r) { st.result = r; return { events, result: r }; }
  st.turn += 1;
  events.push({ k: 'phase', side: 'p', turn: st.turn });
  events.push(...turnField(st));               // v2.8 비·불 번짐(쓰러지지는 않음) → 차례 시작
  events.push(...startPhase(st, 'p'));
  events.push(...runEvents(st, 'p'));          // 턴 이벤트(증원·대화)는 우리 차례 시작에
  const r2 = judge(st);
  if (r2) { st.result = r2; return { events, result: r2 }; }
  return { events, result: null };
}
// 아군이 모두 행동했는지
export const allDone = (st) => st.units.every((u) => u.out || u.side !== 'p' || u.done);
