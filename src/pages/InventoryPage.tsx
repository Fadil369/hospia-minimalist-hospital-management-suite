import { useState, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Package, AlertTriangle, PackageCheck, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api-client';
import type { InventoryItem } from '@shared/types';
import { toast } from 'sonner';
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
const InventoryItemCard = ({ item }: { item: InventoryItem }) => {
  const queryClient = useQueryClient();
  const [isReordering, setIsReordering] = useState(false);
  const isLowStock = item.quantity < item.lowStockThreshold;
  const handleReorder = () => {
    setIsReordering(true);
    toast.promise(
      new Promise(resolve => setTimeout(resolve, 1000)),
      {
        loading: `Reordering ${item.name}...`,
        success: () => {
          // Optimistic update in React Query cache
          queryClient.setQueryData(['inventory'], (oldData: { items: InventoryItem[] } | undefined) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              items: oldData.items.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 10 } : i),
            };
          });
          setIsReordering(false);
          return `${item.name} reordered successfully.`;
        },
        error: 'Failed to reorder.',
      }
    );
  };
  return (
    <motion.div variants={itemVariants}>
      <Card className={`shadow-sm hover:shadow-lg transition-shadow duration-200 ${isLowStock ? 'border-amber-500' : ''}`}>
        <CardHeader>
          <CardTitle className="text-lg">{item.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-baseline">
            <span className="text-3xl font-bold">{item.quantity}</span>
            <span className="text-sm text-muted-foreground">in stock</span>
          </div>
          {isLowStock && (
            <Badge variant="destructive" className="mt-2 bg-amber-500 text-white hover:bg-amber-600 animate-pulse">
              <AlertTriangle className="w-3 h-3 mr-1" />
              Low Stock
            </Badge>
          )}
        </CardContent>
        <CardFooter>
          <Button variant="outline" className="w-full" onClick={handleReorder} disabled={isReordering}>
            {isReordering ? 'Reordering...' : 'Reorder'}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
};
export function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const { data, isLoading } = useQuery<{ items: InventoryItem[] }>({
    queryKey: ['inventory'],
    queryFn: () => api('/api/inventory'),
  });
  useEffect(() => {
    const handleStorageChange = () => {
      setSearchTerm(localStorage.getItem('globalSearch') || '');
    };
    handleStorageChange();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  const filteredItems = useMemo(() => {
    return data?.items.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (!showLowStockOnly || item.quantity < item.lowStockThreshold)
    ) ?? [];
  }, [data, searchTerm, showLowStockOnly]);
  const exportToCsv = () => {
    const headers = "ID,Item Name,Quantity,Low Stock Threshold\n";
    const csvContent = filteredItems.map(i =>
      `"${i.id}","${i.name}","${i.quantity}","${i.lowStockThreshold}"`
    ).join("\n");
    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `inventory_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Inventory data exported successfully.");
  };
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Inventory Management</h1>
            <p className="text-muted-foreground">Track and manage medical supplies.</p>
          </div>
          <Button variant="outline" onClick={exportToCsv} disabled={filteredItems.length === 0}><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
        </header>
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by item name..."
              className="pl-8 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="low-stock-filter" checked={showLowStockOnly} onCheckedChange={setShowLowStockOnly} />
            <Label htmlFor="low-stock-filter">Show Low Stock Only</Label>
          </div>
        </div>
        <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" variants={containerVariants} initial="hidden" animate="show">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-60 w-full" />)
          ) : filteredItems.length > 0 ? (
            filteredItems.map(item => <InventoryItemCard key={item.id} item={item} />)
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
              <PackageCheck className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium">No inventory items found</h3>
              <p className="mt-1 text-sm text-muted-foreground">Your inventory is empty or filters returned no results.</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}