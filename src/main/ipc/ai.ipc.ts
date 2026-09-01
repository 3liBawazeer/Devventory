import { ipcMain, safeStorage } from 'electron';
import { IpcResponse } from '@shared/types/ipc.types';
import { getDb } from '../database/client';
import { aiSettings, aiKeys } from '../database/schema/ai';
import { eq } from 'drizzle-orm';

// Helper to decrypt string
function decryptKey(encrypted: string | null): string {
  if (!encrypted) return '';
  try {
    const buf = Buffer.from(encrypted, 'base64');
    return safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(buf)
      : buf.toString('utf8');
  } catch {
    return encrypted;
  }
}

// Helper to encrypt string
function encryptKey(plain: string): string {
  if (!plain) return '';
  if (safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.encryptString(plain).toString('base64');
    } catch {
      return plain;
    }
  }
  return plain;
}

// Get key for a specific provider
async function getKeyForProvider(provider: string): Promise<{ apiKey: string; model: string } | null> {
  const db = getDb();
  const [row] = await db.select().from(aiKeys).where(eq(aiKeys.provider, provider)).limit(1);
  if (row && row.apiKeyEncrypted) {
    return { apiKey: decryptKey(row.apiKeyEncrypted), model: row.model };
  }
  // Fallback to ai_settings if matched
  const [setting] = await db.select().from(aiSettings).where(eq(aiSettings.id, 1)).limit(1);
  if (setting && setting.provider === provider && setting.apiKeyEncrypted) {
    return { apiKey: decryptKey(setting.apiKeyEncrypted), model: setting.model };
  }
  return null;
}

// Get general settings + list of all providers with saved keys
async function getAiOverview() {
  const db = getDb();

  let activeProvider = 'deepseek';
  let activeModel = 'deepseek-reasoner';

  const [setting] = await db.select().from(aiSettings).where(eq(aiSettings.id, 1)).limit(1);
  if (setting) {
    activeProvider = setting.provider;
    activeModel = setting.model;
  }

  const allKeys = await db.select().from(aiKeys);
  const savedProvidersMap: Record<string, { model: string; hasKey: boolean }> = {};

  for (const k of allKeys) {
    if (k.apiKeyEncrypted) {
      savedProvidersMap[k.provider] = { model: k.model, hasKey: true };
    }
  }

  // Also include setting provider if it had a key
  if (setting?.apiKeyEncrypted) {
    savedProvidersMap[setting.provider] = { model: setting.model, hasKey: true };
  }

  return {
    provider: activeProvider,
    model: activeModel,
    hasKey: !!savedProvidersMap[activeProvider]?.hasKey,
    savedProviders: Object.entries(savedProvidersMap).map(([p, v]) => ({
      provider: p,
      model: v.model,
      hasKey: v.hasKey,
    })),
  };
}

async function saveAiSettings(provider: string, apiKey: string, model: string) {
  const db = getDb();

  if (apiKey) {
    const encryptedKey = encryptKey(apiKey);

    // Save in ai_keys table
    await db
      .insert(aiKeys)
      .values({ provider, apiKeyEncrypted: encryptedKey, model })
      .onConflictDoUpdate({
        target: aiKeys.provider,
        set: { apiKeyEncrypted: encryptedKey, model },
      });

    // Save in ai_settings table as active
    await db
      .insert(aiSettings)
      .values({ id: 1, provider, apiKeyEncrypted: encryptedKey, model })
      .onConflictDoUpdate({
        target: aiSettings.id,
        set: { provider, apiKeyEncrypted: encryptedKey, model },
      });
  } else {
    // Keep existing key in ai_keys if present
    const existing = await getKeyForProvider(provider);
    await db
      .insert(aiSettings)
      .values({
        id: 1,
        provider,
        apiKeyEncrypted: existing?.apiKey ? encryptKey(existing.apiKey) : null,
        model,
      })
      .onConflictDoUpdate({
        target: aiSettings.id,
        set: { provider, model },
      });

    if (existing?.apiKey) {
      await db
        .insert(aiKeys)
        .values({ provider, apiKeyEncrypted: encryptKey(existing.apiKey), model })
        .onConflictDoUpdate({
          target: aiKeys.provider,
          set: { model },
        });
    }
  }
}

// ─────────────────────────────────────────────
// Raw fetch → AI provider REST APIs
// ─────────────────────────────────────────────

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userMessage: string,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const isReasoning =
    model.startsWith('o1') || model.startsWith('o3') || model.includes('reasoner') || model.includes('r1');
  const body: any = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  };

  if (!isReasoning) {
    body.temperature = 0.2;
    body.response_format = { type: 'json_object' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    let msg = errText;
    try {
      const parsed = JSON.parse(errText);
      msg = parsed.error?.message || parsed.message || errText;
    } catch {}
    throw new Error(`API Error (${res.status}): ${msg}`);
  }

  const json = (await res.json()) as any;
  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('لم يتم إرجاع أي محتوى من النموذج.');
  }
  return content;
}

async function callAI(
  provider: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  if (provider === 'openai') {
    return callOpenAICompatible(
      'https://api.openai.com/v1/chat/completions',
      apiKey,
      model,
      systemPrompt,
      userMessage
    );
  }

  if (provider === 'deepseek') {
    return callOpenAICompatible(
      'https://api.deepseek.com/v1/chat/completions',
      apiKey,
      model,
      systemPrompt,
      userMessage
    );
  }

  if (provider === 'openrouter') {
    return callOpenAICompatible(
      'https://openrouter.ai/api/v1/chat/completions',
      apiKey,
      model,
      systemPrompt,
      userMessage,
      {
        'HTTP-Referer': 'https://monjez.app',
        'X-Title': 'Monjez Desktop App',
      }
    );
  }

  if (provider === 'groq') {
    return callOpenAICompatible(
      'https://api.groq.com/openai/v1/chat/completions',
      apiKey,
      model,
      systemPrompt,
      userMessage
    );
  }

  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userMessage }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      let msg = errText;
      try {
        const parsed = JSON.parse(errText);
        msg = parsed.error?.message || errText;
      } catch {}
      throw new Error(`Gemini Error (${res.status}): ${msg}`);
    }
    const json = (await res.json()) as any;
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('لم يتم إرجاع أي نص من Gemini.');
    return text;
  }

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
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
    if (!res.ok) {
      const errText = await res.text();
      let msg = errText;
      try {
        const parsed = JSON.parse(errText);
        msg = parsed.error?.message || errText;
      } catch {}
      throw new Error(`Anthropic Error (${res.status}): ${msg}`);
    }
    const json = (await res.json()) as any;
    const text: string = json.content?.[0]?.text || '';
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    return match ? match[1].trim() : text;
  }

  if (provider === 'ollama') {
    const baseUrl = apiKey || 'http://localhost:11434';
    const res = await fetch(`${baseUrl}/api/chat`, {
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
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Ollama Error (${res.status}): ${errText}`);
    }
    const json = (await res.json()) as any;
    return json.message?.content || '';
  }

  throw new Error(`مزود غير مدعوم: ${provider}`);
}

function buildExtractTasksSystemPrompt() {
  return `أنت مساعد ذكي متخصص في استخراج المهام من الملاحظات والنصوص التقنية والعامة.
مهمتك: قراءة النص الذي يرسله المستخدم واستخراج قائمة مرتبة بالمهام القابلة للتنفيذ.

قواعد مهمة:
- استخرج فقط المهام الفعلية القابلة للتنفيذ (أفعال ملموسة).
- لا تستخرج معلومات أو ملاحظات توثيقية.
- رتّب المهام حسب الأولوية المنطقية.
- أعطِ كل مهمة أولوية: urgent أو high أو medium أو low.
- اجعل عنوان المهمة مختصراً وواضحاً (لا يتجاوز 120 حرفاً).
- يمكنك إضافة وصف قصير للمهمة إذا لزم الأمر.
- إذا لم تجد أي مهمة قابلة للتنفيذ، أرجع قائمة فارغة.

أرجع النتيجة كائن JSON بالتنسيق التالي فقط (بدون أي نص آخر):
{
  "tasks": [
    {
      "title": "عنوان المهمة",
      "description": "وصف اختياري للمهمة",
      "priority": "high"
    }
  ]
}`;
}

function parseTasksFromResponse(raw: string): Array<{ title: string; description?: string; priority: string }> {
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('لم يتمكن الذكاء الاصطناعي من إرجاع بيانات JSON صالحة.');
    parsed = JSON.parse(match[0]);
  }
  return Array.isArray(parsed.tasks) ? parsed.tasks : [];
}

// ─────────────────────────────────────────────
// Register IPC handlers
// ─────────────────────────────────────────────

export function registerAiIpc() {
  // Save settings
  ipcMain.handle(
    'ai:saveSettings',
    async (
      _event,
      input: { provider: string; apiKey: string; model: string }
    ): Promise<IpcResponse> => {
      try {
        await saveAiSettings(input.provider, input.apiKey, input.model);
        return { success: true, data: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'تعذر حفظ الإعدادات' };
      }
    }
  );

  // Get settings overview
  ipcMain.handle('ai:getSettings', async (): Promise<IpcResponse> => {
    try {
      const overview = await getAiOverview();
      return { success: true, data: overview };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // Test connection
  ipcMain.handle(
    'ai:testConnection',
    async (
      _event,
      input: { provider: string; apiKey: string; model: string }
    ): Promise<IpcResponse> => {
      try {
        let keyToUse = input.apiKey;
        if (!keyToUse && input.provider !== 'ollama') {
          const saved = await getKeyForProvider(input.provider);
          if (!saved?.apiKey) {
            return { success: false, error: 'لا يوجد مفتاح API أدخلته أو تم حفظه سابقاً لهذا المزود.' };
          }
          keyToUse = saved.apiKey;
        }
        const result = await callAI(
          input.provider,
          keyToUse,
          input.model,
          'You are a test assistant. Output valid JSON object format: {"status":"ok"}',
          'Return json status ok.'
        );
        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err.message || 'فشل الاتصال' };
      }
    }
  );

  // Extract tasks
  ipcMain.handle(
    'ai:extractTasks',
    async (
      _event,
      input: { noteContent: string; customPrompt?: string; provider?: string; model?: string }
    ): Promise<IpcResponse> => {
      try {
        const overview = await getAiOverview();
        let targetProvider = input.provider || overview.provider || 'deepseek';
        let targetModel = input.model || overview.model || 'deepseek-reasoner';

        let targetKey = '';
        if (targetProvider !== 'ollama') {
          const savedKey = await getKeyForProvider(targetProvider);
          if (!savedKey?.apiKey) {
            return {
              success: false,
              error: `لا يوجد مفتاح API محفوظ لمزود (${targetProvider}). يرجى إضافة المفتاح من الإعدادات.`,
            };
          }
          targetKey = savedKey.apiKey;
          if (!input.model) targetModel = savedKey.model || targetModel;
        }

        const systemPrompt = buildExtractTasksSystemPrompt();
        const userMessage = input.customPrompt
          ? `تعليمات إضافية: ${input.customPrompt}\n\n--- محتوى الملاحظة ---\n${input.noteContent}`
          : `--- محتوى الملاحظة ---\n${input.noteContent}`;

        const rawResponse = await callAI(targetProvider, targetKey, targetModel, systemPrompt, userMessage);
        const tasks = parseTasksFromResponse(rawResponse);
        return { success: true, data: tasks };
      } catch (err: any) {
        return { success: false, error: err.message || 'تعذر استخراج المهام' };
      }
    }
  );
}
