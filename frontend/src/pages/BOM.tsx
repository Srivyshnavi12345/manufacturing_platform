import React, { useState, useEffect } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { 
  List, 
  Edit,
  Plus,
  Trash2,
  X,
  Loader2
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface BOMLine {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
}

interface BOM {
  id: string;
  productId: string;
  productName: string;
  lines: BOMLine[];
}

interface BOMLineForm {
  id?: string;
  productId: string;
  quantity: number;
  unit: string;
}

interface BOMForm {
  productId: string;
  lines: BOMLineForm[];
}

const initialBOMForm: BOMForm = {
  productId: '',
  lines: []
};

const BOM: React.FC = () => {
  const { boms, products, createBOM, updateBOM, fetchBOMs, fetchProducts, isLoading } = useManufacturingStore();
  const [activeDialog, setActiveDialog] = useState<"new" | string | null>(null);
  const [formData, setFormData] = useState<BOMForm>(initialBOMForm);
  const [error, setError] = useState<string | null>(null);

  // Load BOMs and products when component mounts
  useEffect(() => {
    console.log('🔧 Loading BOMs and products...');
    fetchBOMs();
    fetchProducts();
  }, []); // Empty dependency array to run only once on mount

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.productName || 'Unknown Product';
  };

  const getProductCode = (productId: string) => {
    return products.find(p => p.id === productId)?.productCode || '-';
  };

  const resetForm = () => {
    setFormData(initialBOMForm);
    setActiveDialog(null);
    setError(null);
  };

  const handleAddBOM = () => {
    resetForm();
    setActiveDialog("new");
  };

  const handleEditBOM = (bom: BOM) => {
    setFormData({
      productId: bom.productId,
      lines: bom.lines.map((line) => ({
        id: line.id,
        productId: line.productId,
        quantity: Number(line.quantity),
        unit: line.unit || 'pcs'
      }))
    });
    setActiveDialog(bom.id);
  };

  const handleAddLine = () => {
    setFormData(prev => ({
      ...prev,
      lines: [
        ...prev.lines,
        { productId: '', quantity: 1, unit: 'pcs' }
      ]
    }));
  };

  const handleRemoveLine = (index: number) => {
    setFormData(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index)
    }));
  };

  const handleLineChange = (index: number, field: keyof BOMLineForm, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      lines: prev.lines.map((line, i) => 
        i === index ? { ...line, [field]: value } : line
      )
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!formData.productId) {
        setError('Please select a product');
        return;
      }

      if (formData.lines.length === 0) {
        setError('Please add at least one component');
        return;
      }

      if (formData.lines.some(line => !line.productId)) {
        setError('Please select products for all components');
        return;
      }

      if (activeDialog && activeDialog !== "new") {
        // Update existing BOM
        const updateData = {
          productId: formData.productId,
          lines: formData.lines.map(line => ({
            id: line.id ?? crypto.randomUUID(),
            productId: line.productId,
            quantity: Number(line.quantity),
            unit: line.unit
          }))
        };
        await updateBOM(activeDialog, updateData);
        toast.success('BOM updated successfully');
      } else {
        // Create new BOM
        const createData = {
          productId: formData.productId,
          lines: formData.lines.map(line => ({
            id: crypto.randomUUID(),
            productId: line.productId,
            quantity: Number(line.quantity),
            unit: line.unit
          }))
        };
        await createBOM(createData);
        toast.success('BOM created successfully');
      }

      resetForm();
    } catch (error) {
      setError('Failed to save BOM');
      console.error('Error saving BOM:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Bill of Materials</h1>
          <p className="text-muted-foreground mt-1">Manage product components and assembly instructions</p>
        </div>
        <Dialog open={activeDialog === "new"} onOpenChange={(open) => !open && resetForm()}>
          <DialogTrigger asChild>
            <Button 
              className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary"
              onClick={handleAddBOM}
            >
              <Plus className="w-4 h-4 mr-2" />
              New BOM
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Bill of Materials</DialogTitle>
              <DialogDescription>
                Define the components required for product assembly.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Product Selection */}
              <div className="space-y-2">
                <Label htmlFor="productId">Finished Product</Label>
                <Select
                  value={formData.productId}
                  onValueChange={(value) => setFormData({...formData, productId: value})}
                >
                  <SelectTrigger id="productId">
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.filter(p => p.canBeManufactured).map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.productName} ({product.productCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Component Lines */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Components</Label>
                  <Button type="button" onClick={handleAddLine} variant="outline" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Component
                  </Button>
                </div>

                {formData.lines.map((line, index) => (
                  <div key={index} className="flex items-end gap-4 bg-muted/50 p-3 rounded-lg">
                    <div className="flex-1 space-y-2">
                      <Label>Component</Label>
                      <Select
                        value={line.productId}
                        onValueChange={(value) => handleLineChange(index, 'productId', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a component" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.filter(p => p.productType === 'component').map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.productName} ({product.productCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="w-24 space-y-2">
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={line.quantity}
                        onChange={(e) => handleLineChange(index, 'quantity', parseFloat(e.target.value))}
                      />
                    </div>

                    <div className="w-24 space-y-2">
                      <Label>Unit</Label>
                      <Select
                        value={line.unit}
                        onValueChange={(value) => handleLineChange(index, 'unit', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pcs">pcs</SelectItem>
                          <SelectItem value="kg">kg</SelectItem>
                          <SelectItem value="m">m</SelectItem>
                          <SelectItem value="l">l</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="self-center text-destructive"
                      onClick={() => handleRemoveLine(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {error && (
                <div className="bg-destructive/10 text-destructive p-3 rounded-lg flex items-center gap-2">
                  <X className="w-4 h-4" />
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit">
                  Create BOM
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* BOM List */}
      <div className="grid gap-6">
        {isLoading ? (
          <Card>
            <CardContent className="text-center py-12">
              <div className="flex items-center justify-center space-x-2">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-muted-foreground">Loading BOMs...</span>
              </div>
            </CardContent>
          </Card>
        ) : (boms || []).map((bom) => (
          <Card key={bom.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <List className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      {getProductName(bom.productId)}
                      <Badge variant="outline" className="font-mono">
                        {getProductCode(bom.productId)}
                      </Badge>
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {bom.lines.length} component{bom.lines.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <Dialog open={activeDialog === bom.id} onOpenChange={(open) => !open && resetForm()}>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditBOM(bom)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit BOM
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Edit Bill of Materials</DialogTitle>
                      <DialogDescription>
                        Modify the components required for product assembly.
                      </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-6">
                      {/* Product Selection */}
                      <div className="space-y-2">
                        <Label htmlFor="productId">Finished Product</Label>
                        <Select
                          value={formData.productId}
                          onValueChange={(value) => setFormData({...formData, productId: value})}
                        >
                          <SelectTrigger id="productId">
                            <SelectValue placeholder="Select a product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.filter(p => p.canBeManufactured).map((product) => (
                              <SelectItem key={product.id} value={product.id}>
                                {product.productName} ({product.productCode})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Component Lines */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label>Components</Label>
                          <Button type="button" onClick={handleAddLine} variant="outline" size="sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Add Component
                          </Button>
                        </div>

                        {formData.lines.map((line, index) => (
                          <div key={index} className="flex items-end gap-4 bg-muted/50 p-3 rounded-lg">
                            <div className="flex-1 space-y-2">
                              <Label>Component</Label>
                              <Select
                                value={line.productId}
                                onValueChange={(value) => handleLineChange(index, 'productId', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a component" />
                                </SelectTrigger>
                                <SelectContent>
                                  {products.filter(p => p.productType === 'component').map((product) => (
                                    <SelectItem key={product.id} value={product.id}>
                                      {product.productName} ({product.productCode})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="w-24 space-y-2">
                              <Label>Quantity</Label>
                              <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={line.quantity}
                                onChange={(e) => handleLineChange(index, 'quantity', parseFloat(e.target.value))}
                              />
                            </div>

                            <div className="w-24 space-y-2">
                              <Label>Unit</Label>
                              <Select
                                value={line.unit}
                                onValueChange={(value) => handleLineChange(index, 'unit', value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pcs">pcs</SelectItem>
                                  <SelectItem value="kg">kg</SelectItem>
                                  <SelectItem value="m">m</SelectItem>
                                  <SelectItem value="l">l</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="self-center text-destructive"
                              onClick={() => handleRemoveLine(index)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>

                      {error && (
                        <div className="bg-destructive/10 text-destructive p-3 rounded-lg flex items-center gap-2">
                          <X className="w-4 h-4" />
                          {error}
                        </div>
                      )}

                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={resetForm}>
                          Cancel
                        </Button>
                        <Button type="submit">
                          Update BOM
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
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
        ))
        }
      </div>

      {boms.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <List className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No BOMs Found</h3>
            <p className="text-muted-foreground mb-4">
              Start by creating your first Bill of Materials to define product components.
            </p>
            <Button onClick={handleAddBOM}>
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
