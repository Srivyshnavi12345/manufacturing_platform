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

  useEffect(() => {
    console.log('🔧 Loading BOMs and products...');
    fetchBOMs();
    fetchProducts();
  }, []);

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

      if (formData.lines.some(line => line.quantity < 0 || !Number.isInteger(line.quantity))) {
        setError('Quantities must be non-negative integers');
        return;
      }

      if (activeDialog && activeDialog !== "new") {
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
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-background to-muted p-6 rounded-lg border shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-3 bg-primary/10 px-4 py-1.5 rounded-full text-primary text-sm font-medium">
            <List className="w-4 h-4" />
            Manufacturing Specs
          </div>
          <h1 className="text-4xl font-bold text-foreground bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-hover">
            Bill of Materials
          </h1>
          <p className="text-muted-foreground text-lg">Design and manage your product assembly specifications</p>
        </div>
        <Dialog open={activeDialog === "new"} onOpenChange={(open) => !open && resetForm()}>
          <DialogTrigger asChild>
            <Button 
              className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              size="lg"
              onClick={handleAddBOM}
            >
              <Plus className="w-5 h-5 mr-2" />
              Create New BOM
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
                        min="0"
                        step="1"
                        value={line.quantity}
                        onChange={(e) => {
                          const value = Math.max(0, parseInt(e.target.value || "0", 10));
                          handleLineChange(index, "quantity", value);
                        }}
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
          <Card className="border-2 border-primary/20">
            <CardContent className="text-center py-16">
              <div className="flex flex-col items-center justify-center gap-4">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-primary/30 animate-pulse" />
                  <Loader2 className="h-8 w-8 animate-spin text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                </div>
                <span className="text-muted-foreground font-medium">Loading your BOMs...</span>
              </div>
            </CardContent>
          </Card>
        ) : (boms || []).map((bom) => (
          <Card key={bom.id} className="group hover:shadow-lg transition-all duration-300 border border-border/50 hover:border-primary/20">
            <CardHeader className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                    <List className="w-6 h-6 text-primary" />
                  </div>
                  <div className="space-y-1.5">
                    <CardTitle className="text-2xl flex items-center gap-3">
                      {getProductName(bom.productId)}
                      <Badge variant="outline" className="font-mono bg-muted/50 hover:bg-muted transition-colors">
                        {getProductCode(bom.productId)}
                      </Badge>
                    </CardTitle>
                    <div className="flex items-center gap-4">
                      <Badge variant="secondary" className="rounded-full px-3">
                        <List className="w-3.5 h-3.5 mr-1.5" />
                        {bom.lines.length} component{bom.lines.length !== 1 ? 's' : ''}
                      </Badge>
                      <p className="text-sm text-muted-foreground">
                        Updated {new Date().toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
                <Dialog open={activeDialog === bom.id} onOpenChange={(open) => !open && resetForm()}>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditBOM(bom)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-primary hover:text-primary-foreground"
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
                                min="0"
                                step="1"
                                value={line.quantity}
                                onChange={(e) => {
                                  const value = Math.max(0, parseInt(e.target.value || "0", 10));
                                  handleLineChange(index, "quantity", value);
                                }}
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
            <CardContent className="p-0">
              <div className="rounded-lg border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="font-semibold">Component Details</TableHead>
                      <TableHead className="font-semibold">Product Code</TableHead>
                      <TableHead className="font-semibold">Required Quantity</TableHead>
                      <TableHead className="font-semibold">Unit</TableHead>
                      <TableHead className="font-semibold">Stock Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bom.lines.map((line) => {
                      const product = products.find(p => p.id === line.productId);
                      const isAvailable = product && product.onHand >= line.quantity;
                      const stockPercentage = product?.onHand
                        ? Math.min((product.onHand / line.quantity) * 100, 100)
                        : 0;
                      
                      return (
                        <TableRow key={line.id} className="group hover:bg-muted/50">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <div className="w-5 h-5 text-primary">📦</div>
                              </div>
                              <div>
                                <div className="font-medium">{getProductName(line.productId)}</div>
                                <div className="text-sm text-muted-foreground">Component</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-mono bg-muted/50 hover:bg-muted transition-colors">
                              {getProductCode(line.productId)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{line.quantity}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="font-medium">
                              {line.unit}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <Badge 
                                  className={
                                    isAvailable 
                                      ? 'bg-success/20 text-success hover:bg-success/30'
                                      : 'bg-destructive/20 text-destructive hover:bg-destructive/30'
                                  }
                                >
                                  {isAvailable ? '✓ In Stock' : '⚠ Low Stock'}
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                  {product?.onHand || 0} available
                                </span>
                              </div>
                              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                <div 
                                  className={`h-full transition-all duration-500 rounded-full ${
                                    isAvailable ? 'bg-success' : 'bg-destructive'
                                  }`}
                                  style={{ width: `${stockPercentage}%` }}
                                />
                              </div>
                            </div>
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
        <Card className="border-2 border-dashed border-muted-foreground/20">
          <CardContent className="text-center py-16">
            <div className="flex flex-col items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
                <List className="w-10 h-10 text-primary/60" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">No BOMs Found</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                  Create your first Bill of Materials to start defining product components and assembly instructions.
                </p>
              </div>
              <Button 
                className="mt-4 bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary"
                onClick={handleAddBOM}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Your First BOM
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BOM;
