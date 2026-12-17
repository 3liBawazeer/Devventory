"use client";

import { useRenewalClock } from '../useServiceRenewals';
import { renewalDaysRemaining, RENEWAL_WARNING_DAYS } from '@/shared/features/services/service-renewal';
import { systemGateway } from '@/core/system.gateway';
import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ServiceItem } from '@/shared/features/services/service.types';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  Server,
  FolderOpen,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  CreditCard,
  Mail,
  Edit,
  Trash2,
  Info,
} from 'lucide-react';

interface ServiceDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: ServiceItem | null;
  projectName?: string;
  onEdit: (service: ServiceItem) => void;
  onDelete: (serviceId: number) => void;
  onRefresh?: () => void;
}

export const ServiceDetailsModal: React.FC<ServiceDetailsModalProps> = ({
  isOpen,
  onClose,
  service,
  projectName,
  onEdit,
  onDelete,
  onRefresh,
}) => {
  const { isRTL, t, language } = useLanguage();
  const renewalNow = useRenewalClock();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!service) return null;

  const handleCopy = (text: string, type: 'url' | 'email') => {
    navigator.clipboard.writeText(text);
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } else if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const daysRemaining = service.status === 'cancelled' ? null : renewalDaysRemaining(service.renewalDate, renewalNow);

  const billingCycleLabels: Record<string, string> = {
    daily: t.services.billing.daily,
    other: t.services.billing.other,
    monthly: t.services.billing.monthly,
    yearly: t.services.billing.yearly,
    one_time: t.services.billing.one_time,
    free: t.services.billing.free,
  };

  const statusLabels: Record<string, string> = {
    active: t.services.statusLabels.active,
    cancelled: t.services.statusLabels.cancelled,
    expired: t.services.statusLabels.expired,
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-2 border-b border-border/60 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  {service.serviceName}
                </DialogTitle>
                {projectName && (
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {t.services.modal.belongsTo} <span className="text-foreground font-semibold">{projectName}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {service.linkedApps && service.linkedApps.length > 0 ? (
                service.linkedApps.map((app) => (
                  <Badge
                    key={app.id}
                    variant="secondary"
                    className="text-[10px] bg-purple-500/15 text-purple-300 border border-purple-500/30"
                  >
                    {app.name}
                  </Badge>
                ))
              ) : service.appName ? (
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-purple-500/15 text-purple-300 border border-purple-500/30"
                >
                  {service.appName}
                </Badge>
              ) : null}
              {service.provider && (
                <Badge variant="outline" className="text-[10px] font-mono">
                  {service.provider}
                </Badge>
              )}
              <Badge
                variant={
                  service.status === 'active'
                    ? 'default'
                    : service.status === 'expired'
                    ? 'destructive'
                    : 'secondary'
                }
                className="text-[10px]"
              >
                {statusLabels[service.status] || service.status}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-xs py-2">
          {/* Cost & Plan Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-secondary/40 border border-border/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1 text-[11px]">
                <CreditCard className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t.services.modal.costTitle}</span>
              </div>
              <p className="text-base font-bold text-emerald-500">
                {formatCurrency(service.cost, service.currency, language)}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {billingCycleLabels[service.billingCycle] || service.billingCycle}
              </p>
            </div>

            <div className="bg-secondary/40 border border-border/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1 text-[11px]">
                <Calendar className="h-3.5 w-3.5 text-purple-500" />
                <span>{t.services.modal.renewalTitle}</span>
              </div>
              <p className="text-xs font-bold text-foreground font-mono">
                {formatDate(service.renewalDate, language)}
              </p>
              {daysRemaining !== null && (
                <p
                  className={`text-[10px] font-semibold mt-0.5 ${
                    daysRemaining < 0
                      ? 'text-rose-400'
                      : daysRemaining <= RENEWAL_WARNING_DAYS
                      ? 'text-amber-400'
                      : 'text-muted-foreground'
                  }`}
                >
                  {daysRemaining < 0
                    ? t.common.daysOverdue.replace('{days}', String(Math.abs(daysRemaining)))
                    : daysRemaining === 0
                    ? t.common.today
                    : t.common.daysRemaining.replace('{days}', String(daysRemaining))}
                </p>
              )}
            </div>

            <div className="bg-secondary/40 border border-border/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1 text-[11px]">
                <Info className="h-3.5 w-3.5 text-primary" />
                <span>{t.services.modal.planTitle}</span>
              </div>
              <p className="text-xs font-bold text-foreground truncate">
                {service.planName || (isRTL ? 'خطة عادية' : 'Standard Plan')}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {service.provider || t.common.unknown}
              </p>
            </div>
          </div>

          {/* Account/Email */}
          {service.emailAccount && (
            <div className="bg-secondary/30 border border-border/40 rounded-lg p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <div>
                  <span className="text-[10px] text-muted-foreground block">{t.services.modal.accountTitle}</span>
                  <span className="font-mono text-xs text-foreground font-semibold">
                    {service.emailAccount}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(service.emailAccount!, 'email')}
                className="h-7 px-2 text-[10px] gap-1"
              >
                {copiedEmail ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedEmail ? t.common.copied : t.common.copy}</span>
              </Button>
            </div>
          )}

          {/* Dashboard URL Section */}
          <div className="border border-border/60 rounded-lg p-3.5 bg-card space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-emerald-400" />
                <h3 className="font-semibold text-foreground text-xs">{t.services.modal.dashboardUrlTitle}</h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                {isRTL ? 'لوحة الويب' : 'Web Dashboard'}
              </span>
            </div>

            <div className="p-2 rounded-md bg-secondary/50 border border-border/40 text-[11px] font-mono text-muted-foreground text-start truncate">
              {service.dashboardUrl || t.services.modal.noDashboardUrl}
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-1">
              {service.dashboardUrl && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(service.dashboardUrl!, 'url')}
                    className="h-7 px-2.5 text-[10px] gap-1"
                  >
                    {copiedUrl ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedUrl ? t.common.copied : t.common.copyUrl}</span>
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => systemGateway.openExternal(service.dashboardUrl!)}
                    className="h-7 px-3 text-[11px] gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{t.services.modal.openInBrowser}</span>
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Notes Section */}
          {service.notes && (
            <div className="border border-border/50 rounded-lg p-3 bg-secondary/20 space-y-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground block">
                {t.services.modal.notesTitle}
              </span>
              <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                {service.notes}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-border/60 flex items-center justify-between sm:justify-between w-full">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                onDelete(service.id);
                onClose();
              }}
              className="h-7 px-3 text-[11px] gap-1"
            >
              <Trash2 className="h-3 w-3" />
              <span>{t.common.delete}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onEdit(service);
                onClose();
              }}
              className="h-7 px-3 text-[11px] gap-1"
            >
              <Edit className="h-3 w-3" />
              <span>{t.common.edit}</span>
            </Button>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={onClose} className="h-7 px-4 text-[11px]">
            {t.common.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
