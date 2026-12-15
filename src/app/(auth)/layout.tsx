import { redirect } from "next/navigation";

export default function AuthLayout(): never {
  redirect("/builder");
}
