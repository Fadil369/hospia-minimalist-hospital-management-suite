import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Search, User, Mail, Phone, MapPin, Calendar, VenetianMask, FileText, Save, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Patient, Appointment, Staff } from '@shared/types';
import { PatientCard } from '@/components/PatientCard';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
function PatientDetailPanel({ patientId }: { patientId: string | null }) {
  const queryClient = useQueryClient();
  const { data: patient, isLoading } = useQuery<Patient>({
    queryKey: ['patient', patientId],
    queryFn: () => api(`/api/patients/${patientId}`),
    enabled: !!patientId,
  });
  const { data: appointments } = useQuery<{ items: Appointment[] }>({
    queryKey: ['appointments'],
    queryFn: () => api('/api/appointments'),
  });
  const { data: staffData } = useQuery<{ items: Staff[] }>({
    queryKey: ['staff'],
    queryFn: () => api('/api/staff'),
  });
  const staffMap = useMemo(() => new Map(staffData?.items.map(s => [s.id, s.name])), [staffData]);
  const patientVisits = useMemo(() => {
    return appointments?.items.filter(a => a.patientId === patientId).sort((a, b) => b.ts - a.ts) ?? [];
  }, [appointments, patientId]);
  const [notes, setNotes] = useState(patient?.notes || '');
  const [originalNotes, setOriginalNotes] = useState(patient?.notes || '');
  useEffect(() => {
    setNotes(patient?.notes || '');
    setOriginalNotes(patient?.notes || '');
  }, [patient]);
  const notesMutation = useMutation({
    mutationFn: (updatedNotes: string) => api(`/api/patients/${patientId}`, { method: 'PATCH', body: JSON.stringify({ notes: updatedNotes }) }),
    onSuccess: (updatedPatient: Patient) => {
      queryClient.setQueryData(['patient', patientId], updatedPatient);
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setOriginalNotes(updatedPatient.notes || '');
      toast.success('Patient notes updated.');
    },
    onError: (error) => toast.error(`Failed to update notes: ${error.message}`),
  });
  const handleSaveNotes = () => {
    if (patientId && notes !== originalNotes) {
      notesMutation.mutate(notes);
    }
  };
  if (!patientId) {
    return (
      <div className="hidden lg:flex flex-col items-center justify-center h-full bg-muted/30 rounded-lg p-6">
        <User className="w-16 h-16 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground text-center">Select a patient to see details</p>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="p-6 space-y-4"><Skeleton className="h-12 w-3/4" /><Skeleton className="h-6 w-1/2" /><div className="space-y-2 pt-4"><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-2/3" /></div></div>
    );
  }
  if (!patient) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 bg-muted/30 rounded-lg h-full overflow-y-auto">
      <h2 className="text-2xl font-bold">{patient.name}</h2>
      <p className="text-sm text-muted-foreground">Patient since {format(new Date(patient.createdAt), 'MMMM yyyy')}</p>
      <div className="mt-6 space-y-4">
        <div className="flex items-center gap-3"><Mail className="w-4 h-4 text-muted-foreground" /> <span>{patient.contact.email}</span></div>
        <div className="flex items-center gap-3"><Phone className="w-4 h-4 text-muted-foreground" /> <span>{patient.contact.phone}</span></div>
        <div className="flex items-center gap-3"><MapPin className="w-4 h-4 text-muted-foreground" /> <span>{patient.address}</span></div>
        <div className="flex items-center gap-3"><Calendar className="w-4 h-4 text-muted-foreground" /> <span>Born on {format(new Date(patient.dob), 'MMMM d, yyyy')}</span></div>
        <div className="flex items-center gap-3"><VenetianMask className="w-4 h-4 text-muted-foreground" /> <span>{patient.gender}</span></div>
      </div>
      <Card className="mt-6"><CardHeader><CardTitle className="text-lg">Clinical Notes</CardTitle></CardHeader><CardContent><Textarea placeholder="No notes recorded." value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={handleSaveNotes} className="min-h-[100px]" /><Button size="sm" className="mt-2" onClick={handleSaveNotes} disabled={notesMutation.isPending || notes === originalNotes}><Save className="w-4 h-4 mr-2" />{notesMutation.isPending ? 'Saving...' : 'Save Notes'}</Button></CardContent></Card>
      <Card className="mt-6"><CardHeader><CardTitle className="text-lg">Visit History</CardTitle></CardHeader><CardContent className="space-y-4">
        {patientVisits.length > 0 ? patientVisits.map(visit => (
          <div key={visit.id} className="flex gap-4">
            <div className="flex flex-col items-center"><div className="w-3 h-3 rounded-full bg-primary mt-1" /><div className="flex-1 w-px bg-border" /></div>
            <div>
              <p className="font-semibold">{format(new Date(visit.ts), 'MMMM d, yyyy')}</p>
              <p className="text-sm text-muted-foreground">with {staffMap.get(visit.staffId) || 'Unknown Staff'}</p>
              <Badge variant={visit.status === 'Completed' ? 'default' : 'secondary'} className="mt-1">{visit.status}</Badge>
            </div>
          </div>
        )) : <p className="text-sm text-muted-foreground text-center py-4">No visit history found.</p>}
      </CardContent></Card>
    </motion.div>
  );
}
function AddPatientSheet() {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other' | undefined>();
  const mutation = useMutation({
    mutationFn: (newPatient: Omit<Patient, 'id' | 'createdAt'>) => api('/api/patients', { method: 'POST', body: JSON.stringify(newPatient) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast.success('Patient added successfully!');
      setIsOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to add patient: ${error.message}`);
    },
  });
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    if (!gender) {
      toast.error("Please select a gender.");
      return;
    }
    const newPatient = {
      name: data.name as string, dob: data.dob as string, gender: gender,
      contact: { email: data.email as string, phone: data.phone as string },
      address: data.address as string,
    };
    mutation.mutate(newPatient);
  };
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Add Patient</Button></SheetTrigger>
      <SheetContent>
        <SheetHeader><SheetTitle>Add New Patient</SheetTitle></SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="name" className="text-right">Name</Label><Input id="name" name="name" className="col-span-3" required /></div>
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="dob" className="text-right">Birth Date</Label><Input id="dob" name="dob" type="date" className="col-span-3" required /></div>
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="gender" className="text-right">Gender</Label><Select onValueChange={(value) => setGender(value as any)} required><SelectTrigger className="col-span-3"><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="email" className="text-right">Email</Label><Input id="email" name="email" type="email" className="col-span-3" required /></div>
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="phone" className="text-right">Phone</Label><Input id="phone" name="phone" className="col-span-3" required /></div>
          <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="address" className="text-right">Address</Label><Input id="address" name="address" className="col-span-3" required /></div>
          <SheetFooter><SheetClose asChild><Button type="button" variant="outline">Cancel</Button></SheetClose><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : 'Save Patient'}</Button></SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function PatientsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const { data, isLoading } = useQuery<{ items: Patient[] }>({ queryKey: ['patients'], queryFn: () => api('/api/patients') });
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  const filteredPatients = useMemo(() => {
    return data?.items.filter(p =>
      (p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.contact.email.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (genderFilter === 'all' || p.gender === genderFilter)
    ) ?? [];
  }, [data, searchTerm, genderFilter]);
  const exportToCsv = () => {
    const headers = "ID,Name,Date of Birth,Gender,Email,Phone,Address,Notes,Created At\n";
    const csvContent = filteredPatients.map(p =>
      `"${p.id}","${p.name}","${p.dob}","${p.gender}","${p.contact.email}","${p.contact.phone}","${p.address.replace(/"/g, '""')}","${(p.notes || '').replace(/"/g, '""')}","${new Date(p.createdAt).toISOString()}"`
    ).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `patients_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Patient data exported successfully.");
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <div className="flex justify-between items-center mb-8">
          <div><h1 className="text-3xl font-bold">Patient Registry</h1><p className="text-muted-foreground">Manage all patient records in one place.</p></div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportToCsv} disabled={filteredPatients.length === 0}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
            <AddPatientSheet />
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input type="search" placeholder="Search by name or email..." className="pl-8 w-full" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <Select value={genderFilter} onValueChange={setGenderFilter}>
            <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Filter by gender" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Genders</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <motion.div className="grid grid-cols-1 md:grid-cols-2 gap-4" variants={containerVariants} initial="hidden" animate="show">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map(patient => (
                  <motion.div key={patient.id} variants={itemVariants}>
                    <PatientCard patient={patient} isSelected={selectedPatientId === patient.id} onClick={() => setSelectedPatientId(patient.id)} />
                  </motion.div>
                ))
              ) : (
                <div className="md:col-span-2 text-center py-12"><FileText className="mx-auto h-12 w-12 text-muted-foreground" /><h3 className="mt-2 text-sm font-medium">No patients found</h3><p className="mt-1 text-sm text-muted-foreground">Adjust your search or filters.</p></div>
              )}
            </motion.div>
          </div>
          <div className="lg:col-span-1"><PatientDetailPanel patientId={selectedPatientId} /></div>
        </div>
      </div>
    </div>
  );
}