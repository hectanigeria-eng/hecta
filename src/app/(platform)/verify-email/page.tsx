import { Suspense } from "react";
import { AccountForm } from "@/features/session/account-form";

export const metadata = {
  title: "Verify your email | Hecta",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <AccountForm mode="verify-email" />
    </Suspense>
  );
}
