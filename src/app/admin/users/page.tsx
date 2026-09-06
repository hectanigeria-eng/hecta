import type { Metadata } from "next";
import { UsersDirectory } from "@/features/admin/users-directory";

export const metadata: Metadata = {
  title: "Users — Hecta Admin",
  description: "Search, review and suspend tenant and landlord accounts.",
  robots: { index: false },
};

export default function AdminUsersPage() {
  return (
    <div className="flex w-full flex-col gap-8">
      <h1 className="font-heading text-2xl font-bold text-ink">Users</h1>
      <UsersDirectory />
    </div>
  );
}
