import React, { useEffect, useState } from 'react';
import { Server, Plus, Search, Trash2, ExternalLink } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { ServiceItem } from '@shared/types/service.types';
import { formatCurrency, formatDate } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';

interface ServicesViewProps {
  onOpenNewServiceModal: () => void;
  onNavigateToProject: (projectId: number) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({ onOpenNewServiceModal, onNavigateToProject }) => {
  const [servicesList, setServicesList] = useState<ServiceItem[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchServicesData = async () => {
    setIsLoading(true);
    try {
      const [servRes, projRes] = await Promise.all([window.api.services.getAll(), window.api.projects.getAll()]);
      if (servRes.success) setServicesList(servRes.data || []);
      if (projRes.success && projRes.data) {
        const pMap = new Map<number, string>();
        projRes.data.forEach((p: any) => pMap.set(p.id, p.name));
        setProjectsMap(pMap);
      }
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServicesData();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذه الخدمة؟')) return;
    try {
      await window.api.services.delete(id);
      fetchServicesData();
    } catch (err) {
      console.error('Failed to delete service:', err);
    }
  };

  const filteredServices = servicesList.filter((s) => {
    const query = searchQuery.toLowerCase();
    const serviceName = (s.serviceName || '').toLowerCase();
    const provider = (s.provider || '').toLowerCase();
    const projectName = (projectsMap.get(s.projectId) || '').toLowerCase();
    return serviceName.includes(query) || provider.includes(query) || projectName.includes(query);
  });

  return (
    <div className="p-6 space-y-6 animate-in fade-in-0 duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">الخدمات المشتركة</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            إدارة كافة الاشتراكات، السيرفرات، وقواعد البيانات وحسابات الطرف الثالث
          </p>
        </div>
        <Button onClick={onOpenNewServiceModal} className="gap-2 text-xs">
          <Plus className="h-4 w-4" />
          <span>إضافة خدمة</span>
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث عن خدمة، مزود، أو مشروع..."
          className="pr-8 text-xs bg-background"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">جاري التحميل...</div>
          ) : filteredServices.length === 0 ? (
            <EmptyState
              icon={Server}
              title="لا توجد خدمات مضافة"
              description="أضف استضافتك، خدمات التحليلات، أو بوابات الدفع لمتابعة تكاليفها وتواريخ تجديدها"
              actionLabel="إضافة خدمة جديدة"
              onAction={onOpenNewServiceModal}
            />
          ) : (
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الخدمة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">المشروع</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">المزود</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الحساب</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">التكلفة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">التجديد</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">لوحة التحكم</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الحالة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredServices.map((s) => {
                  const projectName = projectsMap.get(s.projectId) || 'عام';
                  return (
                    <tr key={s.id} className="hover:bg-secondary/60 transition-colors group">
                      <td className="py-2.5 px-4 font-semibold text-foreground">{s.serviceName}</td>
                      <td className="py-2.5 px-4">
                        <span onClick={() => onNavigateToProject(s.projectId)} className="text-primary hover:underline cursor-pointer font-medium">{projectName}</span>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground">{s.provider || '—'}</td>
                      <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">{s.emailAccount || '—'}</td>
                      <td className="py-2.5 px-4 font-semibold text-emerald-500">
                        {formatCurrency(s.cost, s.currency)}<span className="text-muted-foreground font-normal">/{s.billingCycle}</span>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">{formatDate(s.renewalDate)}</td>
                      <td className="py-2.5 px-4">
                        {s.dashboardUrl ? (
                          <button
                            onClick={() => window.api.system.openExternal(s.dashboardUrl!)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary hover:bg-primary/10 hover:text-primary text-[10px] border border-border/40 transition-colors font-medium cursor-pointer"
                            title={s.dashboardUrl}
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>لوحة التحكم</span>
                          </button>
                        ) : (
                          <span className="text-muted-foreground text-[10px]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[10px]">
                          <span className={`h-2 w-2 rounded-full ${s.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}
                          className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
