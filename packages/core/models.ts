export const localModels = ['qwen3:0.6b', 'qwen3:1.7b', 'qwen3:4b', 'qwen3:8b'] as const
export type LocalModel = (typeof localModels)[number]
export type SelectedModel = LocalModel | 'demo'
export type ModelStatus = { online: boolean; installed: LocalModel[] }
export function isLocalModel(v: unknown): v is LocalModel {
  return localModels.some((m) => m === v)
}
export function modelName(model: SelectedModel) {
  return model === 'demo' ? 'Demo model' : 'Qwen3 ' + model.slice(6).toUpperCase()
}
export type Generation = {
  model: LocalModel
  inputTokens: number
  outputTokens: number
  durationMs: number
  tokensPerSecond: number
  kind: 'chat' | 'tool' | 'security' | 'regenerate' | 'rejected'
}
