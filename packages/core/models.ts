export const localModels = ['qwen3:0.6b', 'qwen3:1.7b', 'qwen3:4b', 'qwen3:8b'] as const
export type LocalModel = (typeof localModels)[number]
export const gatewayModel = 'openai/gpt-5.4-nano'
export type SelectedModel = LocalModel | typeof gatewayModel | 'demo'
export type ModelStatus = { online: boolean; installed: LocalModel[] }
export function isLocalModel(v: unknown): v is LocalModel {
  return localModels.some((m) => m === v)
}
export function modelName(model: SelectedModel) {
  if (model === gatewayModel) return 'GPT-5.4 nano'
  return model === 'demo' ? 'Demo model' : 'Qwen3 ' + model.slice(6).toUpperCase()
}
export type Generation = {
  model: Exclude<SelectedModel, 'demo'>
  inputTokens: number
  outputTokens: number
  durationMs: number
  tokensPerSecond: number
  kind: 'chat' | 'tool' | 'security' | 'regenerate' | 'rejected'
}
