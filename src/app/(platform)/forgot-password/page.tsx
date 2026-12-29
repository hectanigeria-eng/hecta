import { Suspense } from "react";
import { AccountForm } from "@/features/session/account-form";

export const metadata = {
  title: "Forgot password | Hecta",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <AccountForm mode="forgot-password" />
    </Suspense>
  );
}
