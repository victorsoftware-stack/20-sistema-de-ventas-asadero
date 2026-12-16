import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/security/guards";
import { getOrdersForActor } from "@/services/order-service";
import { OrdersList } from "@/components/orders/orders-list";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/orders");
  }

  const orders = await getOrdersForActor(user);
  return <OrdersList orders={orders} />;
}
