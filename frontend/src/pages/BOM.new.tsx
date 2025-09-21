import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useManufacturingStore } from '@/store/manufacturingStore';
import {
    ArrowLeft,
    Plus,
    Save,
    Search
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

interface Component {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  workCenterId: string;
}

interface WorkOrder {
  id: string;
  operationName: string;
  workCenterId: string;
  expectedDuration: number;
}

interface BOMFormData {
  id: string;
  finishedProductId: string;
  quantity: number;
  reference: string;
  components: Component[];
  workOrders: WorkOrder[];
}

const initialBOMForm: BOMFormData = {
  id: '',
  finishedProductId: '',
  quantity: 1,
  reference: '',
  components: [],
  workOrders: []
};

const BOM: React.FC = () => {
  const { boms, products, workCenters } = useManufacturingStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<BOMFormData>(initialBOMForm);

  const generateBOMId = () => {
    const existing = boms.map(b => parseInt(b.id.split('-')[1]));
    const nextNum = Math.max(0, ...existing) + 1;
    return `BOM-${String(nextNum).padStart(6, '0')}`;
  };

  // Filter BOMs based on search term
  const filteredBOMs = boms.filter(bom => {
    const product = products.find(p => p.id === bom.productId);
    return product?.productName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleNewBOM = () => {
    setFormData({
      ...initialBOMForm,
      id: generateBOMId()
    });
    setShowForm(true);
  };

  const handleAddComponent = () => {
    setFormData(prev => ({
      ...prev,
      components: [
        ...prev.components,
        { id: crypto.randomUUID(), productId: '', quantity: 1, unit: 'Units', workCenterId: '' }
      ]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Add validation here
      // Save BOM logic
      toast.success('BOM saved successfully');
      setShowForm(false);
    } catch (error) {
      toast.error('Failed to save BOM');
    }
  };

  if (showForm) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setShowForm(false)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-2xl font-semibold">Bill of Materials</h1>
          </div>
          <Button onClick={handleSubmit}>
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
        </div>

        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>BOM ID</Label>
                <Input value={formData.id} disabled />
              </div>
              <div className="space-y-2">
                <Label>Reference</Label>
                <Input 
                  value={formData.reference}
                  onChange={e => setFormData({...formData, reference: e.target.value})}
                  maxLength={8}
                  placeholder="Max 8 characters"
                />
              </div>
              <div className="space-y-2">
                <Label>Finished Product</Label>
                <Select 
                  value={formData.finishedProductId}
                  onValueChange={value => setFormData({...formData, finishedProductId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.filter(p => p.canBeManufactured).map(product => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.productName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input 
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={e => setFormData({...formData, quantity: parseInt(e.target.value)})}
                />
              </div>
            </div>

            {/* Components Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Components</h3>
                <Button onClick={handleAddComponent} variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Component
                </Button>
              </div>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Component</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Work Center</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formData.components.map((component, index) => (
                      <TableRow key={component.id}>
                        <TableCell>
                          <Select
                            value={component.productId}
                            onValueChange={value => {
                              const newComponents = [...formData.components];
                              newComponents[index].productId = value;
                              setFormData({...formData, components: newComponents});
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select component" />
                            </SelectTrigger>
                            <SelectContent>
                              {products.filter(p => !p.canBeManufactured).map(product => (
                                <SelectItem key={product.id} value={product.id}>
                                  {product.productName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={component.quantity}
                            onChange={e => {
                              const newComponents = [...formData.components];
                              newComponents[index].quantity = parseFloat(e.target.value);
                              setFormData({...formData, components: newComponents});
                            }}
                            className="w-20"
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={component.workCenterId}
                            onValueChange={value => {
                              const newComponents = [...formData.components];
                              newComponents[index].workCenterId = value;
                              setFormData({...formData, components: newComponents});
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select work center" />
                            </SelectTrigger>
                            <SelectContent>
                              {workCenters.map(wc => (
                                <SelectItem key={wc.id} value={wc.id}>
                                  {wc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={component.unit}
                            onValueChange={value => {
                              const newComponents = [...formData.components];
                              newComponents[index].unit = value;
                              setFormData({...formData, components: newComponents});
                            }}
                          >
                            <SelectTrigger className="w-24">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Units">Units</SelectItem>
                              <SelectItem value="KG">KG</SelectItem>
                              <SelectItem value="Meters">Meters</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const newComponents = formData.components.filter((_, i) => i !== index);
                              setFormData({...formData, components: newComponents});
                            }}
                          >
                            Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Bills of Materials</h1>
          <p className="text-muted-foreground">Manage your product components and manufacturing recipes</p>
        </div>
        <Button onClick={handleNewBOM}>
          <Plus className="w-4 h-4 mr-2" />
          New BOM
        </Button>
      </div>

      <div className="flex items-center gap-4 bg-muted/50 p-4 rounded-lg">
        <div className="relative flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search by finished product name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-background/50 hover:bg-background transition-colors duration-200"
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2 ml-1">
            {filteredBOMs.length} BOMs found
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Finished Product</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Components</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBOMs.map((bom) => {
                const product = products.find(p => p.id === bom.productId);
                return (
                  <TableRow key={bom.id}>
                    <TableCell>{product?.productName}</TableCell>
                    <TableCell>{bom.id}</TableCell>
                    <TableCell>{bom.lines.length} components</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredBOMs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    <p className="text-muted-foreground">No BOMs found</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default BOM;