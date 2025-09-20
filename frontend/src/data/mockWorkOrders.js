export const mockWorkOrders = [
  {
    id: 1,
    wo_number: 'WO-001-001',
    manufacturing_order_id: 1,
    operation_name: 'Assembly',
    work_center_id: 1,
    work_center_name: 'Assembly Line 1',
    assigned_to: 2,
    assigned_to_name: 'Ajay Singh',
    sequence_no: 1,
    planned_duration_minutes: 480,
    actual_duration_minutes: 300,
    status: 'started',
    actual_start_datetime: '2024-01-15T08:00:00Z',
    planned_start_datetime: '2024-01-15T08:00:00Z',
    planned_end_datetime: '2024-01-15T16:00:00Z',
    created_by: 1
  },
  {
    id: 2,
    wo_number: 'WO-001-002',
    manufacturing_order_id: 1,
    operation_name: 'Painting',
    work_center_id: 2,
    work_center_name: 'Paint Shop',
    assigned_to: 2,
    assigned_to_name: 'Ajay Singh',
    sequence_no: 2,
    planned_duration_minutes: 240,
    actual_duration_minutes: 0,
    status: 'pending',
    planned_start_datetime: '2024-01-16T09:00:00Z',
    planned_end_datetime: '2024-01-16T13:00:00Z',
    created_by: 1
  }
];
