import StaffLogin from "@/app/components/staff-login";

export default function PastorLoginPage() {
  return <StaffLogin title="Pastor Portal" description="Sign in to access pastoral oversight, reports and church services." endpoint="/api/pastor/login" destination="/pastor" />;
}
