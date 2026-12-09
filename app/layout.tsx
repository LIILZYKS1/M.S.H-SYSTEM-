import './globals.css';
import { SidebarShell } from '@/components/SidebarShell';

export const metadata = {
  title: 'Mwingi Specialist Hospital | HMIS',
  description: 'Quality Care . Close To Home',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <SidebarShell>{children}</SidebarShell>
      </body>
    </html>
  );
}
