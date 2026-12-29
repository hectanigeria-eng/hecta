import { Profile } from "@/features/session/profile";

export const metadata = {
  title: "Your profile | Hecta",
  robots: { index: false },
};

export default function ProfilePage() {
  return <Profile />;
}
