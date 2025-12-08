import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Mail, Phone, Briefcase, UserCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Staff } from '@shared/types';
import { toast } from 'sonner';
const StaffCard = ({ staff }: { staff: Staff }) => {
  const initials = staff.name.split(' ').map(n => n[0]).join('');
  return (
    <Card className="shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
      <CardContent className="p-6 flex flex-col items-center text-center">
        <Avatar className="w-20 h-20 mb-4">
          <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${staff.name}`} />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <p className="font-bold text-lg">{staff.name}</p>
        <p className="text-sm text-muted-foreground">{staff.role}</p>
        <Badge variant={staff.onDuty ? 'default' : 'outline'} className={`mt-2 ${staff.onDuty ? 'bg-green-500 text-white' : ''}`}>
          {staff.onDuty ? 'On Duty' : 'Off Duty'}
        </Badge>
        <div className="mt-4 w-full text-left text-sm space-y-2">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-muted-foreground" />
            <span>{staff.department}</span>
          </div>
        </div>
        <div className="mt-4 flex gap-2 w-full">
          <Button variant="outline" size="sm" className="flex-1" onClick={() => toast.info(`Viewing schedule for ${staff.name}`)}>Schedule</Button>
          <Button size="sm" className="flex-1" onClick={() => toast.info(`Messaging ${staff.name}`)}>Message</Button>
        </div>
      </CardContent>
    </Card>
  );
};
export function StaffPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const { data, isLoading } = useQuery<{ items: Staff[] }>({
    queryKey: ['staff'],
    queryFn: () => api('/api/staff'),
  });
  const { roles, departments } = useMemo(() => {
    const staffList = data?.items ?? [];
    const roles = ['all', ...Array.from(new Set(staffList.map(s => s.role)))];
    const departments = ['all', ...Array.from(new Set(staffList.map(s => s.department)))];
    return { roles, departments };
  }, [data]);
  const filteredStaff = useMemo(() => {
    return data?.items.filter(staff =>
      staff.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (roleFilter === 'all' || staff.role === roleFilter) &&
      (departmentFilter === 'all' || staff.department === departmentFilter)
    ) ?? [];
  }, [data, searchTerm, roleFilter, departmentFilter]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">Staff Directory</h1>
          <p className="text-muted-foreground">Find and manage hospital staff.</p>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="relative md:col-span-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name..."
              className="pl-8 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger><SelectValue placeholder="Filter by role" /></SelectTrigger>
            <SelectContent>
              {roles.map(role => <SelectItem key={role} value={role}>{role === 'all' ? 'All Roles' : role}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger><SelectValue placeholder="Filter by department" /></SelectTrigger>
            <SelectContent>
              {departments.map(dept => <SelectItem key={dept} value={dept}>{dept === 'all' ? 'All Departments' : dept}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-80 w-full" />)
          ) : filteredStaff.length > 0 ? (
            filteredStaff.map(staff => <StaffCard key={staff.id} staff={staff} />)
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
              <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No staff found</h3>
              <p className="mt-1 text-sm text-muted-foreground">Adjust your filters or search term.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}