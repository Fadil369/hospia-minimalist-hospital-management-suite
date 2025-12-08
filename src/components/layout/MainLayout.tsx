import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Stethoscope, Search, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { RoleToggle, useRole } from '@/components/RoleToggle';
const allNavLinks = [
  { name: 'Dashboard', path: '/', roles: ['Clinician', 'Admin'] },
  { name: 'Patients', path: '/patients', roles: ['Clinician', 'Admin'] },
  { name: 'Appointments', path: '/appointments', roles: ['Clinician', 'Admin'] },
  { name: 'Staff', path: '/staff', roles: ['Admin'] },
  { name: 'Inventory', path: '/inventory', roles: ['Admin'] },
  { name: 'Billing', path: '/billing', roles: ['Admin'] },
];
const NavItem = ({ to, children }: { to: string; children: React.ReactNode }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <NavLink
      to={to}
      className={cn(
        "transition-colors hover:text-foreground/80 text-foreground/60",
        isActive && "text-foreground"
      )}
    >
      {children}
    </NavLink>
  );
};
export function MainLayout({ children }: { children: React.ReactNode }) {
  const { isDark, toggleTheme } = useTheme();
  const { role } = useRole();
  const navLinks = allNavLinks.filter(link => link.roles.includes(role || 'Clinician'));
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <NavLink to="/" className="flex items-center gap-2">
                <Stethoscope className="h-7 w-7 text-teal-600" />
                <span className="font-bold text-xl font-display">Hospia</span>
              </NavLink>
              <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                {navLinks.map(link => <NavItem key={link.path} to={link.path}>{link.name}</NavItem>)}
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input type="search" placeholder="Search..." className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]" />
              </div>
              <RoleToggle />
              <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
                <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              </Button>
              <div className="md:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon">
                      <Menu className="h-5 w-5" />
                      <span className="sr-only">Toggle Menu</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left">
                    <nav className="grid gap-6 text-lg font-medium mt-8">
                      {navLinks.map(link => (
                        <NavLink
                          key={link.path}
                          to={link.path}
                          className={({ isActive }) =>
                            cn("hover:text-foreground/80", isActive ? "text-foreground" : "text-muted-foreground")
                          }
                        >
                          {link.name}
                        </NavLink>
                      ))}
                    </nav>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}