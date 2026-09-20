import { safeStorage } from 'electron';
import { eq } from 'drizzle-orm';
import { getDb } from '@main/database/client';
import { aiKeys, aiSettings } from '@main/database/schema/ai';

function decryptKey(encrypted: string | null): string {
  if (!encrypted) return '';
  try {
    const buffer = Buffer.from(encrypted, 'base64');
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buffer) : buffer.toString('utf8');
  } catch {
    return encrypted;
  }
}

function encryptKey(value: string): string {
  if (!value) return '';
  if (safeStorage.isEncryptionAvailable()) {
    try { return safeStorage.encryptString(value).toString('base64'); }
    catch { return value; }
  }
  return value;
}

export class AiRepository {
  static async getKeyForProvider(provider: string): Promise<{ apiKey: string; model: string } | null> {
    const db = getDb();
    const [row] = await db.select().from(aiKeys).where(eq(aiKeys.provider, provider)).limit(1);
    if (row?.apiKeyEncrypted) return { apiKey: decryptKey(row.apiKeyEncrypted), model: row.model };

    const [setting] = await db.select().from(aiSettings).where(eq(aiSettings.id, 1)).limit(1);
    if (setting?.provider === provider && setting.apiKeyEncrypted) {
      return { apiKey: decryptKey(setting.apiKeyEncrypted), model: setting.model };
    }
    return null;
  }

  static async getOverview() {
    const db = getDb();
    const [setting] = await db.select().from(aiSettings).where(eq(aiSettings.id, 1)).limit(1);
    const provider = setting?.provider || 'deepseek';
    const model = setting?.model || 'deepseek-reasoner';
    const allKeys = await db.select().from(aiKeys);
    const savedProviders = new Map<string, string>();

    for (const key of allKeys) {
      if (key.apiKeyEncrypted) savedProviders.set(key.provider, key.model);
    }
    if (setting?.apiKeyEncrypted) savedProviders.set(setting.provider, setting.model);

    return {
      provider,
      model,
      hasKey: savedProviders.has(provider),
      savedProviders: [...savedProviders].map(([savedProvider, savedModel]) => ({
        provider: savedProvider,
        model: savedModel,
        hasKey: true,
      })),
    };
  }

  static async saveSettings(provider: string, apiKey: string, model: string) {
    const db = getDb();
    if (apiKey) {
      const apiKeyEncrypted = encryptKey(apiKey);
      await db.insert(aiKeys).values({ provider, apiKeyEncrypted, model }).onConflictDoUpdate({
        target: aiKeys.provider,
        set: { apiKeyEncrypted, model },
      });
      await db.insert(aiSettings).values({ id: 1, provider, apiKeyEncrypted, model }).onConflictDoUpdate({
        target: aiSettings.id,
        set: { provider, apiKeyEncrypted, model },
      });
      return;
    }

    const existing = await AiRepository.getKeyForProvider(provider);
    await db.insert(aiSettings).values({
      id: 1,
      provider,
      apiKeyEncrypted: existing?.apiKey ? encryptKey(existing.apiKey) : null,
      model,
    }).onConflictDoUpdate({ target: aiSettings.id, set: { provider, model } });

    if (existing?.apiKey) {
      await db.insert(aiKeys).values({
        provider,
        apiKeyEncrypted: encryptKey(existing.apiKey),
        model,
      }).onConflictDoUpdate({ target: aiKeys.provider, set: { model } });
    }
  }
}
