import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Patient } from '@shared/types';
import { differenceInYears, parseISO } from 'date-fns';
interface PatientCardProps {
  patient: Patient;
  isSelected: boolean;
  onClick: () => void;
}
export function PatientCard({ patient, isSelected, onClick }: PatientCardProps) {
  const age = differenceInYears(new Date(), parseISO(patient.dob));
  const initials = patient.name.split(' ').map(n => n[0]).join('');
  return (
    <Card
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5",
        isSelected ? "ring-2 ring-primary shadow-lg" : "shadow-sm"
      )}
      onClick={onClick}
    >
      <CardContent className="p-4 flex items-center gap-4">
        <Avatar>
          <AvatarImage src={`https://api.dicebear.com/8.x/initials/svg?seed=${patient.name}`} />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-semibold">{patient.name}</p>
          <p className="text-sm text-muted-foreground">
            {age} years old, {patient.gender}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}