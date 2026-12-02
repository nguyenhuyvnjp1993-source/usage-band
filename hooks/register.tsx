import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit, Snapshot, Tokens } from '../types'

/** Ty gia co dinh USD -> JPY. Sua tay khi can. */
const JPY_PER_USD = 150
const WARN = 75
const DANGER = 90
const JST_MS = 9 * 3600 * 1000

const snapshot = atom({ plugin: 'usage-band', key: 'snapshot' } as const, null)
const tokens = atom({ plugin: 'usage-band', key: 'tokens' } as const, { input: 0, output: 0 })

const LABELS: Record<string, string> = { five_hour: '5 giờ', seven_day: 'Tuần' }

const two = (n: number) => String(n).padStart(2, '0')

/** Gio reset theo gio Nhat; kem ngay neu khong phai hom nay. */
export const resetText = (iso: string | undefined, now: number): string => {
  if (!iso) return ''
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return ''
  const d = new Date(at + JST_MS)
  const today = new Date(now + JST_MS)
  const time = `${d.getUTCHours()}:${two(d.getUTCMinutes())}`
  const isToday = d.getUTCDate() === today.getUTCDate() && d.getUTCMonth() === today.getUTCMonth()
  return isToday ? ` · reset ${time}` : ` · reset ${two(d.getUTCDate())}/${two(d.getUTCMonth() + 1)} ${time}`
}

export const bar = (percent: number): string => {
  const filled = Math.max(0, Math.min(8, Math.round((percent / 100) * 8)))
  return '▓'.repeat(filled) + '░'.repeat(8 - filled)
}

export const compact = (n: number): string =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n)

const colorOf = (percent: number) =>
  percent >= DANGER ? 'text-danger' : percent >= WARN ? 'text-warning' : 'text-secondary'

const markOf = (percent: number) => (percent >= DANGER ? ' 🔴' : percent >= WARN ? ' 🟡' : '')

type Measured = {
  rateLimits: Limit[]
  cost?: { usd: number }
  context: { tokens?: number; window: number }
}

const toSnapshot = (m: Measured): Snapshot => ({
  limits: m.rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt })),
  usd: m.cost ? m.cost.usd : null,
  contextTokens: m.context.tokens ?? null,
  contextWindow: m.context.window,
})

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    const usage = await $.session.usage()
    await update($, snapshot, () => toSnapshot(usage))
    return result
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapshot, () => toSnapshot(e))
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const u = result.usage
    if (u) {
      const add: Tokens = {
        input: u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens,
        output: u.output_tokens,
      }
      await update($, tokens, t => ({ input: t.input + add.input, output: t.output + add.output }))
    }
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const snap = await read($, snapshot)
    if (e.props.hasSurvey || snap === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    const used = await read($, tokens)
    const total = used.input + used.output
    const limits = snap.limits.filter(l => l.kind in LABELS || l.percentUsed > 0)

    const session = [
      total > 0 ? `${compact(total)} token (vào ${compact(used.input)} · ra ${compact(used.output)})` : null,
      snap.usd !== null ? `≈ $${snap.usd.toFixed(2)} · ≈ ¥${Math.round(snap.usd * JPY_PER_USD)}` : null,
      snap.contextTokens !== null ? `ngữ cảnh ${compact(snap.contextTokens)}/${compact(snap.contextWindow)}` : null,
    ].filter(Boolean)

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" gap={2}>
          {limits.length === 0 ? (
            <Text dimColor>Hạn mức: không đọc được — xem Settings → Usage</Text>
          ) : (
            limits.map(l => (
              <Text key={l.kind} color={colorOf(l.percentUsed)}>
                {LABELS[l.kind] ?? l.kind} {bar(l.percentUsed)} {Math.round(l.percentUsed)}%
                {markOf(l.percentUsed)}
                {resetText(l.resetsAt, now)}
              </Text>
            ))
          )}
        </Box>
        <Text dimColor>Phiên này: {session.length ? session.join(' · ') : 'chưa có số liệu'}</Text>
      </Box>
    )
  })
}
