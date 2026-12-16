import type { Metadata } from "next";
import { Bitter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { I18nProvider } from "@/i18n/context";
import { CartProvider } from "@/components/providers/cart-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { getSessionUser } from "@/lib/security/guards";
import { CharcoalBackdrop } from "@/components/layout/charcoal-backdrop";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const bitter = Bitter({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Biti Asadero | Cortes de Pollo Asado al Carbón",
  description:
    "Sistema de Ventas Online, POS y Administración para Biti Asadero. Pollo asado al carbón de encina, pedidos por WhatsApp y comanda en vivo.",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const initialUser = await getSessionUser();

  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${bitter.variable} dark`}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#d94e28]/30">
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider initialUser={initialUser}>
              <CartProvider>
                <CharcoalBackdrop />
                <Navbar />
                <main className="relative z-10 flex-1">{children}</main>
                <Footer />
                <CartDrawer />
              </CartProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
