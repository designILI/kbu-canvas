import { PersonPage } from "@/components/Profile";

export const metadata = { title: "Profile" };

export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PersonPage id={id} />;
}
