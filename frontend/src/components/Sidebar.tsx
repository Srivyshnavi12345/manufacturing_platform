import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Wrench, 
  List, 
  Warehouse, 
  BarChart3, 
  Settings,
  FileText
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: string[];
}

const navigationItems: NavItem[] = [
  {
    name: 'Add User',
    href: '/signup',
    icon: FileText,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner', 'operator', 'inventory_manager']
  },
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner', 'operator', 'inventory_manager']
  },
  {
    name: 'Manufacturing Orders',
    href: '/manufacturing-orders',
    icon: Package,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner']
  },
  {
    name: 'Work Orders',
    href: '/work-orders',
    icon: Wrench,
    roles: ['manufacturing_manager', 'production_planner', 'operator']
  },
  {
    name: 'Work Centers',
    href: '/work-centers',
    icon: Settings,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner']
  },
  {
    name: 'Bill of Materials',
    href: '/bom',
    icon: List,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner']
  },
  {
    name: 'Stock Ledger',
    href: '/stock-ledger',
    icon: Warehouse,
    roles: ['business_owner', 'inventory_manager', 'manufacturing_manager']
  },
  {
    name: 'Reports',
    href: '/reports',
    icon: BarChart3,
    roles: ['business_owner', 'manufacturing_manager']
  },
  {
    name: 'Profile',
    href: '/profile',
    icon: FileText,
    roles: ['business_owner', 'manufacturing_manager', 'production_planner', 'operator', 'inventory_manager']
  }
];

export const Sidebar: React.FC = () => {
  const { user } = useAuthStore();

  const filteredNavItems = navigationItems.filter(item => 
    user?.userType && item.roles.includes(user.userType)
  );

  return (
    <aside className="w-64 bg-card border-r border-border h-[calc(100vh-4rem)] overflow-y-auto">
      <nav className="p-4 space-y-2">
        {filteredNavItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};