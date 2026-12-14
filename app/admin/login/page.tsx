import StaffLogin from "@/app/components/staff-login";

export default function SuperAdminLoginPage() {
  return <StaffLogin title="Super Admin" description="Sign in to manage the entire Goshen Ministries platform." endpoint="/api/admin/login" destination="/admin" identifierLabel="Username" />;
}
