import { redirect } from "next/navigation";

export default function MediaLoginRedirect() {
  redirect("/admin/login");
}
