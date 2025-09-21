import React, { useState } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  List, 
  Package, 
  Hash,
  Edit,
  Plus
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const BOM: React.FC = () => {
  const { boms, products } = useManufacturingStore();

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product ? product.productName : 'Unknown Product';
  };

  const getProductCode = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product ? product.productCode : '-';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Bill of Materials</h1>
          <p className="text-muted-foreground mt-1">Manage product components and assembly instructions</p>
        </div>
        <Button className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary">
          <Plus className="w-4 h-4 mr-2" />
          New BOM
        </Button>
      </div>

      {/* BOM List */}
      <div className="grid gap-6">
        {boms.map((bom) => (
          <Card key={bom.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <List className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{bom.productName}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {bom.lines.length} component{bom.lines.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit BOM
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Component</TableHead>
                      <TableHead>Product Code</TableHead>
                      <TableHead>Quantity Required</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Availability</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bom.lines.map((line) => {
                      const product = products.find(p => p.id === line.productId);
                      const isAvailable = product && product.onHand >= line.quantity;
                      
                      return (
                        <TableRow key={line.id}>
                          <TableCell className="font-medium">
                            {getProductName(line.productId)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono">
                              {getProductCode(line.productId)}
                            </Badge>
                          </TableCell>
                          <TableCell>{line.quantity}</TableCell>
                          <TableCell>{line.unit}</TableCell>
                          <TableCell>
                            <Badge 
                              className={
                                isAvailable 
                                  ? 'bg-success text-success-foreground' 
                                  : 'bg-destructive text-destructive-foreground'
                              }
                            >
                              {isAvailable ? 'Available' : 'Shortage'}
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
        ))}
      </div>

      {boms.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <List className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No BOMs Found</h3>
            <p className="text-muted-foreground mb-4">
              Start by creating your first Bill of Materials to define product components.
            </p>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create First BOM
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BOM;