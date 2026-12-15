import { Plus } from "lucide-react";
import Link from "next/link";
import { VerifyBanner } from "@/components/auth/forms";
import { PortfolioList } from "@/components/dashboard/portfolio-list";
import { buttonClass } from "@/components/ui/button-class";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/session";

export default async function DashboardPage() {
  const user = await requireUser();
  const first = user.fullName.split(" ")[0];
  return (
    <>
      {!user.emailVerified && <VerifyBanner />}
      <PageHeader
        title={first ? `Welcome back, ${first}` : "Welcome back"}
        description="Build, edit and export your portfolios."
        actions={
          <Link href="/dashboard/new" className={buttonClass("primary")}>
            <Plus className="size-4" /> New portfolio
          </Link>
        }
      />
      <PortfolioList />
    </>
  );
}
