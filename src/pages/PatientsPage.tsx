import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Search, User, Mail, Phone, MapPin, Calendar, VenetianMask } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Patient } from '@shared/types';
import { PatientCard } from '@/components/PatientCard';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
function PatientDetailPanel({ patientId }: { patientId: string | null }) {
  const { data: patient, isLoading } = useQuery<Patient>({
    queryKey: ['patient', patientId],
    queryFn: () => api(`/api/patients/${patientId}`),
    enabled: !!patientId,
  });
  if (!patientId) {
    return (
      <div className="hidden lg:flex flex-col items-center justify-center h-full bg-muted/30 rounded-lg">
        <User className="w-16 h-16 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Select a patient to see details</p>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <div className="space-y-2 pt-4">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      </div>
    );
  }
  if (!patient) return null;
  return (
    <div className="p-6 bg-muted/30 rounded-lg h-full">
      <h2 className="text-2xl font-bold">{patient.name}</h2>
      <p className="text-sm text-muted-foreground">Patient since {format(new Date(patient.createdAt), 'MMMM yyyy')}</p>
      <div className="mt-6 space-y-4">
        <div className="flex items-center gap-3">
          <Mail className="w-4 h-4 text-muted-foreground" /> <span>{patient.contact.email}</span>
        </div>
        <div className="flex items-center gap-3">
          <Phone className="w-4 h-4 text-muted-foreground" /> <span>{patient.contact.phone}</span>
        </div>
        <div className="flex items-center gap-3">
          <MapPin className="w-4 h-4 text-muted-foreground" /> <span>{patient.address}</span>
        </div>
        <div className="flex items-center gap-3">
          <Calendar className="w-4 h-4 text-muted-foreground" /> <span>Born on {format(new Date(patient.dob), 'MMMM d, yyyy')}</span>
        </div>
        <div className="flex items-center gap-3">
          <VenetianMask className="w-4 h-4 text-muted-foreground" /> <span>{patient.gender}</span>
        </div>
      </div>
    </div>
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
      name: data.name as string,
      dob: data.dob as string,
      gender: gender,
      contact: {
        email: data.email as string,
        phone: data.phone as string,
      },
      address: data.address as string,
    };
    mutation.mutate(newPatient);
  };
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Patient
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Add New Patient</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">Name</Label>
            <Input id="name" name="name" className="col-span-3" required />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="dob" className="text-right">Birth Date</Label>
            <Input id="dob" name="dob" type="date" className="col-span-3" required />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="gender" className="text-right">Gender</Label>
            <Select onValueChange={(value) => setGender(value as any)} required>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">Email</Label>
            <Input id="email" name="email" type="email" className="col-span-3" required />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="phone" className="text-right">Phone</Label>
            <Input id="phone" name="phone" className="col-span-3" required />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="address" className="text-right">Address</Label>
            <Input id="address" name="address" className="col-span-3" required />
          </div>
          <SheetFooter>
            <SheetClose asChild><Button type="button" variant="outline">Cancel</Button></SheetClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save Patient'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export function PatientsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const { data, isLoading } = useQuery<{ items: Patient[] }>({
    queryKey: ['patients'],
    queryFn: () => api('/api/patients'),
  });
  const filteredPatients = useMemo(() => {
    return data?.items.filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
    ) ?? [];
  }, [data, searchTerm]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Patient Registry</h1>
            <p className="text-muted-foreground">Manage all patient records in one place.</p>
          </div>
          <AddPatientSheet />
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search patients by name..."
            className="pl-8 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map(patient => (
                  <PatientCard
                    key={patient.id}
                    patient={patient}
                    isSelected={selectedPatientId === patient.id}
                    onClick={() => setSelectedPatientId(patient.id)}
                  />
                ))
              ) : (
                <div className="md:col-span-2 text-center py-12">
                  <p className="text-muted-foreground">No patients found.</p>
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-1">
            <PatientDetailPanel patientId={selectedPatientId} />
          </div>
        </div>
      </div>
    </div>
  );
}