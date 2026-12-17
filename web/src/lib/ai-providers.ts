export interface AiProviderConfig {
  id: string;
  name: string;
  label: string;
  models: string[];
  modelHints?: Record<string, string>;
  modelNote?: string;
  keyLabel: string;
  keyPlaceholder: string;
  docsUrl: string;
}

// Reviewed 2026-09-21. Economy-oriented text models first; IDs must match the provider.
// https://developers.openai.com/api/docs/models
// https://ai.google.dev/gemini-api/docs/pricing
// https://platform.claude.com/docs/en/models/overview
// https://platform.claude.com/docs/en/about-claude/model-deprecations
// https://api-docs.deepseek.com/quick_start/pricing/
// https://openrouter.ai/models
export const AI_PROVIDERS: AiProviderConfig[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    label: 'DeepSeek',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
    modelHints: { 'deepseek-flash': 'اقتصادي للملاحظات', 'deepseek-v4-pro': 'للتحليل المعقد' },
    modelNote: 'يوفر DeepSeek المباشر نموذجين حالياً. لخيارات أكثر اختر OpenRouter.',
    keyLabel: 'مفتاح DeepSeek API',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    label: 'Google Gemini',
    models: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-3.8-flash'],
    modelHints: { 'gemini-3.5-flash-lite': 'اقتصادي للملاحظات', 'gemini-3.1-flash-lite': 'اقتصادي', 'gemini-3.8-flash': 'للتحليل المعقد' },
    keyLabel: 'مفتاح Google AI API',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    label: 'OpenAI',
    models: ['gpt-5-nano', 'gpt-5.6-luna', 'gpt-5-mini', 'gpt-5.6-terra', 'gpt-5.6-sol', 'gpt-6-astra'],
    modelHints: { 'gpt-5-nano': 'اقتصادي للتلخيص والتصنيف', 'gpt-5.6-luna': 'اقتصادي للملاحظات', 'gpt-5-mini': 'اقتصادي', 'gpt-5.6-terra': 'متوازن', 'gpt-5.6-sol': 'أعلى تكلفة', 'gpt-6-astra': 'أعلى تكلفة' },
    keyLabel: 'مفتاح OpenAI API',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    label: 'Anthropic Claude',
    models: ['claude-haiku-4-5-20251001', 'claude-sonnet-5', 'claude-sonnet-4-6', 'claude-opus-5', 'claude-fable-5-1'],
    modelHints: { 'claude-haiku-4-5-20251001': 'اقتصادي للملاحظات', 'claude-sonnet-5': 'متوازن', 'claude-sonnet-4-6': 'متوازن', 'claude-opus-5': 'أعلى تكلفة', 'claude-fable-5-1': 'أعلى تكلفة' },
    keyLabel: 'مفتاح Anthropic API',
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    label: 'OpenRouter',
    models: ['mistralai/mistral-small-3.2-24b-instruct', 'meta-llama/llama-3.3-70b-instruct', 'qwen/qwen3-235b-a22b-2507', 'google/gemini-3.1-flash-lite', 'openai/gpt-5-mini'],
    modelNote: 'تختلف الأسعار والتوفر حسب مزود التشغيل داخل OpenRouter.',
    keyLabel: 'مفتاح OpenRouter API',
    keyPlaceholder: 'sk-or-v1-...',
    docsUrl: 'https://openrouter.ai/keys',
  },
];
