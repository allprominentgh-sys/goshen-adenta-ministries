import { redirect } from "next/navigation";

export default function AdministrationLoginRedirect() {
  redirect("/admin/login");
}
