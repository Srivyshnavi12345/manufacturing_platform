import { PrismaClient } from '@prisma/client';
import { 
  ManufacturingCache,
  manufacturingLogger,
  MaterialRequirement,
  BomExplosionResult
} from '@manufacturing-system/shared';

const prisma = new PrismaClient();
const cache = new ManufacturingCache('bom-explosion-service');

export class BomExplosionService {
  /**
   * Explode BOM recursively to calculate all material requirements
   * Handles multi-level BOMs with waste percentage calculations
   */
  async explodeBom(bomId: string, quantity: number): Promise<BomExplosionResult> {
    try {
      // Check cache first
      const cached = await cache.getBomExplosion(bomId, quantity);
      if (cached) {
        manufacturingLogger.info('BOM explosion retrieved from cache', { 
          bomId, 
          quantity 
        });
        return cached;
      }

      // Get BOM with all lines and component products
      const bom = await prisma.billOfMaterials.findUnique({
        where: { id: bomId },
        include: {
          product: true,
          bom_lines: {
            include: {
              component_product: {
                include: {
                  bill_of_materials: {
                    where: { active: true },
                    include: {
                      bom_lines: {
                        include: {
                          component_product: true
                        }
                      }
                    },
                    orderBy: { created_at: 'desc' },
                    take: 1
                  }
                }
              }
            },
            orderBy: { sequence: 'asc' }
          }
        }
      });

      if (!bom) {
        throw new Error(`BOM not found: ${bomId}`);
      }

      if (!bom.active) {
        throw new Error(`BOM is inactive: ${bomId}`);
      }

      const materialRequirements: MaterialRequirement[] = [];
      const processedComponents = new Set<string>();
      
      // Recursive function to process BOM lines
      const processComponents = async (
        bomLines: any[], 
        parentQuantity: number,
        level: number = 0
      ) => {
        for (const bomLine of bomLines) {
          const component = bomLine.component_product;
          const requiredQuantity = Number(bomLine.quantity) * parentQuantity;
          const wasteQuantity = requiredQuantity * (Number(bomLine.waste_percentage) / 100);
          const totalQuantity = requiredQuantity + wasteQuantity;

          // Check if component has its own BOM (multi-level)
          const componentBom = component.bill_of_materials?.[0];
          
          if (componentBom && level < 10) { // Prevent infinite recursion
            // Recursive call for sub-assemblies
            manufacturingLogger.debug('Processing sub-assembly BOM', {
              componentId: component.id,
              componentName: component.name,
              requiredQuantity: totalQuantity,
              level
            });

            await processComponents(componentBom.bom_lines, totalQuantity, level + 1);
          } else {
            // Leaf component - add to material requirements
            const existingIndex = materialRequirements.findIndex(
              req => req.product_id === component.id
            );

            if (existingIndex >= 0) {
              // Accumulate quantities for the same component
              materialRequirements[existingIndex].required_quantity += totalQuantity;
              materialRequirements[existingIndex].total_cost = 
                materialRequirements[existingIndex].required_quantity * 
                materialRequirements[existingIndex].unit_cost;
            } else {
              // Get current stock availability
              const stockQuant = await prisma.stockQuant.findFirst({
                where: {
                  product_id: component.id,
                  location: {
                    location_type: 'inventory'
                  }
                }
              });

              const availableQuantity = stockQuant ? Number(stockQuant.quantity_available) : 0;
              const unitCost = Number(component.standard_cost);

              materialRequirements.push({
                product_id: component.id,
                product_name: component.name,
                required_quantity: totalQuantity,
                available_quantity: availableQuantity,
                unit_cost: unitCost,
                total_cost: totalQuantity * unitCost
              });
            }

            processedComponents.add(component.id);
          }
        }
      };

      // Start BOM explosion
      await processComponents(bom.bom_lines, quantity);

      // Calculate totals
      const totalMaterialCost = materialRequirements.reduce(
        (sum, req) => sum + req.total_cost, 0
      );

      // Estimate labor cost based on operations
      const estimatedLaborCost = await this.estimateLaborCost(bomId, quantity);

      const result: BomExplosionResult = {
        material_requirements: materialRequirements,
        total_material_cost: totalMaterialCost,
        estimated_labor_cost: estimatedLaborCost,
        total_estimated_cost: totalMaterialCost + estimatedLaborCost
      };

      // Cache the result
      await cache.cacheBomExplosion(bomId, quantity, result);

      manufacturingLogger.info('BOM explosion completed', {
        bomId,
        quantity,
        componentsCount: materialRequirements.length,
        totalMaterialCost,
        estimatedLaborCost,
        totalCost: result.total_estimated_cost
      });

      return result;

    } catch (error) {
      manufacturingLogger.error('BOM explosion failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        bomId,
        quantity
      });
      throw error;
    }
  }

  /**
   * Estimate labor cost based on routing operations
   */
  private async estimateLaborCost(bomId: string, quantity: number): Promise<number> {
    try {
      // Get the product for this BOM to find its operations/routing
      const bom = await prisma.billOfMaterials.findUnique({
        where: { id: bomId },
        include: {
          product: true
        }
      });

      if (!bom) {
        return 0;
      }

      // For this simplified version, we'll use a basic estimation
      // In a full ERP system, this would be based on routing and work center costs
      const operations = await prisma.operation.findMany({
        include: {
          work_center: true
        },
        take: 5 // Limit to reasonable number for estimation
      });

      let totalLaborCost = 0;

      for (const operation of operations) {
        const operationTimeMinutes = operation.time_cycle_minutes + 
                                   operation.setup_time_minutes + 
                                   operation.teardown_time_minutes;
        
        const operationTimeHours = operationTimeMinutes / 60;
        const costPerHour = Number(operation.work_center.cost_per_hour);
        const efficiency = Number(operation.work_center.efficiency_percentage) / 100;
        
        const adjustedTime = operationTimeHours / efficiency;
        const operationCost = adjustedTime * costPerHour * quantity;
        
        totalLaborCost += operationCost;
      }

      return totalLaborCost;

    } catch (error) {
      manufacturingLogger.error('Labor cost estimation failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        bomId,
        quantity
      });
      return 0; // Return 0 if estimation fails
    }
  }

  /**
   * Check material availability for production
   */
  async checkMaterialAvailability(bomId: string, quantity: number): Promise<{
    available: boolean;
    shortages: MaterialRequirement[];
    availabilityPercentage: number;
  }> {
    try {
      const explosion = await this.explodeBom(bomId, quantity);
      const shortages: MaterialRequirement[] = [];

      for (const requirement of explosion.material_requirements) {
        if (requirement.available_quantity < requirement.required_quantity) {
          shortages.push({
            ...requirement,
            required_quantity: requirement.required_quantity - requirement.available_quantity
          });
        }
      }

      const totalRequired = explosion.material_requirements.length;
      const availableCount = totalRequired - shortages.length;
      const availabilityPercentage = totalRequired > 0 ? (availableCount / totalRequired) * 100 : 100;

      return {
        available: shortages.length === 0,
        shortages,
        availabilityPercentage
      };

    } catch (error) {
      manufacturingLogger.error('Material availability check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        bomId,
        quantity
      });

      throw error;
    }
  }

  /**
   * Validate BOM structure for circular dependencies
   */
  async validateBomStructure(bomId: string): Promise<{
    valid: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const checkCircularDependency = async (currentBomId: string): Promise<boolean> => {
      if (recursionStack.has(currentBomId)) {
        issues.push(`Circular dependency detected involving BOM: ${currentBomId}`);
        return false;
      }

      if (visited.has(currentBomId)) {
        return true;
      }

      visited.add(currentBomId);
      recursionStack.add(currentBomId);

      const bom = await prisma.billOfMaterials.findUnique({
        where: { id: currentBomId },
        include: {
          bom_lines: {
            include: {
              component_product: {
                include: {
                  bill_of_materials: {
                    where: { active: true }
                  }
                }
              }
            }
          }
        }
      });

      if (bom) {
        for (const line of bom.bom_lines) {
          const componentBoms = line.component_product.bill_of_materials;
          for (const componentBom of componentBoms) {
            if (!await checkCircularDependency(componentBom.id)) {
              return false;
            }
          }
        }
      }

      recursionStack.delete(currentBomId);
      return true;
    };

    const isValid = await checkCircularDependency(bomId);

    return {
      valid: isValid && issues.length === 0,
      issues
    };
  }
}