import React, { useState } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Warehouse, 
  TrendingUp, 
  TrendingDown,
  Search,
  Package,
  Plus,
  Minus
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const StockLedger: React.FC = () => {
  const { stockTransactions, products } = useManufacturingStore();
  const [searchTerm, setSearchTerm] = useState('');

  // Filter transactions
  const filteredTransactions = stockTransactions.filter(transaction =>
    transaction.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transaction.reference.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate summary stats
  const totalTransactions = stockTransactions.length;
  const inTransactions = stockTransactions.filter(t => t.type === 'in').length;
  const outTransactions = stockTransactions.filter(t => t.type === 'out').length;
  const totalValue = products.reduce((sum, product) => sum + (product.onHand * product.unitCost), 0);

  const getTransactionIcon = (type: string) => {
    return type === 'in' ? (
      <div className="w-8 h-8 bg-success/10 rounded-full flex items-center justify-center">
        <Plus className="w-4 h-4 text-success" />
      </div>
    ) : (
      <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center">
        <Minus className="w-4 h-4 text-destructive" />
      </div>
    );
  };

  const getTransactionBadge = (type: string) => {
    return type === 'in' ? (
      <Badge className="bg-success text-success-foreground">
        <TrendingUp className="w-3 h-3 mr-1" />
        Stock In
      </Badge>
    ) : (
      <Badge className="bg-destructive text-destructive-foreground">
        <TrendingDown className="w-3 h-3 mr-1" />
        Stock Out
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Stock Ledger</h1>
          <p className="text-muted-foreground mt-1">Track all inventory movements and stock levels</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Transactions</p>
                <p className="text-3xl font-bold text-primary">{totalTransactions}</p>
              </div>
              <Warehouse className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Stock In</p>
                <p className="text-3xl font-bold text-success">{inTransactions}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Stock Out</p>
                <p className="text-3xl font-bold text-destructive">{outTransactions}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Value</p>
                <p className="text-3xl font-bold text-primary">${totalValue.toFixed(2)}</p>
              </div>
              <Package className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current Stock Levels */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Current Stock Levels
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Product Code</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Min. Level</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead>Stock Value</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => {
                  const isLowStock = product.onHand <= product.minStockLevel;
                  const stockValue = product.onHand * product.unitCost;
                  
                  return (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.productName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {product.productCode}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{product.onHand}</TableCell>
                      <TableCell>{product.minStockLevel}</TableCell>
                      <TableCell>${product.unitCost.toFixed(2)}</TableCell>
                      <TableCell className="font-medium">${stockValue.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge 
                          className={
                            isLowStock 
                              ? 'bg-warning text-warning-foreground' 
                              : 'bg-success text-success-foreground'
                          }
                        >
                          {isLowStock ? 'Low Stock' : 'Normal'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Stock Transactions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Warehouse className="w-5 h-5" />
              Stock Transactions ({filteredTransactions.length})
            </CardTitle>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Running Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No stock transactions found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((transaction) => (
                      <TableRow key={transaction.id} className="hover:bg-muted/50">
                        <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                        <TableCell className="font-medium">{transaction.productName}</TableCell>
                        <TableCell>{getTransactionBadge(transaction.type)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTransactionIcon(transaction.type)}
                            <span className="font-medium">
                              {transaction.quantity} {transaction.unit}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{transaction.reference}</Badge>
                        </TableCell>
                        <TableCell className="font-bold">
                          {transaction.runningBalance} {transaction.unit}
                        </TableCell>
                      </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StockLedger;