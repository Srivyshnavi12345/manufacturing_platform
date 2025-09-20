export const mockManufacturingOrders = [
  {
    id: 1,
    mo_number: 'MO-001',
    finished_product_id: 1,
    finished_product_name: 'Wooden Table',
    bom_header_id: 1,
    quantity_to_produce: 10,
    quantity_produced: 3,
    scheduled_start_date: '2024-01-15',
    scheduled_end_date: '2024-01-25',
    status: 'in_progress',
    priority: 'high',
    created_by: 1,
    created_by_name: 'Ravi Kumar',
    created_at: '2024-01-10T09:00:00Z'
  },
  {
    id: 2,
    mo_number: 'MO-002',
    finished_product_id: 2,
    finished_product_name: 'Office Chair',
    bom_header_id: 2,
    quantity_to_produce: 5,
    quantity_produced: 0,
    scheduled_start_date: '2024-01-20',
    scheduled_end_date: '2024-01-30',
    status: 'planned',
    priority: 'medium',
    created_by: 1,
    created_by_name: 'Ravi Kumar',
    created_at: '2024-01-12T10:00:00Z'
  }
];
