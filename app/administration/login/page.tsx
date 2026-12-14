import StaffLogin from "@/app/components/staff-login";

export default function AdministrationLoginPage() {
  return <StaffLogin title="Church Administration" description="Sign in to manage church administration, records and operations." endpoint="/api/administration/login" destination="/administration" />;
}
