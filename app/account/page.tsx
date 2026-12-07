import { MyProfilePage } from "@/components/Profile";

export const metadata = { title: "My profile" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-6">
      <MyProfilePage />
    </div>
  );
}
