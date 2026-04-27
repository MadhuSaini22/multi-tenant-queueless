import "./globals.css";
import { GlobalLoaderProvider } from "@/components/GlobalLoaderProvider";

export const metadata = {
  title: "QueueLess",
  description: "Multi-tenant queue and order management for local vendors.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <GlobalLoaderProvider>{children}</GlobalLoaderProvider>
      </body>
    </html>
  );
}
