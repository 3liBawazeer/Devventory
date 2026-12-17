import { randomUUID } from 'node:crypto';
import { AiSettingsInput } from '@shared/features/ai/ai.types';
import { safeStorage } from 'electron';
import { eq } from 'drizzle-orm';
import { getDb } from '@main/database/client';
import { aiProfiles } from '@main/database/schema/ai';

function decryptKey(value: string): string {
  if (value.startsWith('plain:')) return value.slice(6);
  if (value.startsWith('enc:')) return safeStorage.decryptString(Buffer.from(value.slice(4), 'base64'));
  // Legacy installations stored either encrypted base64 or plain text.
  if (safeStorage.isEncryptionAvailable()) {
    try { return safeStorage.decryptString(Buffer.from(value, 'base64')); } catch {}
  }
  return value;
}

function encryptKey(value: string): string {
  return safeStorage.isEncryptionAvailable()
    ? 'enc:' + safeStorage.encryptString(value).toString('base64')
    : 'plain:' + value;
}

export class AiRepository {
  static async getProfile(id: string) {
    const [row] = await getDb().select().from(aiProfiles).where(eq(aiProfiles.id, id)).limit(1);
    if (!row) throw new Error('النموذج غير موجود. اختر نموذجاً محفوظاً من الإعدادات.');
    return { ...row, apiKey: decryptKey(row.apiKeyEncrypted) };
  }

  static async getOverview() {
    const rows = await getDb().select().from(aiProfiles);
    return { profiles: rows.map(({ id, name, provider, model, apiKeyEncrypted }) => ({
      id, name, provider, model, hasKey: Boolean(apiKeyEncrypted),
    })) };
  }

  static async saveSettings(input: AiSettingsInput) {
    const existing = input.id ? await this.getProfile(input.id) : null;
    const apiKey = input.apiKey.trim() || (existing?.provider === input.provider ? existing.apiKey : '');
    if (!input.name.trim() || !input.model.trim() || !apiKey) throw new Error('أدخل الاسم والنموذج ومفتاح API.');
    const row = { id: existing?.id || randomUUID(), name: input.name.trim(), provider: input.provider,
      model: input.model.trim(), apiKeyEncrypted: encryptKey(apiKey) };
    await getDb().insert(aiProfiles).values(row).onConflictDoUpdate({ target: aiProfiles.id, set: row });
  }

  static async deleteProfile(id: string) {
    await getDb().delete(aiProfiles).where(eq(aiProfiles.id, id));
  }
}
