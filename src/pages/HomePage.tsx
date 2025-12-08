import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import { BedDouble, CalendarDays, Users, PackageCheck, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Appointment, Patient, Staff } from '@shared/types';
import { format, isToday, subDays } from 'date-fns';
import { useRole } from '@/hooks/useRole';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AnimatePresence, motion } from 'framer-motion';
import { useState, useEffect, useMemo } from 'react';
const kpiData = [
  { name: 'Patients', icon: Users, queryKey: 'stats', dataKey: 'totalPatients', color: 'text-sky-500' },
  { name: "Today's Appts", icon: CalendarDays, queryKey: 'stats', dataKey: 'todaysAppointments', color: 'text-amber-500' },
  { name: 'Open Beds', icon: BedDouble, queryKey: 'stats', dataKey: 'openBeds', color: 'text-teal-500' },
  { name: 'Low Stock', icon: PackageCheck, queryKey: 'stats', dataKey: 'lowStockItems', color: 'text-rose-500' },
];
const departmentData = [
  { name: 'Cardiology', value: 12 }, { name: 'Neurology', value: 8 },
  { name: 'General', value: 18 }, { name: 'Orthopedics', value: 4 },
];
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];
const appointmentTrendData = Array.from({ length: 7 }).map((_, i) => ({
  name: format(subDays(new Date(), 6 - i), 'EEE'),
  value: 15 + Math.floor(Math.random() * 10),
}));
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};
const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 },
};
function KpiCard({ name, icon: Icon, queryKey, dataKey, color }: typeof kpiData[0]) {
  const { data, isLoading } = useQuery<{ [key: string]: number }>({
    queryKey: [queryKey],
    queryFn: () => api(`/api/${queryKey}`),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  return (
    <motion.div variants={itemVariants}>
      <Card className="shadow-soft transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:scale-105">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{name}</CardTitle>
          <Icon className={`h-5 w-5 ${color}`} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <div className="text-3xl font-bold">{data?.[dataKey] ?? 0}</div>
          )}
          <p className="text-xs text-muted-foreground mt-1">+2.1% from last month</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
function UpcomingAppointments() {
  const [searchTerm, setSearchTerm] = useState('');
  const { data: appointments, isLoading: isLoadingAppointments } = useQuery<{ items: Appointment[] }>({
    queryKey: ['appointments'],
    queryFn: () => api('/api/appointments'),
  });
  const { data: patients, isLoading: isLoadingPatients } = useQuery<{ items: Patient[] }>({
    queryKey: ['patients'],
    queryFn: () => api('/api/patients'),
  });
  const { data: staff, isLoading: isLoadingStaff } = useQuery<{ items: Staff[] }>({
    queryKey: ['staff'],
    queryFn: () => api('/api/staff'),
  });
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange(); // Initial load
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  const patientsMap = useMemo(() => new Map(patients?.items.map(p => [p.id, p.name])), [patients]);
  const staffMap = useMemo(() => new Map(staff?.items.map(s => [s.id, s.name])), [staff]);
  const upcoming = useMemo(() => {
    const baseList = appointments?.items
      .filter(a => a.ts > Date.now() && a.status === 'Scheduled')
      .sort((a, b) => a.ts - b.ts) ?? [];
    if (!searchTerm) return baseList.slice(0, 5);
    return baseList.filter(appt => {
      const patientName = patientsMap.get(appt.patientId) || '';
      const staffName = staffMap.get(appt.staffId) || '';
      return patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
             staffName.toLowerCase().includes(searchTerm.toLowerCase());
    }).slice(0, 5);
  }, [appointments, searchTerm, patientsMap, staffMap]);
  const isLoading = isLoadingAppointments || isLoadingPatients || isLoadingStaff;
  return (
    <Card className="md:col-span-2 shadow-soft">
      <CardHeader>
        <CardTitle>Upcoming Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        <motion.div className="space-y-4" variants={containerVariants} initial="hidden" animate="show">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
          ) : upcoming.length > 0 ? (
            upcoming.map(appt => (
              <motion.div key={appt.id} variants={itemVariants} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
                <div>
                  <p className="font-semibold">{patientsMap.get(appt.patientId) || 'Unknown Patient'}</p>
                  <p className="text-sm text-muted-foreground">with {staffMap.get(appt.staffId) || 'Unknown Staff'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{format(new Date(appt.ts), 'p')}</p>
                  <p className="text-xs text-muted-foreground">{isToday(new Date(appt.ts)) ? 'Today' : format(new Date(appt.ts), 'MMM d')}</p>
                </div>
              </motion.div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No upcoming appointments found.</p>
          )}
        </motion.div>
      </CardContent>
    </Card>
  );
}
export function HomePage() {
  const { role } = useRole();
  return (
    <div className="relative">
      <div className="absolute top-0 left-0 -z-10 h-[40rem] w-full bg-gradient-mesh opacity-20 dark:opacity-30" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 md:py-10 lg:py-12">
          <div className="space-y-8">
            <header>
              <h1 className="text-4xl md:text-5xl font-display font-bold">Welcome back, Dr. Reed</h1>
              <p className="text-lg text-muted-foreground mt-2">Here's a snapshot of your hospital's activity today.</p>
            </header>
            {role === 'Clinician' && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Admin View Hidden</AlertTitle>
                <AlertDescription>
                  You are in Clinician mode. Switch to Admin role to see all management panels.
                </AlertDescription>
              </Alert>
            )}
            <motion.div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" variants={containerVariants} initial="hidden" animate="show">
              {kpiData.map(kpi => <KpiCard key={kpi.name} {...kpi} />)}
            </motion.div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <UpcomingAppointments />
              <Card className="shadow-soft">
                <CardHeader><CardTitle>Appointment Trends (7d)</CardTitle></CardHeader>
                <CardContent>
                  <AnimatePresence>
                    <motion.div
                      className="h-[200px]"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      aria-label="Appointment trends chart for the last 7 days"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={appointmentTrendData} margin={{ top: 5, right: 10, left: -30, bottom: 0 }}>
                          <defs><linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/><stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/></linearGradient></defs>
                          <Tooltip contentStyle={{ background: "hsl(var(--background))", borderColor: "hsl(var(--border))", borderRadius: "var(--radius)" }} />
                          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                          <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorUv)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </motion.div>
                  </AnimatePresence>
                </CardContent>
              </Card>
            </div>
             <div className="grid gap-4 md:grid-cols-1">
              <Card className="shadow-soft">
                <CardHeader><CardTitle>Department Occupancy</CardTitle></CardHeader>
                <CardContent>
                  <AnimatePresence>
                    <motion.div
                      className="h-[250px] w-full"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      aria-label="Department occupancy pie chart"
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={departmentData} cx="50%" cy="50%" labelLine={false} outerRadius={80} fill="#8884d8" dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {departmentData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                          </Pie>
                          <Tooltip contentStyle={{ background: "hsl(var(--background))", borderColor: "hsl(var(--border))", borderRadius: "var(--radius)" }} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </motion.div>
                  </AnimatePresence>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}