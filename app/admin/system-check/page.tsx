import { SystemCheck } from "@/components/admin/SystemCheck";

export default function AdminSystemCheckPage() {
  return (
    <div className="zh-admin-system-page">
      <h1 className="page-title">System checks</h1>
      <p>Check database availability and SMTP readiness. Test email is sent only to the signed-in administrator's own address.</p>
      <SystemCheck />
    </div>
  );
}
