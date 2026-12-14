import StaffLogin from "@/app/components/staff-login";

export default function MediaLoginPage() {
  return <StaffLogin title="Media Department" description="Sign in to manage church media, scripture, podcast and broadcasts." endpoint="/api/media/login" destination="/media" />;
}
