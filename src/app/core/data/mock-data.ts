import { InventoryItem } from '../models/inventory.model';
import { TeamMember } from '../models/user.model';

const acme = { name: 'Acme Supply', leadTimeDays: 5 };
const globex = { name: 'Globex Trading', leadTimeDays: 12 };
const initech = { name: 'Initech Wholesale', leadTimeDays: 3 };

export const INVENTORY_SEED: readonly InventoryItem[] = [
  { id: 'itm-001', name: 'Wireless Mouse', sku: 'ELE-10001', category: 'Peripherals', stock: 42, suppliers: [acme] },
  { id: 'itm-002', name: 'USB-C Hub', sku: 'ELE-10002', category: 'Cables and accessories', stock: 8, suppliers: [acme, globex] },
  { id: 'itm-003', name: 'Mechanical Keyboard', sku: 'ELE-10003', category: 'Peripherals', stock: 0, suppliers: [globex] },
  { id: 'itm-004', name: 'Office Chair', sku: 'FUR-10001', category: 'Furniture', stock: 12, suppliers: [acme] },
  { id: 'itm-005', name: 'Office Desk', sku: 'FUR-10002', category: 'Furniture', stock: 6, suppliers: [acme] },
  { id: 'itm-006', name: 'Standing Desk', sku: 'FUR-10003', category: 'Furniture', stock: 3, suppliers: [globex] },
  { id: 'itm-007', name: 'ThinkPad Laptop', sku: 'COM-10001', category: 'Computers and storage', stock: 10, suppliers: [initech] },
  { id: 'itm-008', name: 'Solid State Drive', sku: 'COM-10002', category: 'Computers and storage', stock: 18, suppliers: [initech] },
  { id: 'itm-009', name: 'Hard Disk Drive', sku: 'COM-10003', category: 'Computers and storage', stock: 7, suppliers: [initech] },
  { id: 'itm-010', name: 'USB Flash Drive', sku: 'COM-10004', category: 'Computers and storage', stock: 35, suppliers: [acme] },
  { id: 'itm-011', name: 'Projector', sku: 'PER-10001', category: 'Peripherals', stock: 2, suppliers: [globex] },
  { id: 'itm-012', name: 'Monitor', sku: 'PER-10002', category: 'Peripherals', stock: 14, suppliers: [globex] },
  { id: 'itm-013', name: 'Headset with Microphone', sku: 'PER-10003', category: 'Peripherals', stock: 15, suppliers: [acme] },
  { id: 'itm-014', name: 'HDMI Cable', sku: 'CAB-10001', category: 'Cables and accessories', stock: 20, suppliers: [initech] },
  { id: 'itm-015', name: 'Ethernet Cable', sku: 'CAB-10002', category: 'Cables and accessories', stock: 25, suppliers: [initech] },
  { id: 'itm-016', name: 'USB-C Cable', sku: 'CAB-10003', category: 'Cables and accessories', stock: 30, suppliers: [initech] },
  { id: 'itm-017', name: 'Mousepad', sku: 'CAB-10004', category: 'Cables and accessories', stock: 20, suppliers: [acme] },
  { id: 'itm-018', name: 'Keycard Holder', sku: 'OFF-10001', category: 'Office supplies', stock: 40, suppliers: [acme] },
  { id: 'itm-019', name: 'A4 Paper Ream', sku: 'OFF-10002', category: 'Office supplies', stock: 9, suppliers: [initech] },
  { id: 'itm-020', name: 'Ballpoint Pens', sku: 'OFF-10003', category: 'Office supplies', stock: 50, suppliers: [acme] },
  { id: 'itm-021', name: 'Stapler', sku: 'OFF-10004', category: 'Office supplies', stock: 12, suppliers: [acme] },
  { id: 'itm-022', name: 'Printer', sku: 'PRT-10001', category: 'Printing', stock: 3, suppliers: [globex] },
  { id: 'itm-023', name: 'Printer Ink', sku: 'PRT-10002', category: 'Printing', stock: 8, suppliers: [globex] },
  { id: 'itm-024', name: 'Printer Toner', sku: 'PRT-10003', category: 'Printing', stock: 5, suppliers: [globex] },
];

export const TEAM_SEED: readonly TeamMember[] = [
  { id: 'usr-001', name: 'Amina Hassan', email: 'amina.hassan@shelfguard.test', role: 'Admin' },
  { id: 'usr-002', name: 'Ben Carter', email: 'ben.carter@shelfguard.test', role: 'Viewer' },
  { id: 'usr-003', name: 'Chloe Nguyen', email: 'chloe.nguyen@shelfguard.test', role: 'Viewer' },
  { id: 'usr-004', name: 'Diego Alvarez', email: 'diego.alvarez@shelfguard.test', role: 'Admin' },
  { id: 'usr-005', name: 'Eva Kowalski', email: 'eva.kowalski@shelfguard.test', role: 'Viewer' },
];
