import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
}));
import type {
  CategoryRecord,
  ModifierRecord,
  ProductRecord,
} from "@/db/schema";
import { I18nProvider, useI18n } from "@/i18n/context";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { StorefrontView } from "@/components/menu/storefront-view";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Navbar } from "@/components/layout/navbar";

const mockCategories: CategoryRecord[] = [
  {
    id: "cat-1",
    slug: "cortes-pollo",
    nameEs: "Cortes de Pollo Asado",
    nameEn: "Roasted Chicken Cuts",
    descriptionEs: "",
    descriptionEn: "",
    sortOrder: 1,
  },
  {
    id: "cat-2",
    slug: "guarniciones",
    nameEs: "Guarniciones Rústicas",
    nameEn: "Rustic Sides",
    descriptionEs: "",
    descriptionEn: "",
    sortOrder: 2,
  },
];

const mockProducts: ProductRecord[] = [
  {
    id: "prod-1",
    categoryId: "cat-1",
    slug: "pollo-entero-espiedo-carbon",
    nameEs: "Pollo Entero al Espiedo al Carbón",
    nameEn: "Whole Charcoal Rotisserie Chicken",
    descriptionEs: "Asado lentamente al carbón",
    descriptionEn: "Slow-roasted over charcoal",
    priceCents: 1690,
    imageUrl: "/images/menu/grilled-breast.jpg",
    cutType: "WHOLE_CHICKEN",
    badge: "BEST_SELLER",
    prepMinutes: 20,
    servings: 4,
    stock: 20,
    isAvailable: true,
    isFeatured: true,
    allowCustomModifiers: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "prod-2",
    categoryId: "cat-2",
    slug: "patatas-fritas-crujientes",
    nameEs: "Patatas Fritas Crujientes",
    nameEn: "Crispy French Fries",
    descriptionEs: "Crujientes al punto de sal",
    descriptionEn: "Crispy golden fries",
    priceCents: 380,
    imageUrl: "/images/menu/crispy-fries.jpg",
    cutType: "SIDE",
    badge: null,
    prepMinutes: 8,
    servings: 2,
    stock: 40,
    isAvailable: true,
    isFeatured: false,
    allowCustomModifiers: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const mockModifiers: ModifierRecord[] = [
  {
    id: "mod-1",
    groupType: "SAUCE",
    nameEs: "Salsa BBQ Ahumada",
    nameEn: "Smoky BBQ Sauce",
    priceDeltaCents: 80,
    isAvailable: true,
  },
];

function LocaleHelper() {
  const { locale } = useI18n();
  return <span data-testid="active-locale">{locale}</span>;
}

describe("Biti Asadero Storefront UI Integration", () => {
  function renderStorefront() {
    return render(
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider initialUser={null}>
            <CartProvider>
              <LocaleHelper />
              <Navbar />
              <StorefrontView
                categories={mockCategories}
                products={mockProducts}
                modifiers={mockModifiers}
              />
              <CartDrawer />
            </CartProvider>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    );
  }

  it("filters menu by search and category, switches ES/EN, and customizes cart item", () => {
    renderStorefront();

    expect(
      screen.getByText("Pollo Entero al Espiedo al Carbón")
    ).toBeInTheDocument();

    // Filter by search
    fireEvent.change(screen.getByTestId("menu-search"), {
      target: { value: "Patatas" },
    });
    expect(
      screen.queryByText("Pollo Entero al Espiedo al Carbón")
    ).not.toBeInTheDocument();
    expect(screen.getByText("Patatas Fritas Crujientes")).toBeInTheDocument();

    // Clear search & switch language to EN
    fireEvent.change(screen.getByTestId("menu-search"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("lang-toggle"));
    expect(screen.getByTestId("active-locale")).toHaveTextContent("en");
    expect(
      screen.getByText("Whole Charcoal Rotisserie Chicken")
    ).toBeInTheDocument();

    // Customize & add chicken to cart
    fireEvent.click(
      screen.getByTestId("customize-btn-pollo-entero-espiedo-carbon")
    );
    fireEvent.click(screen.getByTestId("confirm-customize-add"));

    // Cart drawer opens automatically and renders WhatsApp link
    expect(screen.getByTestId("cart-badge")).toHaveTextContent("1");
    const waLink = screen.getByTestId("whatsapp-direct-link");
    expect(waLink.getAttribute("href")).toContain("https://wa.me/34600123456");
  });
});
