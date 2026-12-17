import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { aiProfiles } from '@/server/db/schema';
import type { AiSettingsInput } from '@/shared/features/ai/ai.types';

function getAesKey(): Buffer {
  const secret = process.env.AUTH_SECRET || 'masharee3y-local-dev-secret-change-in-production';
  return createHash('sha256').update(secret).digest();
}

function encryptKey(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getAesKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `gcm:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptKey(value: string): string {
  if (value.startsWith('plain:')) return value.slice(6);
  if (value.startsWith('gcm:')) {
    const [, ivHex, tagHex, dataHex] = value.split(':');
    if (!ivHex || !tagHex || !dataHex) return '';
    const decipher = createDecipheriv('aes-256-gcm', getAesKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }
  return value;
}

export class AiRepository {
  static async getProfile(userId: number, id: string) {
    const [row] = await getDb()
      .select()
      .from(aiProfiles)
      .where(and(eq(aiProfiles.id, id), eq(aiProfiles.userId, userId)))
      .limit(1);
    if (!row) throw new Error('النموذج غير موجود. اختر نموذجاً محفوظاً من الإعدادات.');
    return { ...row, apiKey: decryptKey(row.apiKeyEncrypted) };
  }

  static async getOverview(userId: number) {
    const rows = await getDb().select().from(aiProfiles).where(eq(aiProfiles.userId, userId));
    return {
      profiles: rows.map(({ id, name, provider, model, apiKeyEncrypted }) => ({
        id,
        name,
        provider,
        model,
        hasKey: Boolean(apiKeyEncrypted),
      })),
    };
  }

  static async saveSettings(userId: number, input: AiSettingsInput) {
    const existing = input.id ? await this.getProfile(userId, input.id) : null;
    const apiKey =
      input.apiKey.trim() || (existing?.provider === input.provider ? existing.apiKey : '');
    if (!input.name.trim() || !input.model.trim() || !apiKey) {
      throw new Error('أدخل الاسم والنموذج ومفتاح API.');
    }
    const row = {
      id: existing?.id || randomUUID(),
      userId,
      name: input.name.trim(),
      provider: input.provider,
      model: input.model.trim(),
      apiKeyEncrypted: encryptKey(apiKey),
    };
    await getDb()
      .insert(aiProfiles)
      .values(row)
      .onConflictDoUpdate({
        target: aiProfiles.id,
        set: {
          name: row.name,
          provider: row.provider,
          model: row.model,
          apiKeyEncrypted: row.apiKeyEncrypted,
        },
      });
  }

  static async deleteProfile(userId: number, id: string) {
    await getDb()
      .delete(aiProfiles)
      .where(and(eq(aiProfiles.id, id), eq(aiProfiles.userId, userId)));
  }
}
