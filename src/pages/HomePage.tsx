import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts';
import { BedDouble, CalendarDays, Users, PackageWarning, ArrowUpRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Appointment, Patient, Staff } from '@shared/types';
import { format, isToday } from 'date-fns';
const kpiData = [
  { name: 'Patients', icon: Users, queryKey: 'stats', dataKey: 'totalPatients', color: 'text-sky-500' },
  { name: "Today's Appts", icon: CalendarDays, queryKey: 'stats', dataKey: 'todaysAppointments', color: 'text-amber-500' },
  { name: 'Open Beds', icon: BedDouble, queryKey: 'stats', dataKey: 'openBeds', color: 'text-teal-500' },
  { name: 'Low Stock', icon: PackageWarning, queryKey: 'stats', dataKey: 'lowStockItems', color: 'text-rose-500' },
];
const occupancyData = [
  { name: 'Mon', value: 32 }, { name: 'Tue', value: 35 }, { name: 'Wed', value: 38 },
  { name: 'Thu', value: 36 }, { name: 'Fri', value: 41 }, { name: 'Sat', value: 45 },
  { name: 'Sun', value: 42 },
];
function KpiCard({ name, icon: Icon, queryKey, dataKey, color }: typeof kpiData[0]) {
  const { data, isLoading } = useQuery<{ [key: string]: number }>({
    queryKey: [queryKey],
    queryFn: () => api(`/api/${queryKey}`),
  });
  return (
    <Card className="shadow-soft transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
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
  );
}
function UpcomingAppointments() {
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
  const upcoming = appointments?.items
    .filter(a => a.ts > Date.now() && a.status === 'Scheduled')
    .sort((a, b) => a.ts - b.ts)
    .slice(0, 5) ?? [];
  const patientsMap = new Map(patients?.items.map(p => [p.id, p.name]));
  const staffMap = new Map(staff?.items.map(s => [s.id, s.name]));
  const isLoading = isLoadingAppointments || isLoadingPatients || isLoadingStaff;
  return (
    <Card className="md:col-span-2 lg:col-span-3 shadow-soft">
      <CardHeader>
        <CardTitle>Upcoming Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
          ) : upcoming.length > 0 ? (
            upcoming.map(appt => (
              <div key={appt.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
                <div>
                  <p className="font-semibold">{patientsMap.get(appt.patientId) || 'Unknown Patient'}</p>
                  <p className="text-sm text-muted-foreground">with {staffMap.get(appt.staffId) || 'Unknown Staff'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{format(new Date(appt.ts), 'p')}</p>
                  <p className="text-xs text-muted-foreground">{isToday(new Date(appt.ts)) ? 'Today' : format(new Date(appt.ts), 'MMM d')}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No upcoming appointments.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
export function HomePage() {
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
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {kpiData.map(kpi => <KpiCard key={kpi.name} {...kpi} />)}
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <UpcomingAppointments />
              <Card className="shadow-soft">
                <CardHeader>
                  <CardTitle>Bed Occupancy</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[160px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={occupancyData} margin={{ top: 5, right: 10, left: -30, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <Tooltip
                          contentStyle={{
                            background: "hsl(var(--background))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "var(--radius)",
                          }}
                        />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                        <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorUv)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}