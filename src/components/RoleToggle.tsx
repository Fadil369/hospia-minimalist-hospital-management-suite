import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { UserCog, Shield } from 'lucide-react';
import { useLocalStorage } from 'react-use';
export type Role = 'Clinician' | 'Admin';
export const useRole = () => {
  const [role, setRole] = useLocalStorage<Role>('hospia-role', 'Clinician');
  const queryClient = useQueryClient();
  const handleSetRole = (newRole: Role) => {
    setRole(newRole);
    // Invalidate queries that might depend on role
    queryClient.invalidateQueries();
  };
  return { role, setRole: handleSetRole };
};
export function RoleToggle() {
  const { role, setRole } = useRole();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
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