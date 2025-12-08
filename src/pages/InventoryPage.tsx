import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Package, AlertTriangle, PackageCheck } from 'lucide-react';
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
const InventoryItemCard = ({ item }: { item: InventoryItem }) => {
  const isLowStock = item.quantity < item.lowStockThreshold;
  return (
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
          <Badge variant="destructive" className="mt-2 bg-amber-500 text-white hover:bg-amber-600">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Low Stock
          </Badge>
        )}
      </CardContent>
      <CardFooter>
        <Button variant="outline" className="w-full" onClick={() => toast.success(`Reorder request for ${item.name} sent.`)}>
          Reorder
        </Button>
      </CardFooter>
    </Card>
  );
};
export function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const { data, isLoading } = useQuery<{ items: InventoryItem[] }>({
    queryKey: ['inventory'],
    queryFn: () => api('/api/inventory'),
  });
  const filteredItems = useMemo(() => {
    return data?.items.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (!showLowStockOnly || item.quantity < item.lowStockThreshold)
    ) ?? [];
  }, [data, searchTerm, showLowStockOnly]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-8 md:py-10 lg:py-12">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">Track and manage medical supplies.</p>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-60 w-full" />)
          ) : filteredItems.length > 0 ? (
            filteredItems.map(item => <InventoryItemCard key={item.id} item={item} />)
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center py-16">
              <PackageCheck className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No inventory items found</h3>
              <p className="mt-1 text-sm text-muted-foreground">Your inventory is empty or filters returned no results.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}