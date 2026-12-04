import { BootScreen } from "@/features/cyber-escape/screens/BootScreen";

export default function Page({
  searchParams,
}: {
  searchParams?: { session?: string | string[] };
}) {
  const value = searchParams?.session;
  const sessionMissing = Array.isArray(value)
    ? value.includes("missing")
    : value === "missing";

  return <BootScreen sessionMissing={sessionMissing} />;
}
