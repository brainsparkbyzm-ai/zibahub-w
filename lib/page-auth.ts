import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import type { Role } from "@/types/domain";

export async function requirePageRole(roles: Role[], nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  if (!roles.includes(user.role)) {
    redirect(user.role === "ADMIN" ? "/admin" : user.role === "EMPLOYER" ? "/employer" : "/dashboard");
  }
  return user;
}
