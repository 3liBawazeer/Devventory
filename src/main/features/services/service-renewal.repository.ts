import { getDb } from '@main/database/client';
import { servicesList, serviceRenewalReminders } from '@main/database/schema';
import { eq } from 'drizzle-orm';
import { needsRenewal } from '@shared/features/services/service-renewal';

export class ServiceRenewalRepository {
  static async getDue(now: Date) {
    const rows = await getDb().select({
      service: servicesList,
      reminder: serviceRenewalReminders,
    }).from(servicesList).leftJoin(serviceRenewalReminders, eq(servicesList.id, serviceRenewalReminders.serviceId));
    return rows.filter(({ service }) => needsRenewal(service, now));
  }

  static async markNotified(serviceId: number, renewalDate: string, notifiedOn: string) {
    await getDb().insert(serviceRenewalReminders).values({ serviceId, renewalDate, notifiedOn })
      .onConflictDoUpdate({ target: serviceRenewalReminders.serviceId, set: { renewalDate, notifiedOn } });
  }
}
