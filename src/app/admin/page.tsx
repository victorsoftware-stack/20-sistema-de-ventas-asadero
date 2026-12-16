import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/security/guards";
import { getPublicMenu } from "@/services/menu-service";
import { getOrdersForActor } from "@/services/order-service";
import { listUsersForAdmin } from "@/services/auth-service";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "ADMIN") {
    redirect("/");
  }

  const [menu, orders, users] = await Promise.all([
    getPublicMenu(true),
    getOrdersForActor(user),
    listUsersForAdmin(),
  ]);

  return (
    <AdminDashboard
      categories={menu.categories}
      initialProducts={menu.products}
      initialOrders={orders}
      initialUsers={users}
      currentAdminId={user.id}
    />
  );
}
