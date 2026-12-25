import AdminDashboard from "./admin-dashboard";
import { isDbConfigured } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function Page() {
  return <AdminDashboard dbConnected={isDbConfigured} />;
}
