import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, CheckCircle, XCircle, Bell, Download } from 'lucide-react';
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
import { format, startOfToday, parseISO, startOfDay, endOfDay } from 'date-fns';
import { useDebounce } from 'react-use';
import { motion, AnimatePresence } from 'framer-motion';
function AddAppointmentSheet() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [selectedDateTime, setSelectedDateTime] = useState<string>('');
  const [availability, setAvailability] = useState<{ available: boolean } | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const { data: patientsData } = useQuery<{ items: Patient[] }>({ queryKey: ['patients'], queryFn: () => api('/api/patients') });
  const { data: staffData } = useQuery<{ items: Staff[] }>({ queryKey: ['staff'], queryFn: () => api('/api/staff') });
  const checkAvailability = async () => {
    if (!selectedStaffId || !selectedDateTime) {
      setAvailability(null);
      return;
    }
    setIsChecking(true);
    try {
      const date = parseISO(selectedDateTime);
      const start = startOfDay(date).getTime();
      const end = endOfDay(date).getTime();
      const res = await api<{ available: boolean, slots: number[] }>('/api/appointments/availability', {
        method: 'POST',
        body: JSON.stringify({ staffId: selectedStaffId, start, end }),
      });
      const isSlotAvailable = res.slots.includes(date.getTime());
      setAvailability({ available: isSlotAvailable });
    } catch (error) {
      console.error(error);
      setAvailability(null);
    } finally {
      setIsChecking(false);
    }
  };
  useDebounce(checkAvailability, 300, [selectedStaffId, selectedDateTime]);
  const mutation = useMutation({
    mutationFn: (newAppointment: Omit<Appointment, 'id' | 'createdAt' | 'status'>) => api('/api/appointments', { method: 'POST', body: JSON.stringify(newAppointment) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Appointment scheduled successfully!');
      setIsOpen(false);
      setSelectedStaffId(null);
      setSelectedDateTime('');
      setAvailability(null);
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
        <Button className="fixed bottom-8 right-8 rounded-full w-16 h-16 shadow-lg z-40">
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
            <Select name="patientId" required><SelectTrigger><SelectValue placeholder="Select a patient" /></SelectTrigger><SelectContent>{patientsData?.items.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="staffId">Staff</Label>
            <Select name="staffId" onValueChange={setSelectedStaffId} required><SelectTrigger><SelectValue placeholder="Select a staff member" /></SelectTrigger><SelectContent>{staffData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.role})</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="datetime">Date & Time</Label>
            <div className="flex items-center gap-2">
              <Input id="datetime" name="datetime" type="datetime-local" onChange={e => setSelectedDateTime(e.target.value)} required />
              {isChecking && <Skeleton className="w-5 h-5 rounded-full" />}
              {!isChecking && availability?.available && <CheckCircle className="w-5 h-5 text-green-500" />}
              {!isChecking && availability && !availability.available && <XCircle className="w-5 h-5 text-red-500" />}
            </div>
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
            <Button type="submit" disabled={mutation.isPending || (availability !== null && !availability.available)}>
              {mutation.isPending ? 'Scheduling...' : 'Schedule Appointment'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function AppointmentsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const { data, isLoading } = useQuery<{ items: Appointment[] }>({ queryKey: ['appointments'], queryFn: () => api('/api/appointments') });
  const { data: patientsData } = useQuery<{ items: Patient[] }>({ queryKey: ['patients'], queryFn: () => api('/api/patients') });
  const { data: staffData } = useQuery<{ items: Staff[] }>({ queryKey: ['staff'], queryFn: () => api('/api/staff') });
  const patientsMap = useMemo(() => new Map(patientsData?.items.map(p => [p.id, p.name])), [patientsData]);
  const staffMap = useMemo(() => new Map(staffData?.items.map(s => [s.id, s.name])), [staffData]);
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  useEffect(() => {
    const sentReminders = new Set(JSON.parse(sessionStorage.getItem('sentReminders') || '[]'));
    api<Appointment[]>('/api/appointments/reminders').then(reminders => {
      reminders.forEach(appt => {
        if (!sentReminders.has(appt.id)) {
          toast.info(`Reminder: Appointment Today`, {
            description: `${patientsMap.get(appt.patientId)} at ${format(new Date(appt.ts), 'p')}`,
            icon: <Bell className="w-4 h-4" />,
            action: { label: "Dismiss", onClick: () => console.log('Dismissed') }
          });
          sentReminders.add(appt.id);
        }
      });
      sessionStorage.setItem('sentReminders', JSON.stringify(Array.from(sentReminders)));
    });
  }, [patientsMap]);
  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    return data.items.filter(appt => {
      const patientName = patientsMap.get(appt.patientId) || '';
      const staffName = staffMap.get(appt.staffId) || '';
      return patientName.toLowerCase().includes(searchTerm.toLowerCase()) || staffName.toLowerCase().includes(searchTerm.toLowerCase()) || appt.notes.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [data, searchTerm, patientsMap, staffMap]);
  const groupedAppointments = useMemo(() => {
    return filteredAppointments
      .sort((a, b) => a.ts - b.ts)
      .reduce((acc, appt) => {
        const dateKey = format(new Date(appt.ts), 'yyyy-MM-dd');
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(appt);
        return acc;
      }, {} as Record<string, Appointment[]>);
  }, [filteredAppointments]);
  const exportToCsv = () => {
    const headers = "ID,Patient,Staff,Date,Time,Duration (min),Status,Notes\n";
    const csvContent = filteredAppointments.map(a => {
      const patientName = patientsMap.get(a.patientId) || 'N/A';
      const staffName = staffMap.get(a.staffId) || 'N/A';
      const date = format(new Date(a.ts), 'yyyy-MM-dd');
      const time = format(new Date(a.ts), 'HH:mm');
      return `"${a.id}","${patientName}","${staffName}","${date}","${time}","${a.duration}","${a.status}","${a.notes.replace(/"/g, '""')}"`;
    }).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `appointments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Appointments data exported successfully.");
  };
  const containerVariants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, show: { y: 0, opacity: 1 } };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Appointments</h1>
            <p className="text-muted-foreground">View and manage all scheduled appointments.</p>
          </div>
          <Button variant="outline" onClick={exportToCsv} disabled={filteredAppointments.length === 0}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
        </header>
        <div className="relative mb-6">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input type="search" placeholder="Search by patient, staff, or notes..." className="pl-8 w-full" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className="space-y-8">
          <AnimatePresence>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-4"><Skeleton className="h-8 w-48" /><div className="space-y-2"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div></div>
              ))
            ) : Object.keys(groupedAppointments).length > 0 ? (
              Object.entries(groupedAppointments).map(([date, appointments]) => (
                <motion.div key={date} variants={containerVariants} initial="hidden" animate="show" exit="hidden">
                  <h2 className="text-xl font-semibold mb-4">
                    {format(parseISO(date), 'eeee, MMMM d')}
                    {format(parseISO(date), 'yyyy-MM-dd') === format(startOfToday(), 'yyyy-MM-dd') && (<span className="text-sm font-normal text-primary ml-2">Today</span>)}
                  </h2>
                  <motion.div className="space-y-3" variants={containerVariants}>
                    {appointments.map(appt => <motion.div key={appt.id} variants={itemVariants}><AppointmentCard appointment={appt} /></motion.div>)}
                  </motion.div>
                </motion.div>
              ))
            ) : (
              <div className="text-center py-12"><p className="text-muted-foreground">No appointments found.</p></div>
            )}
          </AnimatePresence>
        </div>
        <AddAppointmentSheet />
      </div>
    </div>
  );
}