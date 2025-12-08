import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Briefcase, UserCheck, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Staff } from '@shared/types';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};
const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 },
};
const StaffCard = ({ staff }: { staff: Staff }) => {
  const initials = staff.name.split(' ').map(n => n[0]).join('');
  const [isScheduling, setIsScheduling] = useState(false);
  const [isMessaging, setIsMessaging] = useState(false);
  const handleSchedule = () => {
    setIsScheduling(true);
    setTimeout(() => {
      toast.info(`Viewing schedule for ${staff.name}`);
      setIsScheduling(false);
    }, 1000);
  };
  const handleMessage = () => {
    setIsMessaging(true);
    setTimeout(() => {
      toast.info(`Messaging ${staff.name}`);
      setIsMessaging(false);
    }, 1000);
  };
  return (
    <motion.div variants={itemVariants} whileHover={{ scale: 1.05, y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
      <Card className="shadow-sm h-full flex flex-col">
        <CardContent className="p-6 flex flex-col items-center text-center flex-1">
          <Avatar className="w-20 h-20 mb-4">
            <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${staff.name}`} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <p className="font-bold text-lg">{staff.name}</p>
          <Badge variant="secondary" className="mt-1" role="status">{staff.role}</Badge>
          <Badge variant={staff.onDuty ? 'default' : 'outline'} className={`mt-2 ${staff.onDuty ? 'bg-green-500 text-white' : ''}`}>
            {staff.onDuty ? 'On Duty' : 'Off Duty'}
          </Badge>
          <div className="mt-4 w-full text-left text-sm space-y-2">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-muted-foreground" />
              <span>{staff.department}</span>
            </div>
          </div>
          <div className="mt-auto pt-4 flex gap-2 w-full">
            <Button variant="outline" size="sm" className="flex-1" onClick={handleSchedule} disabled={isScheduling}>
              {isScheduling ? 'Loading...' : 'Schedule'}
            </Button>
            <Button size="sm" className="flex-1" onClick={handleMessage} disabled={isMessaging}>
              {isMessaging ? 'Sending...' : 'Message'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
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
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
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
  const exportToCsv = () => {
    const headers = "ID,Name,Role,Department,On Duty\n";
    const csvContent = filteredStaff.map(s =>
      `"${s.id}","${s.name}","${s.role}","${s.department}","${s.onDuty}"`
    ).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `staff_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Staff data exported successfully.");
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Staff Directory</h1>
            <p className="text-muted-foreground">Find and manage hospital staff.</p>
          </div>
          <Button variant="outline" onClick={exportToCsv} disabled={filteredStaff.length === 0}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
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
        <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" variants={containerVariants} initial="hidden" animate="show">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-80 w-full" />)
          ) : filteredStaff.length > 0 ? (
            filteredStaff.map(staff => <StaffCard key={staff.id} staff={staff} />)
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
              <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium">No staff found</h3>
              <p className="mt-1 text-sm text-muted-foreground">Adjust your filters or search term.</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}