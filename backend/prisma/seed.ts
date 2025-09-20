import { PrismaClient, UserRole, ProductType, ManufacturingOrderState, WorkOrderState } from './generated/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.timeEntry.deleteMany();
  await prisma.stockMove.deleteMany();
  await prisma.stockQuant.deleteMany();
  await prisma.workOrder.deleteMany();
  await prisma.manufacturingOrder.deleteMany();
  await prisma.bomLine.deleteMany();
  await prisma.billOfMaterials.deleteMany();
  await prisma.operation.deleteMany();
  await prisma.workCenter.deleteMany();
  await prisma.product.deleteMany();
  await prisma.stockLocation.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  console.log('👥 Creating users...');
  const hashedPassword = await bcrypt.hash('password123', 12);
  
  const admin = await prisma.user.create({
    data: {
      email: 'admin@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.admin
    }
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.manufacturing_manager
    }
  });

  const inventoryManager = await prisma.user.create({
    data: {
      email: 'inventory@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.inventory_manager
    }
  });

  // Create Work Centers
  console.log('🏭 Creating work centers...');
  const cuttingCenter = await prisma.workCenter.create({
    data: {
      name: 'Cutting Station',
      description: 'Material cutting and preparation',
      capacity_per_hour: 20,
      cost_per_hour: 45.00,
      efficiency_percentage: 95,
      location: 'Building A, Floor 1'
    }
  });

  const assemblyCenter = await prisma.workCenter.create({
    data: {
      name: 'Assembly Line 1',
      description: 'Main assembly operations',
      capacity_per_hour: 10,
      cost_per_hour: 65.00,
      efficiency_percentage: 92,
      location: 'Building A, Floor 2'
    }
  });

  const qualityCenter = await prisma.workCenter.create({
    data: {
      name: 'Quality Control',
      description: 'Final inspection and testing',
      capacity_per_hour: 15,
      cost_per_hour: 55.00,
      efficiency_percentage: 98,
      location: 'Building B, Floor 1'
    }
  });

  // Create Shop Floor Operators
  const operator1 = await prisma.user.create({
    data: {
      email: 'operator1@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.shop_floor_operator,
      work_center_id: cuttingCenter.id
    }
  });

  const operator2 = await prisma.user.create({
    data: {
      email: 'operator2@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.shop_floor_operator,
      work_center_id: assemblyCenter.id
    }
  });

  const operator3 = await prisma.user.create({
    data: {
      email: 'operator3@manufacturing.com',
      password_hash: hashedPassword,
      role: UserRole.shop_floor_operator,
      work_center_id: qualityCenter.id
    }
  });

  // Create Stock Locations
  console.log('📦 Creating stock locations...');
  const warehouseLocation = await prisma.stockLocation.create({
    data: {
      name: 'Main Warehouse',
      location_type: 'inventory'
    }
  });

  const productionLocation = await prisma.stockLocation.create({
    data: {
      name: 'Production Floor',
      location_type: 'internal'
    }
  });

  const supplierLocation = await prisma.stockLocation.create({
    data: {
      name: 'Supplier Receiving',
      location_type: 'supplier'
    }
  });

  const customerLocation = await prisma.stockLocation.create({
    data: {
      name: 'Customer Shipping',
      location_type: 'customer'
    }
  });

  // Create Products
  console.log('📝 Creating products...');
  
  // Raw Materials
  const steelPlate = await prisma.product.create({
    data: {
      sku: 'RM-STEEL-001',
      name: 'Steel Plate 10mm',
      description: 'High-grade steel plate for manufacturing',
      unit_of_measure: 'kg',
      product_type: ProductType.raw_material,
      standard_cost: 2.50
    }
  });

  const screws = await prisma.product.create({
    data: {
      sku: 'RM-SCREW-001',
      name: 'M6x20 Screws',
      description: 'Stainless steel screws',
      unit_of_measure: 'pcs',
      product_type: ProductType.raw_material,
      standard_cost: 0.15
    }
  });

  const paint = await prisma.product.create({
    data: {
      sku: 'RM-PAINT-001',
      name: 'Industrial Paint - Blue',
      description: 'Anti-corrosion industrial paint',
      unit_of_measure: 'L',
      product_type: ProductType.raw_material,
      standard_cost: 12.00
    }
  });

  // Semi-Finished Products
  const plateAssembly = await prisma.product.create({
    data: {
      sku: 'SF-PLATE-ASM-001',
      name: 'Plate Assembly',
      description: 'Cut and prepared steel plates',
      unit_of_measure: 'pcs',
      product_type: ProductType.semi_finished,
      standard_cost: 15.75
    }
  });

  // Finished Products
  const finishedProduct = await prisma.product.create({
    data: {
      sku: 'FG-CHAIR-001',
      name: 'Industrial Chair',
      description: 'Heavy-duty industrial chair',
      unit_of_measure: 'pcs',
      product_type: ProductType.finished_good,
      standard_cost: 85.00
    }
  });

  // Create Operations
  console.log('⚙️ Creating operations...');
  const cuttingOp = await prisma.operation.create({
    data: {
      name: 'Steel Cutting',
      work_center_id: cuttingCenter.id,
      time_cycle_minutes: 30,
      setup_time_minutes: 15,
      teardown_time_minutes: 10
    }
  });

  const assemblyOp = await prisma.operation.create({
    data: {
      name: 'Chair Assembly',
      work_center_id: assemblyCenter.id,
      time_cycle_minutes: 45,
      setup_time_minutes: 20,
      teardown_time_minutes: 15
    }
  });

  const qualityOp = await prisma.operation.create({
    data: {
      name: 'Quality Inspection',
      work_center_id: qualityCenter.id,
      time_cycle_minutes: 15,
      setup_time_minutes: 5,
      teardown_time_minutes: 5
    }
  });

  // Create Bill of Materials
  console.log('📋 Creating BOMs...');
  
  // BOM for Plate Assembly (Semi-finished)
  const plateAssemblyBom = await prisma.billOfMaterials.create({
    data: {
      product_id: plateAssembly.id,
      version: '1.0',
      active: true,
      bom_lines: {
        create: [
          {
            component_product_id: steelPlate.id,
            quantity: 2.5,
            waste_percentage: 5.0,
            sequence: 1
          },
          {
            component_product_id: screws.id,
            quantity: 4,
            waste_percentage: 0,
            sequence: 2
          }
        ]
      }
    }
  });

  // BOM for Finished Chair
  const chairBom = await prisma.billOfMaterials.create({
    data: {
      product_id: finishedProduct.id,
      version: '1.0',
      active: true,
      bom_lines: {
        create: [
          {
            component_product_id: plateAssembly.id,
            quantity: 1,
            waste_percentage: 0,
            sequence: 1
          },
          {
            component_product_id: screws.id,
            quantity: 8,
            waste_percentage: 2.0,
            sequence: 2
          },
          {
            component_product_id: paint.id,
            quantity: 0.2,
            waste_percentage: 10.0,
            sequence: 3
          }
        ]
      }
    }
  });

  // Create Stock Quants (Initial Inventory)
  console.log('📊 Creating initial stock...');
  await prisma.stockQuant.createMany({
    data: [
      {
        product_id: steelPlate.id,
        location_id: warehouseLocation.id,
        quantity_available: 500.0,
        unit_cost: 2.50
      },
      {
        product_id: screws.id,
        location_id: warehouseLocation.id,
        quantity_available: 10000,
        unit_cost: 0.15
      },
      {
        product_id: paint.id,
        location_id: warehouseLocation.id,
        quantity_available: 100.0,
        unit_cost: 12.00
      },
      {
        product_id: plateAssembly.id,
        location_id: warehouseLocation.id,
        quantity_available: 50,
        unit_cost: 15.75
      }
    ]
  });

  // Create Sample Manufacturing Orders
  console.log('🏭 Creating manufacturing orders...');
  const manufacturingOrder1 = await prisma.manufacturingOrder.create({
    data: {
      product_id: finishedProduct.id,
      quantity_to_produce: 25,
      state: ManufacturingOrderState.confirmed,
      priority: 8,
      planned_start_date: new Date(),
      planned_end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      bom_id: chairBom.id,
      created_by: manager.id,
      progress_percentage: 15.0
    }
  });

  const manufacturingOrder2 = await prisma.manufacturingOrder.create({
    data: {
      product_id: plateAssembly.id,
      quantity_to_produce: 100,
      state: ManufacturingOrderState.in_progress,
      priority: 6,
      planned_start_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      actual_start_date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      planned_end_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      bom_id: plateAssemblyBom.id,
      created_by: manager.id,
      progress_percentage: 65.0
    }
  });

  // Create Work Orders
  console.log('⚙️ Creating work orders...');
  await prisma.workOrder.createMany({
    data: [
      {
        manufacturing_order_id: manufacturingOrder1.id,
        operation_id: cuttingOp.id,
        work_center_id: cuttingCenter.id,
        sequence: 1,
        state: WorkOrderState.done,
        assigned_operator_id: operator1.id,
        estimated_duration: 120,
        actual_duration: 115,
        actual_start: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        actual_end: new Date(Date.now() - 5 * 60 * 1000) // 5 minutes ago
      },
      {
        manufacturing_order_id: manufacturingOrder1.id,
        operation_id: assemblyOp.id,
        work_center_id: assemblyCenter.id,
        sequence: 2,
        state: WorkOrderState.in_progress,
        assigned_operator_id: operator2.id,
        estimated_duration: 180,
        actual_start: new Date(Date.now() - 30 * 60 * 1000) // 30 minutes ago
      },
      {
        manufacturing_order_id: manufacturingOrder1.id,
        operation_id: qualityOp.id,
        work_center_id: qualityCenter.id,
        sequence: 3,
        state: WorkOrderState.ready,
        estimated_duration: 60
      },
      {
        manufacturing_order_id: manufacturingOrder2.id,
        operation_id: cuttingOp.id,
        work_center_id: cuttingCenter.id,
        sequence: 1,
        state: WorkOrderState.in_progress,
        assigned_operator_id: operator1.id,
        estimated_duration: 300,
        actual_start: new Date(Date.now() - 45 * 60 * 1000) // 45 minutes ago
      }
    ]
  });

  // Create some time entries
  console.log('⏰ Creating time entries...');
  const workOrders = await prisma.workOrder.findMany({
    where: { actual_start: { not: null } }
  });

  for (const workOrder of workOrders) {
    if (workOrder.assigned_operator_id && workOrder.actual_start) {
      await prisma.timeEntry.create({
        data: {
          work_order_id: workOrder.id,
          operator_id: workOrder.assigned_operator_id,
          start_time: workOrder.actual_start,
          end_time: workOrder.actual_end,
          duration_minutes: workOrder.actual_duration,
          hourly_rate: 25.00,
          total_cost: workOrder.actual_duration ? (workOrder.actual_duration / 60) * 25.00 : null,
          notes: `Work completed on ${workOrder.sequence === 1 ? 'cutting' : 'assembly'} operation`
        }
      });
    }
  }

  // Create some stock moves (material consumption)
  console.log('📦 Creating stock movements...');
  await prisma.stockMove.createMany({
    data: [
      {
        product_id: steelPlate.id,
        quantity: -62.5, // Consumed: 25 chairs * 2.5kg per chair
        unit_cost: 2.50,
        location_from_id: warehouseLocation.id,
        location_to_id: productionLocation.id,
        manufacturing_order_id: manufacturingOrder1.id,
        move_type: 'consumption',
        state: 'done'
      },
      {
        product_id: screws.id,
        quantity: -204, // Consumed: 25 chairs * 8 screws + waste
        unit_cost: 0.15,
        location_from_id: warehouseLocation.id,
        location_to_id: productionLocation.id,
        manufacturing_order_id: manufacturingOrder1.id,
        move_type: 'consumption',
        state: 'done'
      }
    ]
  });

  console.log('✅ Database seeded successfully!');
  console.log(`
  📊 Seed Summary:
  - Users: 6 (1 admin, 1 manager, 1 inventory manager, 3 operators)
  - Work Centers: 3 (Cutting, Assembly, Quality Control)
  - Products: 5 (2 raw materials, 1 semi-finished, 1 finished, 1 paint)
  - BOMs: 2 (multi-level structure)
  - Manufacturing Orders: 2 (1 confirmed, 1 in-progress)
  - Work Orders: 4 (various states)
  - Stock Locations: 4
  - Initial Stock: Available for production
  
  🔐 Login Credentials (password: 'password123'):
  - Admin: admin@manufacturing.com
  - Manager: manager@manufacturing.com
  - Inventory: inventory@manufacturing.com
  - Operators: operator1@manufacturing.com, operator2@manufacturing.com, operator3@manufacturing.com
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });