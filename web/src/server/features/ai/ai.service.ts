import type { AiSettingsInput, ExtractionInput, ExtractionKind } from '@/shared/features/ai/ai.types';
import { buildExtractionPrompt, parseExtractionResponse } from './ai-extraction';
import { AiRepository } from './ai.repository';

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userMessage: string,
  extraHeaders: Record<string, string> = {}
) {
  const reasoning =
    model.startsWith('gpt-5') ||
    model.startsWith('gpt-6') ||
    model.startsWith('o1') ||
    model.startsWith('o3') ||
    model.includes('reasoner') ||
    model.includes('r1');
  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  };
  if (!reasoning) {
    body.temperature = 0.2;
    body.response_format = { type: 'json_object' };
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...extraHeaders };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!response.ok) {
    const rawError = await response.text();
    let message = rawError;
    try {
      const parsed = JSON.parse(rawError);
      message = parsed.error?.message || parsed.message || rawError;
    } catch {}
    throw new Error(`API Error (${response.status}): ${message}`);
  }
  const json = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('لم يتم إرجاع أي محتوى من النموذج.');
  return content;
}

async function callAi(
  provider: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userMessage: string
) {
  if (provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, instructions: systemPrompt, input: userMessage }),
    });
    const json = (await response.json()) as {
      error?: { message?: string };
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    if (!response.ok) throw new Error(json.error?.message || `API Error (${response.status})`);
    const text = json.output
      ?.flatMap((item) => item.content || [])
      .filter((item) => item.type === 'output_text')
      .map((item) => item.text || '')
      .join('');
    if (!text) throw new Error('لم يتم إرجاع أي محتوى من النموذج.');
    return text;
  }

  const compatibleEndpoints: Record<string, { url: string; headers?: Record<string, string> }> = {
    deepseek: { url: 'https://api.deepseek.com/v1/chat/completions' },
    openrouter: {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: { 'X-Title': 'Devventory' },
    },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions' },
  };
  const compatible = compatibleEndpoints[provider];
  if (compatible) {
    return callOpenAiCompatible(
      compatible.url,
      apiKey,
      model,
      systemPrompt,
      userMessage,
      compatible.headers
    );
  }

  if (provider === 'gemini') {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!response.ok) {
      const rawError = await response.text();
      let message = rawError;
      try {
        message = JSON.parse(rawError).error?.message || rawError;
      } catch {}
      throw new Error(`Gemini Error (${response.status}): ${message}`);
    }
    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('لم يتم إرجاع أي نص من Gemini.');
    return text;
  }

  if (provider === 'anthropic') {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });
    if (!response.ok) {
      const rawError = await response.text();
      let message = rawError;
      try {
        message = JSON.parse(rawError).error?.message || rawError;
      } catch {}
      throw new Error(`Anthropic Error (${response.status}): ${message}`);
    }
    const json = (await response.json()) as { content?: Array<{ text?: string }> };
    const text: string = json.content?.[0]?.text || '';
    const fencedJson = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    return fencedJson ? fencedJson[1].trim() : text;
  }

  if (provider === 'ollama') {
    const response = await fetch(`${apiKey || 'http://localhost:11434'}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      }),
    });
    if (!response.ok) throw new Error(`Ollama Error (${response.status}): ${await response.text()}`);
    const json = (await response.json()) as { message?: { content?: string } };
    return json.message?.content || '';
  }

  throw new Error(`مزود غير مدعوم: ${provider}`);
}

export class AiService {
  static deleteProfile(userId: number, id: string) {
    return AiRepository.deleteProfile(userId, id);
  }

  static saveSettings(userId: number, input: AiSettingsInput) {
    if (
      !['openai', 'gemini', 'anthropic', 'deepseek', 'openrouter', 'ollama', 'groq'].includes(
        input.provider
      )
    ) {
      throw new Error('مزود غير مدعوم');
    }
    return AiRepository.saveSettings(userId, input);
  }

  static getSettings(userId: number) {
    return AiRepository.getOverview(userId);
  }

  static async testConnection(userId: number, input: AiSettingsInput) {
    let apiKey = input.apiKey;
    if (!apiKey && input.provider !== 'ollama') {
      const saved = input.id ? await AiRepository.getProfile(userId, input.id) : null;
      if (saved && saved.provider !== input.provider) throw new Error('أدخل مفتاحاً للمزود الجديد.');
      if (!saved?.apiKey) throw new Error('لا يوجد مفتاح API أدخلته أو تم حفظه سابقاً لهذا المزود.');
      apiKey = saved.apiKey;
    }
    return callAi(
      input.provider,
      apiKey,
      input.model,
      'You are a test assistant. Output valid JSON object format: {"status":"ok"}',
      'Return json status ok.'
    );
  }

  static async extract(userId: number, kind: ExtractionKind, input: ExtractionInput) {
    if (!input.profileId) throw new Error('اختر نموذجاً محفوظاً له مفتاح API.');
    const { provider, model, apiKey } = await AiRepository.getProfile(userId, input.profileId);
    if (!apiKey) throw new Error('أضف مفتاح API لهذا النموذج من الإعدادات.');

    const message = input.customPrompt
      ? `تعليمات إضافية: ${input.customPrompt}\n\n--- محتوى الملاحظة ---\n${input.noteContent}`
      : `--- محتوى الملاحظة ---\n${input.noteContent}`;
    const response = await callAi(provider, apiKey, model, buildExtractionPrompt(kind), message);
    return parseExtractionResponse(response, kind);
  }
}
