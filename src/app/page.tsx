import { getPublicMenu } from "@/services/menu-service";
import { StorefrontView } from "@/components/menu/storefront-view";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const menu = await getPublicMenu(false);

  return (
    <StorefrontView
      categories={menu.categories}
      products={menu.products}
      modifiers={menu.modifiers}
    />
  );
}
