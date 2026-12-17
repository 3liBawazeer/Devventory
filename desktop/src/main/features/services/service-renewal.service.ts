import { app, Notification, powerMonitor } from 'electron';
import { localDateKey, renewalDaysRemaining } from '@shared/features/services/service-renewal';
import { ServiceRenewalRepository } from './service-renewal.repository';

export class ServiceRenewalService {
  private static timer: ReturnType<typeof setInterval> | undefined;
  private static checking = false;
  private static openApp: () => void = () => { };
  // Keep native notifications alive and prevent duplicates while delivery is pending.
  private static notifications = new Map<number, { key: string; notification: Notification }>();
  private static onResume = () => { void this.check(); };

  static start(openApp: () => void) {
    if (this.timer) return;
    this.openApp = openApp;
    this.timer = setInterval(() => { void this.check(); }, 60_000);
    this.timer.unref();
    powerMonitor.on('resume', this.onResume);
    void this.check();
  }

  static requestCheck() {
    if (this.timer) void this.check();
  }

  static stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    powerMonitor.removeListener('resume', this.onResume);
    for (const { notification } of this.notifications.values()) notification.close();
    this.notifications.clear();
  }

  static async check(now = new Date()) {
    if (this.checking || !Notification.isSupported()) return;
    this.checking = true;
    try {
      const today = localDateKey(now);
      const rows = await ServiceRenewalRepository.getDue(now);
      const dueIds = new Set(rows.map(({ service }) => service.id));
      for (const [id, { notification }] of this.notifications) {
        if (!dueIds.has(id)) {
          notification.close();
          this.notifications.delete(id);
        }
      }
      for (const { service, reminder } of rows) {
        const renewalDate = service.renewalDate!;
        const key = `${renewalDate}:${today}`;

        if (reminder?.renewalDate === renewalDate && reminder.notifiedOn === today) continue;
        if (this.notifications.get(service.id)?.key === key) continue;

        this.notifications.get(service.id)?.notification.close();

        const days = renewalDaysRemaining(renewalDate, now)!;
        const ar = app.getLocale().startsWith('ar');
        const timing = ar
          ? days < 0 ? `متأخر منذ ${Math.abs(days)} يوم` : days === 0 ? 'مستحق اليوم' : `متبقي ${days} يوم`
          : days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? 'due today' : `${days} days remaining`;

        const notification = new Notification({
          title: ar ? 'Devventory — تذكير بتجديد الخدمة' : 'Devventory — Service renewal reminder',
          body: ar
            ? `الخدمة «${service.serviceName}»: ${timing}. موعد التجديد أو انتهاء الاشتراك: ${renewalDate.split('T')[0]}. جدد الاشتراك وحدّث تاريخ التجديد القادم في قسم الخدمات.`
            : `${service.serviceName}: ${timing}. Renewal or expiry: ${renewalDate.split('T')[0]}. Renew your subscription and update its next renewal date in Services.`,
        });
        this.notifications.set(service.id, { key, notification });
        const release = () => {
          if (this.notifications.get(service.id)?.notification === notification) this.notifications.delete(service.id);
        };
        notification.once('show', () => {
          void ServiceRenewalRepository.markNotified(service.id, renewalDate, today)
            .catch((error) => console.error('Failed to save renewal reminder:', error));
        });
        notification.once('click', () => this.openApp());
        notification.once('close', release);
        notification.once('failed', (_event, error) => {
          release();
          console.error('Failed to show renewal notification:', error);
        });
        try { notification.show(); }
        catch (error) { release(); console.error('Failed to show renewal notification:', error); }
      }
    } catch (error) {
      console.error('Failed to check service renewals:', error);
    } finally {
      this.checking = false;
    }
  }
}
