import './global.css';
import { AuthInitializer } from '../components/AuthInitializer';
import { ThemeProvider } from '../components/ThemeProvider';
import AuthModal from '../components/AuthModal';
import QueryProvider from '../components/providers/QueryProvider';
import { Inter, Oswald } from 'next/font/google';
import { cn } from "@/lib/utils";

const oswald = Oswald({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const inter = Inter({ subsets: ['latin'], variable: '--font-article', display: 'swap' });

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
    <html lang="id" suppressHydrationWarning className={cn('font-sans', oswald.variable, inter.variable)}>
      <body className="bg-background text-foreground antialiased transition-colors">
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
