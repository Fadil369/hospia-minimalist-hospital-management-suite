import { useQueryClient } from '@tanstack/react-query';
import { useLocalStorage } from 'react-use';
export type Role = 'Clinician' | 'Admin';
export const useRole = () => {
  const [role, setRole] = useLocalStorage<Role>('hospia-role', 'Clinician');
  const queryClient = useQueryClient();
  const handleSetRole = (newRole: Role) => {
    if (role !== newRole) {
      setRole(newRole);
      // Invalidate all queries to refetch data that might be role-dependent
      queryClient.invalidateQueries();
    }
  };
  return { role: role || 'Clinician', setRole: handleSetRole };
};