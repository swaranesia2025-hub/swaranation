import './global.css';
import { AuthInitializer } from '../components/AuthInitializer';
import { ThemeProvider } from '../components/ThemeProvider';
import AuthModal from '../components/AuthModal';
import QueryProvider from '../components/providers/QueryProvider';
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata = {
  title: 'urgenZ Blog App',
  description: 'Blog app urgenZ dengan artikel, insight, dan diskusi pembaca.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning className={cn("font-sans", geist.variable)}>
      <body className="bg-slate-50 text-slate-900 antialiased">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <QueryProvider>
            <AuthInitializer>
              {children}
              <AuthModal />
            </AuthInitializer>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
