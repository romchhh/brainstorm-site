import EcoMonitoringView from '@/app/components/admin/pages/EcoMonitoringView';
import EcoParamsAdmin from '@/app/components/admin/pages/EcoParamsAdmin';

export default function AdminEcoPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <EcoMonitoringView />
      <EcoParamsAdmin />
    </div>
  );
}
