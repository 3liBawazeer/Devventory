export interface AiProviderConfig {
  id: string;
  name: string;
  label: string;
  models: string[];
  keyLabel: string;
  keyPlaceholder: string;
  docsUrl: string;
}

export const AI_PROVIDERS: AiProviderConfig[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    label: 'DeepSeek (مباشر 🔥)',
    models: ['deepseek-reasoner', 'deepseek-chat'],
    keyLabel: 'مفتاح DeepSeek API',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    label: 'Google Gemini ⚡',
    models: ['gemini-3.5-flash', 'gemini-3.1-pro-preview', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    keyLabel: 'مفتاح Google AI API',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    label: 'OpenAI 🤖',
    models: ['gpt-5', 'gpt-5-mini', 'o3', 'o3-mini', 'gpt-4o'],
    keyLabel: 'مفتاح OpenAI API',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    label: 'Anthropic Claude 🧠',
    models: ['claude-sonnet-5', 'claude-opus-5', 'claude-haiku-4-5', 'claude-fable-5'],
    keyLabel: 'مفتاح Anthropic API',
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    label: 'OpenRouter (جميع النماذج 🚀)',
    models: [
      'deepseek/deepseek-r1',
      'deepseek/deepseek-chat',
      'anthropic/claude-sonnet-5',
      'google/gemini-3.5-flash',
      'openai/gpt-5',
    ],
    keyLabel: 'مفتاح OpenRouter API',
    keyPlaceholder: 'sk-or-v1-...',
    docsUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    label: 'Ollama (محلي 💻)',
    models: ['deepseek-r1', 'llama3.3', 'qwen2.5'],
    keyLabel: 'رابط Ollama (اختياري)',
    keyPlaceholder: 'http://localhost:11434',
    docsUrl: 'https://ollama.com',
  },
];
