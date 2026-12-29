import { Suspense } from "react";
import { AccountForm } from "@/features/session/account-form";

export const metadata = {
  title: "Create an account | Hecta",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <AccountForm mode="register" />
    </Suspense>
  );
}
