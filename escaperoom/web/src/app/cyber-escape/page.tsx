import { BootScreen } from "../../features/cyber-escape/screens/BootScreen";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<{ session?: string | string[] }>;
}) {
  const resolved = searchParams ? await searchParams : undefined;
  const value = resolved?.session;
  const sessionMissing = Array.isArray(value)
    ? value.includes("missing")
    : value === "missing";

  return <BootScreen sessionMissing={sessionMissing} />;
}
