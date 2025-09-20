export const mockInventory = [
  {
    id: 1,
    product_id: 3,
    product_name: 'Oak Wood Plank',
    transaction_type: 'stock_in',
    quantity: 100,
    unit_cost: 5.00,
    reference_type: 'adjustment',
    transaction_date: '2024-01-10T10:00:00Z',
    created_by: 3,
    created_by_name: 'Suma Patel'
  },
  {
    id: 2,
    product_id: 3,
    product_name: 'Oak Wood Plank',
    transaction_type: 'stock_out',
    quantity: -12,
    reference_type: 'manufacturing_order',
    reference_id: 1,
    transaction_date: '2024-01-15T09:00:00Z',
    created_by: 3,
    created_by_name: 'Suma Patel'
  }
];
