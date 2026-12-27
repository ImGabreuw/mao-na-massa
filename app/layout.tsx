import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/600.css";
import "./style.css";
import "./guide.css";
export const metadata = {
  title: "Mão na Massa • Caderno de pizza",
  description: "Planeje sua pizza, acompanhe o preparo e registre as fornadas.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/192.png" },
};
export const viewport = { themeColor: "#fbf7ef" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
