import React, { useEffect, useState } from 'react';
import { Server, Plus, Search, Trash2, FolderOpen, ExternalLink } from 'lucide-react';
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
      if (servRes.success && servRes.data) setServicesList(servRes.data);
      if (projRes.success && projRes.data) setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
    } catch (err) { console.error(err); } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchServicesData(); }, []);

  const handleDeleteService = async (id: number) => {
    try { await window.api.services.delete(id); fetchServicesData(); } catch (err) { console.error(err); }
  };

  const filteredServices = servicesList.filter((s) =>
    s.serviceName.toLowerCase().includes(searchQuery.toLowerCase()) || (s.provider && s.provider.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  let monthlyTotal = 0, yearlyTotal = 0;
  for (const s of servicesList) {
    if (s.status === 'active') {
      if (s.billingCycle === 'monthly') { monthlyTotal += s.cost; yearlyTotal += s.cost * 12; }
      else if (s.billingCycle === 'yearly') { yearlyTotal += s.cost; monthlyTotal += s.cost / 12; }
    }
  }

  return (
    <div className="p-6 space-y-5 w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">الخدمات والتكاليف</h1>
        <Button onClick={onOpenNewServiceModal} size="sm" className="h-7 px-3 text-[11px] gap-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-md">
          <Plus className="h-3 w-3" />
          إضافة خدمة
        </Button>
      </div>

      {/* Expense Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1">التكلفة الشهرية</p>
          <p className="text-lg font-bold text-emerald-500">{formatCurrency(monthlyTotal)}</p>
        </div>
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1">التكلفة السنوية</p>
          <p className="text-lg font-bold text-purple-500">{formatCurrency(yearlyTotal)}</p>
        </div>
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <p className="text-[11px] text-muted-foreground mb-1">عدد الخدمات النشطة</p>
          <p className="text-lg font-bold text-primary">{servicesList.filter(s => s.status === 'active').length}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-64">
        <Search className="h-3.5 w-3.5 absolute right-2.5 top-[7px] text-muted-foreground" />
        <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="بحث..." className="pr-8 h-7 text-[11px]" />
      </div>

      {/* Table */}
      {filteredServices.length === 0 ? (
        <EmptyState icon={Server} title="لا توجد خدمات" description="سجل الخوادم والاشتراكات." actionLabel="إضافة خدمة" onAction={onOpenNewServiceModal} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="py-2.5 px-4 font-medium text-[11px]">الخدمة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">المشروع</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">المزود</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">الحساب</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">التكلفة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">التجديد</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">المجلد/الرابط</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">الحالة</th>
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
                        <div className="flex items-center gap-1">
                          {s.localFolderPath && (
                            <button
                              onClick={() => window.api.system.openFolder(s.localFolderPath!)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary hover:bg-primary/10 hover:text-primary text-[10px] border border-border/40 transition-colors"
                              title={s.localFolderPath}
                            >
                              <FolderOpen className="h-3 w-3" />
                              <span>مجلد</span>
                            </button>
                          )}
                          {s.dashboardUrl && (
                            <button
                              onClick={() => window.api.system.openExternal(s.dashboardUrl!)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary hover:bg-primary/10 hover:text-primary text-[10px] border border-border/40 transition-colors"
                              title={s.dashboardUrl}
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>لوحة</span>
                            </button>
                          )}
                          {!s.localFolderPath && !s.dashboardUrl && (
                            <span className="text-muted-foreground text-[10px]">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[10px]">
                          <span className={`h-2 w-2 rounded-full ${s.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteService(s.id)}
                          className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
