import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, FileText } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api-client';
import type { Invoice, Patient } from '@shared/types';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
const getStatusColor = (status: Invoice['status']) => {
  switch (status) {
    case 'Paid': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'Unpaid': return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
    case 'Overdue': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    default: return 'bg-muted text-muted-foreground';
  }
};
export function BillingPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { data: invoicesData, isLoading: isLoadingInvoices } = useQuery<{ items: Invoice[] }>({
    queryKey: ['invoices'],
    queryFn: () => api('/api/invoices'),
  });
  const { data: patientsData, isLoading: isLoadingPatients } = useQuery<{ items: Patient[] }>({
    queryKey: ['patients'],
    queryFn: () => api('/api/patients'),
  });
  const patientsMap = useMemo(() => new Map(patientsData?.items.map(p => [p.id, p.name])), [patientsData]);
  const filteredInvoices = useMemo(() => {
    return invoicesData?.items.filter(invoice => {
      const patientName = patientsMap.get(invoice.patientId) || '';
      return patientName.toLowerCase().includes(searchTerm.toLowerCase()) &&
             (statusFilter === 'all' || invoice.status === statusFilter);
    }) ?? [];
  }, [invoicesData, patientsMap, searchTerm, statusFilter]);
  const totalUnpaid = useMemo(() => {
    return invoicesData?.items
      .filter(i => i.status === 'Unpaid' || i.status === 'Overdue')
      .reduce((sum, i) => sum + i.amount, 0) ?? 0;
  }, [invoicesData]);
  const isLoading = isLoadingInvoices || isLoadingPatients;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Billing</h1>
            <p className="text-muted-foreground">Manage patient invoices and payments.</p>
          </div>
          <Button variant="outline" onClick={() => toast.info('Exporting invoices...')}>
            <Download className="mr-2 h-4 w-4" /> Export All
          </Button>
        </header>
        <Card className="mb-6 shadow-sm">
          <CardHeader>
            <CardTitle>Billing Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Total Outstanding</p>
            {isLoading ? <Skeleton className="h-8 w-32 mt-1" /> : <p className="text-3xl font-bold">${totalUnpaid.toFixed(2)}</p>}
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by patient name..."
              className="pl-8 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger><SelectValue placeholder="Filter by status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Unpaid">Unpaid</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : filteredInvoices.length > 0 ? (
                filteredInvoices.map(invoice => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-mono text-xs">{invoice.id.split('-')[0]}</TableCell>
                    <TableCell>{patientsMap.get(invoice.patientId) || 'Unknown'}</TableCell>
                    <TableCell>${invoice.amount.toFixed(2)}</TableCell>
                    <TableCell>{format(new Date(invoice.dueDate), 'MMM d, yyyy')}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("border", getStatusColor(invoice.status))}>{invoice.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24">
                    No invoices found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}