export type AIProviderId =
  | 'Claude'
  | 'ChatGPT'
  | 'Gemini'
  | 'Grok'
  | 'Kimi'
  | 'DeepSeek'
  | 'Qwen'
  | 'GLM';

export interface AIModelSpec {
  id: string;
  provider: AIProviderId;
  name: string;
  customSolFee: number;
  updateCapUsd: number;
  description: string;
  isTemplateDefault?: boolean;
  isProviderDefault?: boolean;
  deepseekModel: 'deepseek-reasoner' | 'deepseek-chat';
  nativeModel?: string;
}

export const AI_PROVIDERS: AIProviderId[] = [
  'Claude',
  'ChatGPT',
  'Gemini',
  'Grok',
  'Kimi',
  'DeepSeek',
  'Qwen',
  'GLM'
];

export const AI_MODELS: AIModelSpec[] = [
  // Claude
  {
    id: 'claude-fable-5-1',
    provider: 'Claude',
    name: 'Claude Fable 5.1',
    customSolFee: 0.95,
    updateCapUsd: 4.0,
    description: "Anthropic's most capable model, at its highest price.",
    deepseekModel: 'deepseek-reasoner',
    nativeModel: 'claude-opus-4-1'
  },
  {
    id: 'claude-opus-5-5',
    provider: 'Claude',
    name: 'Claude Opus 5.5',
    customSolFee: 0.5,
    updateCapUsd: 1.5,
    description: "The default. Anthropic's model for long coding work.",
    isTemplateDefault: true,
    isProviderDefault: true,
    deepseekModel: 'deepseek-reasoner',
    nativeModel: 'claude-sonnet-4-5'
  },
  {
    id: 'claude-sonnet-5',
    provider: 'Claude',
    name: 'Claude Sonnet 5',
    customSolFee: 0.35,
    updateCapUsd: 1.0,
    description: 'The Sonnet before 5.5, at the same price.',
    deepseekModel: 'deepseek-chat',
    nativeModel: 'claude-3-7-sonnet-latest'
  },
  {
    id: 'claude-haiku-4-5',
    provider: 'Claude',
    name: 'Claude Haiku 4.5',
    customSolFee: 0.3,
    updateCapUsd: 0.5,
    description: "Anthropic's fastest and cheapest model. Best for simple ideas.",
    deepseekModel: 'deepseek-chat',
    nativeModel: 'claude-3-5-haiku-latest'
  },
  // ChatGPT
  {
    id: 'gpt-6-astra',
    provider: 'ChatGPT',
    name: 'GPT-6 Astra',
    customSolFee: 0.95,
    updateCapUsd: 4.0,
    description: "OpenAI's highest-capability reasoning and coding model.",
    deepseekModel: 'deepseek-reasoner',
    nativeModel: 'o3'
  },
  {
    id: 'gpt-6-sol',
    provider: 'ChatGPT',
    name: 'GPT-6 Sol',
    customSolFee: 0.35,
    updateCapUsd: 1.0,
    description: "The default ChatGPT choice. Balanced speed and game design.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-chat',
    nativeModel: 'gpt-4o'
  },
  {
    id: 'gpt-6-luna',
    provider: 'ChatGPT',
    name: 'GPT-6 Luna',
    customSolFee: 0.2,
    updateCapUsd: 0.5,
    description: "OpenAI's fastest, lowest-cost model for compact arcade ideas.",
    deepseekModel: 'deepseek-chat',
    nativeModel: 'gpt-4o-mini'
  },
  // Gemini
  {
    id: 'gemini-3-1-pro',
    provider: 'Gemini',
    name: 'Gemini 3.1 Pro',
    customSolFee: 0.4,
    updateCapUsd: 1.0,
    description: "Google's most capable model. Google still labels it a preview.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-reasoner',
    nativeModel: 'gemini-2.5-pro'
  },
  {
    id: 'gemini-3-8-flash',
    provider: 'Gemini',
    name: 'Gemini 3.8 Flash',
    customSolFee: 0.3,
    updateCapUsd: 1.0,
    description: "Google's fast general model.",
    deepseekModel: 'deepseek-chat',
    nativeModel: 'gemini-2.5-flash'
  },
  // Grok
  {
    id: 'grok-4-7',
    provider: 'Grok',
    name: 'Grok 4.7',
    customSolFee: 0.3,
    updateCapUsd: 3.5,
    description: "xAI's flagship model.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-reasoner',
    nativeModel: 'grok-3'
  },
  // Kimi
  {
    id: 'kimi-k3',
    provider: 'Kimi',
    name: 'Kimi K3',
    customSolFee: 0.45,
    updateCapUsd: 1.5,
    description: "Moonshot AI's flagship long-context model.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-reasoner'
  },
  {
    id: 'kimi-k2-7-code',
    provider: 'Kimi',
    name: 'Kimi K2.7 Code',
    customSolFee: 0.25,
    updateCapUsd: 2.0,
    description: "Moonshot AI's specialist model tuned for single-file games.",
    deepseekModel: 'deepseek-chat'
  },
  // DeepSeek
  {
    id: 'deepseek-v4-flash',
    provider: 'DeepSeek',
    name: 'DeepSeek V4 Flash',
    customSolFee: 0.2,
    updateCapUsd: 2.0,
    description: "DeepSeek's fast coding model.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-chat'
  },
  // Qwen
  {
    id: 'qwen-3-8-max',
    provider: 'Qwen',
    name: 'Qwen 3.8 Max',
    customSolFee: 0.3,
    updateCapUsd: 0.5,
    description: "Alibaba's flagship Qwen coding model.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-chat'
  },
  // GLM
  {
    id: 'glm-5-3',
    provider: 'GLM',
    name: 'GLM 5.3',
    customSolFee: 0.25,
    updateCapUsd: 5.0,
    description: "Z.ai's flagship model, made for writing code.",
    isProviderDefault: true,
    deepseekModel: 'deepseek-reasoner'
  }
];

export function getModelById(idOrName?: string | null): AIModelSpec {
  if (!idOrName) {
    return AI_MODELS.find((m) => m.isTemplateDefault) || AI_MODELS[1];
  }
  return (
    AI_MODELS.find((m) => m.id === idOrName || m.name.toLowerCase() === idOrName.toLowerCase()) ||
    AI_MODELS.find((m) => m.isTemplateDefault) ||
    AI_MODELS[1]
  );
}
