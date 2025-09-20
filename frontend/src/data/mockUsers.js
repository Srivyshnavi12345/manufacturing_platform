export const mockUsers = [
  {
    id: 1,
    username: 'ravi_manager',
    email: 'ravi@company.com',
    password: 'password123',
    full_name: 'Ravi Kumar',
    user_type: 'manufacturing_manager',
    role_display: 'Manufacturing Manager'
  },
  {
    id: 2,
    username: 'ajay_worker',
    email: 'ajay@company.com',
    password: 'password123',
    full_name: 'Ajay Singh',
    user_type: 'worker',
    role_display: 'Production Worker'
  },
  {
    id: 3,
    username: 'suma_inventory',
    email: 'suma@company.com',
    password: 'password123',
    full_name: 'Suma Patel',
    user_type: 'inventory_manager',
    role_display: 'Inventory Manager'
  },
  {
    id: 4,
    username: 'kavya_business',
    email: 'kavya@company.com',
    password: 'password123',
    full_name: 'Kavya Sharma',
    user_type: 'business_manager',
    role_display: 'Business Manager'
  }
];

export const otpStorage = {};

export const roleBasedNavigation = {
  manufacturing_manager: {
    name: 'Manufacturing Manager',
    homeRoute: '/manufacturing-dashboard'
  },
  worker: {
    name: 'Production Worker',
    homeRoute: '/worker-dashboard'
  },
  inventory_manager: {
    name: 'Inventory Manager',
    homeRoute: '/inventory-dashboard'
  },
  business_manager: {
    name: 'Business Manager',
    homeRoute: '/business-dashboard'
  }
};
