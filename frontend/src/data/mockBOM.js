export const mockBOM = [
  {
    id: 1,
    bom_code: 'BOM-TBL-001',
    finished_product_id: 1,
    finished_product_name: 'Wooden Table',
    quantity: 1,
    is_active: true,
    lines: [
      { id: 1, product_id: 3, product_name: 'Oak Wood Plank', quantity_required: 4 },
      { id: 2, product_id: 4, product_name: 'Table Screws', quantity_required: 12 }
    ]
  }
];
