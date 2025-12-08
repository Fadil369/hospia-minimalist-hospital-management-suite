import React from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { UserCog, Shield } from 'lucide-react';
import { useRole } from '@/hooks/useRole';
export function RoleToggle() {
  const { role, setRole } = useRole();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Switch user role">
          {role === 'Admin' ? <Shield className="w-4 h-4 mr-2" /> : <UserCog className="w-4 h-4 mr-2" />}
          {role}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setRole('Clinician')}>
          <UserCog className="w-4 h-4 mr-2" />
          Clinician
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setRole('Admin')}>
          <Shield className="w-4 h-4 mr-2" />
          Admin
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}