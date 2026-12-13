import { redirect } from "next/navigation";

export default function MediaFirstLoginRedirect() {
  redirect("/staff/first-login");
}
