import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Appointment, Patient, Staff } from '@shared/types';
import { api } from '@/lib/api-client';
import { format } from 'date-fns';
interface AppointmentCardProps {
  appointment: Appointment;
}
export function AppointmentCard({ appointment }: AppointmentCardProps) {
  const { data: patient, isLoading: isLoadingPatient } = useQuery<Patient>({
    queryKey: ['patient', appointment.patientId],
    queryFn: () => api(`/api/patients/${appointment.patientId}`),
  });
  const { data: staff, isLoading: isLoadingStaff } = useQuery<Staff>({
    queryKey: ['staff', appointment.staffId],
    queryFn: () => api(`/api/staff`), // This is inefficient, but staff list is small for now
    select: (data: any) => data.items.find((s: Staff) => s.id === appointment.staffId),
  });
  const isLoading = isLoadingPatient || isLoadingStaff;
  const getStatusColor = (status: Appointment['status']) => {
    switch (status) {
      case 'Scheduled': return 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200';
      case 'Completed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'Cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-muted text-muted-foreground';
    }
  };
  if (isLoading) {
    return <Skeleton className="h-20 w-full" />;
  }
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Avatar>
            <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${patient?.name ?? 'P'}`} />
            <AvatarFallback>{patient?.name.charAt(0) ?? 'P'}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{patient?.name ?? 'Loading...'}</p>
            <p className="text-sm text-muted-foreground">with {staff?.name ?? 'Loading...'}</p>
          </div>
        </div>
        <div className="text-right flex flex-col items-end gap-1">
          <p className="font-medium">{format(new Date(appointment.ts), 'p')}</p>
          <Badge variant="outline" className={cn("border", getStatusColor(appointment.status))}>
            {appointment.status}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}