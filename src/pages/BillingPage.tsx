import React, { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, Printer } from 'lucide-react';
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';
const getStatusColor = (status: Invoice['status']) => {
  switch (status) {
    case 'Paid': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    case 'Unpaid': return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
    case 'Overdue': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    default: return 'bg-muted text-muted-foreground';
  }
};
function InvoiceSheet({ invoice, patient }: { invoice: Invoice, patient?: Patient }) {
  const handlePrint = () => {
    toast.info("Preparing invoice for printing...");
    setTimeout(() => window.print(), 500);
  };
  return (
    <SheetContent className="w-[400px] sm:w-[540px] printable-content">
      <SheetHeader>
        <SheetTitle>Invoice Details</SheetTitle>
      </SheetHeader>
      <div className="py-4 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-bold text-lg">Hospia Inc.</h3>
            <p className="text-sm text-muted-foreground">123 Health St, Wellness City</p>
          </div>
          <p className="font-mono text-sm">INV-{invoice.id.split('-')[0]}</p>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold">Billed To</h4>
            <p>{patient?.name || 'Loading...'}</p>
            <p className="text-sm text-muted-foreground">{patient?.address}</p>
            <p className="text-sm text-muted-foreground">{patient?.contact.email}</p>
          </div>
          <div className="text-right">
            <h4 className="font-semibold">Invoice Date</h4>
            <p>{format(new Date(invoice.createdAt), 'MMM d, yyyy')}</p>
            <h4 className="font-semibold mt-2">Due Date</h4>
            <p>{format(new Date(invoice.dueDate), 'MMM d, yyyy')}</p>
          </div>
        </div>
        <Card>
          <Table>
            <TableHeader><TableRow><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody><TableRow><TableCell>Consultation Fee</TableCell><TableCell className="text-right">${invoice.amount.toFixed(2)}</TableCell></TableRow></TableBody>
          </Table>
        </Card>
        <div className="flex justify-end items-center">
          <div className="text-right">
            <p className="text-muted-foreground">Total</p>
            <p className="text-2xl font-bold">${invoice.amount.toFixed(2)}</p>
            <Badge variant="outline" className={cn("border mt-1", getStatusColor(invoice.status))}>{invoice.status}</Badge>
          </div>
        </div>
        <Button onClick={handlePrint} className="w-full print-hide"><Printer className="w-4 h-4 mr-2" /> Print Invoice</Button>
      </div>
    </SheetContent>
  );
}
export function BillingPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const { data: invoicesData, isLoading: isLoadingInvoices } = useQuery<{ items: Invoice[] }>({
    queryKey: ['invoices'],
    queryFn: () => api('/api/invoices'),
  });
  const { data: patientsData, isLoading: isLoadingPatients } = useQuery<{ items: Patient[] }>({
    queryKey: ['patients'],
    queryFn: () => api('/api/patients'),
  });
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  const patientsMap = useMemo(() => new Map(patientsData?.items.map(p => [p.id, p])), [patientsData]);
  const filteredInvoices = useMemo(() => {
    return invoicesData?.items.filter(invoice => {
      const patientName = patientsMap.get(invoice.patientId)?.name || '';
      return patientName.toLowerCase().includes(searchTerm.toLowerCase()) &&
             (statusFilter === 'all' || invoice.status === statusFilter);
    }) ?? [];
  }, [invoicesData, patientsMap, searchTerm, statusFilter]);
  const totalUnpaid = useMemo(() => {
    return invoicesData?.items
      .filter(i => i.status === 'Unpaid' || i.status === 'Overdue')
      .reduce((sum, i) => sum + i.amount, 0) ?? 0;
  }, [invoicesData]);
  const exportToCsv = () => {
    const headers = "Invoice ID,Patient Name,Amount,Due Date,Status,Created At\n";
    const csvContent = filteredInvoices.map(i => {
      const patientName = patientsMap.get(i.patientId)?.name || 'N/A';
      return `"${i.id}","${patientName}","${i.amount.toFixed(2)}","${i.dueDate}","${i.status}","${new Date(i.createdAt).toISOString()}"`;
    }).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `invoices_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Invoices data exported successfully.");
  };
  const isLoading = isLoadingInvoices || isLoadingPatients;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Billing</h1>
            <p className="text-muted-foreground">Manage patient invoices and payments.</p>
          </div>
          <Button variant="outline" onClick={exportToCsv} disabled={filteredInvoices.length === 0}>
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
        <Sheet open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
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
              <motion.tbody initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredInvoices.length > 0 ? (
                  filteredInvoices.map(invoice => (
                    <motion.tr
                      key={invoice.id}
                      onClick={() => setSelectedInvoice(invoice)}
                      className="cursor-pointer hover:bg-muted/50"
                      variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                      whileHover={{ y: -2 }}
                    >
                      <TableCell className="font-mono text-xs">{invoice.id.split('-')[0]}</TableCell>
                      <TableCell>{patientsMap.get(invoice.patientId)?.name || 'Unknown'}</TableCell>
                      <TableCell>${invoice.amount.toFixed(2)}</TableCell>
                      <TableCell>{format(new Date(invoice.dueDate), 'MMM d, yyyy')}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("border", getStatusColor(invoice.status))}>{invoice.status}</Badge>
                      </TableCell>
                    </motion.tr>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center h-24">
                      No invoices found.
                    </TableCell>
                  </TableRow>
                )}
              </motion.tbody>
            </Table>
          </Card>
          {selectedInvoice && <InvoiceSheet invoice={selectedInvoice} patient={patientsMap.get(selectedInvoice.patientId)} />}
        </Sheet>
      </div>
    </div>
  );
}