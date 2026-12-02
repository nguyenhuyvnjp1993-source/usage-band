export type Limit = { kind: string; percentUsed: number; resetsAt?: string }
export type Snapshot = {
  limits: Limit[]
  usd: number | null
  contextTokens: number | null
  contextWindow: number
}
export type Tokens = { input: number; output: number }

declare module 'claude-code' {
  interface PluginState {
    'usage-band': { snapshot: Snapshot | null; tokens: Tokens }
  }
}
