import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Appointment, Patient, Staff } from '@shared/types';
import { AppointmentCard } from '@/components/AppointmentCard';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { format, startOfToday, parseISO } from 'date-fns';
function AddAppointmentSheet() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: patientsData } = useQuery<{ items: Patient[] }>({ queryKey: ['patients'], queryFn: () => api('/api/patients') });
  const { data: staffData } = useQuery<{ items: Staff[] }>({ queryKey: ['staff'], queryFn: () => api('/api/staff') });
  const mutation = useMutation({
    mutationFn: (newAppointment: Omit<Appointment, 'id' | 'createdAt' | 'status'>) => api('/api/appointments', { method: 'POST', body: JSON.stringify(newAppointment) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Appointment scheduled successfully!');
      setIsOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to schedule: ${error.message}`);
    },
  });
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    const dateTimeLocal = data.datetime as string;
    if (!dateTimeLocal) {
      toast.error("Please select a date and time.");
      return;
    }
    const ts = parseISO(dateTimeLocal).getTime();
    const newAppointment = {
      patientId: data.patientId as string,
      staffId: data.staffId as string,
      ts,
      duration: parseInt(data.duration as string, 10),
      notes: data.notes as string,
      status: 'Scheduled' as const,
    };
    if (!newAppointment.patientId || !newAppointment.staffId) {
      toast.error("Please select a patient and a staff member.");
      return;
    }
    mutation.mutate(newAppointment);
  };
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button className="fixed bottom-8 right-8 rounded-full w-16 h-16 shadow-lg">
          <Plus className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Schedule New Appointment</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="space-y-1">
            <Label htmlFor="patientId">Patient</Label>
            <Select name="patientId" required>
              <SelectTrigger><SelectValue placeholder="Select a patient" /></SelectTrigger>
              <SelectContent>{patientsData?.items.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="staffId">Staff</Label>
            <Select name="staffId" required>
              <SelectTrigger><SelectValue placeholder="Select a staff member" /></SelectTrigger>
              <SelectContent>{staffData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.role})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="datetime">Date & Time</Label>
            <Input id="datetime" name="datetime" type="datetime-local" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input id="duration" name="duration" type="number" defaultValue="30" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" placeholder="Optional notes..." />
          </div>
          <SheetFooter className="mt-4">
            <SheetClose asChild><Button type="button" variant="outline">Cancel</Button></SheetClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Scheduling...' : 'Schedule Appointment'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function AppointmentsPage() {
  const { data, isLoading } = useQuery<{ items: Appointment[] }>({
    queryKey: ['appointments'],
    queryFn: () => api('/api/appointments'),
  });
  const groupedAppointments = useMemo(() => {
    if (!data) return {};
    return data.items
      .sort((a, b) => a.ts - b.ts)
      .reduce((acc, appt) => {
        const dateKey = format(new Date(appt.ts), 'yyyy-MM-dd');
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(appt);
        return acc;
      }, {} as Record<string, Appointment[]>);
  }, [data]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Appointments</h1>
            <p className="text-muted-foreground">View and manage all scheduled appointments.</p>
          </div>
        </div>
        <div className="space-y-8">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="space-y-2">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </div>
            ))
          ) : Object.keys(groupedAppointments).length > 0 ? (
            Object.entries(groupedAppointments).map(([date, appointments]) => (
              <div key={date}>
                <h2 className="text-xl font-semibold mb-4">
                  {format(parseISO(date), 'eeee, MMMM d')}
                  {format(parseISO(date), 'yyyy-MM-dd') === format(startOfToday(), 'yyyy-MM-dd') && (
                    <span className="text-sm font-normal text-primary ml-2">Today</span>
                  )}
                </h2>
                <div className="space-y-3">
                  {appointments.map(appt => <AppointmentCard key={appt.id} appointment={appt} />)}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No appointments scheduled.</p>
            </div>
          )}
        </div>
        <AddAppointmentSheet />
      </div>
    </div>
  );
}