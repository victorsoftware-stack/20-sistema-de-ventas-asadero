import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/security/guards";
import { getPublicMenu } from "@/services/menu-service";
import { getOrdersForActor } from "@/services/order-service";
import { PosTerminal } from "@/components/pos/pos-terminal";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/pos");
  }
  if (user.role !== "CASHIER" && user.role !== "ADMIN") {
    redirect("/");
  }

  const [menu, initialOrders] = await Promise.all([
    getPublicMenu(false),
    getOrdersForActor(user),
  ]);

  return (
    <PosTerminal
      categories={menu.categories}
      products={menu.products}
      modifiers={menu.modifiers}
      initialOrders={initialOrders}
    />
  );
}
