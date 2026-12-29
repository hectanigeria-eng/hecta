import { Suspense } from "react";
import { AccountForm } from "@/features/session/account-form";

export const metadata = {
  title: "Reset password | Hecta",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <AccountForm mode="reset-password" />
    </Suspense>
  );
}
