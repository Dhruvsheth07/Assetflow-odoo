import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { User } from './models/User';
import { Department } from './models/Department';
import { AssetCategory } from './models/AssetCategory';
import { Asset } from './models/Asset';
import { Allocation } from './models/Allocation';
import { Booking } from './models/Booking';
import { MaintenanceRequest } from './models/MaintenanceRequest';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/assetflow';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    AssetCategory.deleteMany({}),
    Asset.deleteMany({}),
    Allocation.deleteMany({}),
    Booking.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  // ────────── Departments ──────────
  const [engineering, hr, operations, sales] = await Department.create([
    { name: 'Engineering', status: 'Active' },
    { name: 'Human Resources', status: 'Active' },
    { name: 'Operations', status: 'Active' },
    { name: 'Sales', status: 'Active' },
  ]);
  console.log('🏢 Departments created');

  // ────────── Users ──────────
  const adminUser = await User.create({
    name: 'Alex Admin',
    email: 'admin@assetflow.com',
    password: 'password123',
    role: 'Admin',
    department: engineering._id,
    status: 'Active',
  });

  const assetManager = await User.create({
    name: 'Morgan Manager',
    email: 'manager@assetflow.com',
    password: 'password123',
    role: 'AssetManager',
    department: operations._id,
    status: 'Active',
  });

  const deptHead1 = await User.create({
    name: 'Dana Head',
    email: 'depthead@assetflow.com',
    password: 'password123',
    role: 'DepartmentHead',
    department: engineering._id,
    status: 'Active',
  });

  const deptHead2 = await User.create({
    name: 'Riley Head',
    email: 'depthead2@assetflow.com',
    password: 'password123',
    role: 'DepartmentHead',
    department: hr._id,
    status: 'Active',
  });

  const employee1 = await User.create({
    name: 'Sam Employee',
    email: 'sam@assetflow.com',
    password: 'password123',
    role: 'Employee',
    department: engineering._id,
    status: 'Active',
  });

  const employee2 = await User.create({
    name: 'Jordan Employee',
    email: 'jordan@assetflow.com',
    password: 'password123',
    role: 'Employee',
    department: hr._id,
    status: 'Active',
  });

  const employee3 = await User.create({
    name: 'Taylor Employee',
    email: 'taylor@assetflow.com',
    password: 'password123',
    role: 'Employee',
    department: sales._id,
    status: 'Active',
  });

  const employee4 = await User.create({
    name: 'Casey Employee',
    email: 'casey@assetflow.com',
    password: 'password123',
    role: 'Employee',
    department: operations._id,
    status: 'Active',
  });

  console.log('👥 Users created');

  // Assign department heads
  await Department.findByIdAndUpdate(engineering._id, { head: deptHead1._id });
  await Department.findByIdAndUpdate(hr._id, { head: deptHead2._id });

  // ────────── Asset Categories ──────────
  const [electronics, furniture, vehicles, meetingRooms, itEquipment] =
    await AssetCategory.create([
      {
        name: 'Electronics',
        customFields: [
          { key: 'warrantyPeriod', label: 'Warranty Period (months)', type: 'number' },
          { key: 'brand', label: 'Brand', type: 'text' },
        ],
      },
      { name: 'Furniture', customFields: [] },
      {
        name: 'Vehicles',
        customFields: [
          { key: 'licensePlate', label: 'License Plate', type: 'text' },
          { key: 'mileage', label: 'Current Mileage (km)', type: 'number' },
        ],
      },
      {
        name: 'Meeting Rooms',
        customFields: [{ key: 'capacity', label: 'Capacity (persons)', type: 'number' }],
      },
      {
        name: 'IT Equipment',
        customFields: [
          { key: 'model', label: 'Model', type: 'text' },
          { key: 'os', label: 'Operating System', type: 'text' },
        ],
      },
    ]);
  console.log('📦 Asset categories created');

  // ────────── Assets ──────────
  const assetData = [
    // Laptops
    { name: 'MacBook Pro 16"', category: itEquipment._id, serialNumber: 'MBP2024-001', acquisitionCost: 2499, condition: 'New', location: 'Engineering Floor', isBookable: false, customFieldValues: { model: 'MacBook Pro M3', os: 'macOS Sonoma' } },
    { name: 'Dell XPS 15', category: itEquipment._id, serialNumber: 'DXPS-002', acquisitionCost: 1899, condition: 'Good', location: 'HR Office', isBookable: false, customFieldValues: { model: 'XPS 15 9530', os: 'Windows 11' } },
    { name: 'ThinkPad X1 Carbon', category: itEquipment._id, serialNumber: 'TPX1-003', acquisitionCost: 1699, condition: 'Good', location: 'Operations Room', isBookable: false, customFieldValues: { model: 'X1 Carbon Gen 11', os: 'Windows 11' } },
    { name: 'HP EliteBook 840', category: itEquipment._id, serialNumber: 'HPEB-004', acquisitionCost: 1299, condition: 'Fair', location: 'Sales Floor', isBookable: false, customFieldValues: { model: 'EliteBook 840 G9', os: 'Windows 11' } },
    { name: 'MacBook Air M2', category: itEquipment._id, serialNumber: 'MBA-005', acquisitionCost: 1199, condition: 'New', location: 'Engineering Floor', isBookable: false, customFieldValues: { model: 'MacBook Air M2', os: 'macOS Sonoma' } },
    // Electronics
    { name: 'iPhone 15 Pro', category: electronics._id, serialNumber: 'IP15-006', acquisitionCost: 999, condition: 'New', location: 'IT Storage', isBookable: false, customFieldValues: { warrantyPeriod: 12, brand: 'Apple' } },
    { name: '4K Monitor - Samsung', category: electronics._id, serialNumber: 'SAM4K-007', acquisitionCost: 599, condition: 'Good', location: 'Engineering Floor', isBookable: false, customFieldValues: { warrantyPeriod: 24, brand: 'Samsung' } },
    { name: 'iPad Pro 12.9"', category: electronics._id, serialNumber: 'IPAD-008', acquisitionCost: 1099, condition: 'Good', location: 'Sales Floor', isBookable: false, customFieldValues: { warrantyPeriod: 12, brand: 'Apple' } },
    // Meeting Rooms (Bookable)
    { name: 'Conference Room A', category: meetingRooms._id, serialNumber: 'ROOM-A', acquisitionCost: 0, condition: 'Good', location: '3rd Floor', isBookable: true, customFieldValues: { capacity: 20 } },
    { name: 'Conference Room B', category: meetingRooms._id, serialNumber: 'ROOM-B', acquisitionCost: 0, condition: 'Good', location: '2nd Floor', isBookable: true, customFieldValues: { capacity: 10 } },
    { name: 'Board Room', category: meetingRooms._id, serialNumber: 'BOARD-1', acquisitionCost: 0, condition: 'Good', location: '5th Floor', isBookable: true, customFieldValues: { capacity: 30 } },
    // Vehicles
    { name: 'Toyota Camry 2023', category: vehicles._id, serialNumber: 'VIN-TOY-001', acquisitionCost: 28000, condition: 'Good', location: 'Parking Lot B', isBookable: true, customFieldValues: { licensePlate: 'MH01AB1234', mileage: 15000 } },
    { name: 'Ford Transit Van', category: vehicles._id, serialNumber: 'VIN-FRD-002', acquisitionCost: 42000, condition: 'Good', location: 'Parking Lot A', isBookable: true, customFieldValues: { licensePlate: 'MH01CD5678', mileage: 32000 } },
    // Furniture
    { name: 'Ergonomic Chair - Herman Miller', category: furniture._id, serialNumber: 'HM-CHAIR-001', acquisitionCost: 1200, condition: 'Good', location: 'Engineering Floor', isBookable: false },
    { name: 'Standing Desk', category: furniture._id, serialNumber: 'SD-001', acquisitionCost: 800, condition: 'New', location: 'Engineering Floor', isBookable: false },
    { name: 'Storage Cabinet', category: furniture._id, serialNumber: 'SC-001', acquisitionCost: 350, condition: 'Good', location: 'HR Office', isBookable: false },
    // Extra IT
    { name: 'Cisco IP Phone', category: electronics._id, serialNumber: 'CISCO-001', acquisitionCost: 299, condition: 'Good', location: 'Reception', isBookable: false, customFieldValues: { warrantyPeriod: 12, brand: 'Cisco' } },
    { name: 'Projector - Epson', category: electronics._id, serialNumber: 'PROJ-001', acquisitionCost: 799, condition: 'Good', location: 'Conference Room A', isBookable: false, customFieldValues: { warrantyPeriod: 12, brand: 'Epson' } },
    { name: 'Wireless Keyboard + Mouse', category: electronics._id, serialNumber: 'KBM-001', acquisitionCost: 149, condition: 'Good', location: 'IT Storage', isBookable: false, customFieldValues: { warrantyPeriod: 12, brand: 'Logitech' } },
    { name: 'Network Switch 48-Port', category: electronics._id, serialNumber: 'NSW-001', acquisitionCost: 899, condition: 'Good', location: 'Server Room', isBookable: false, customFieldValues: { warrantyPeriod: 36, brand: 'Cisco' } },
  ];

  let tagNum = 1;
  const createdAssets = [];
  for (const a of assetData) {
    const asset = await Asset.create({
      ...a,
      acquisitionDate: new Date('2023-01-15'),
      assetTag: `AF-${String(tagNum).padStart(4, '0')}`,
      status: 'Available',
    });
    createdAssets.push(asset);
    tagNum++;
  }
  console.log(`✅ ${createdAssets.length} assets created`);

  // ────────── Allocations ──────────
  const laptop1 = createdAssets[0]; // MacBook Pro
  const laptop2 = createdAssets[1]; // Dell XPS
  const laptop3 = createdAssets[2]; // ThinkPad
  const iphone = createdAssets[5];  // iPhone 15 Pro

  // Active allocations
  await Allocation.create({
    asset: laptop1._id,
    allocatedTo: employee1._id,
    allocatedToType: 'User',
    allocatedBy: assetManager._id,
    allocatedDate: new Date('2024-01-10'),
    expectedReturnDate: new Date('2025-12-31'),
    status: 'Active',
    conditionNotes: 'Allocated for primary development work',
  });
  await Asset.findByIdAndUpdate(laptop1._id, { status: 'Allocated', currentHolder: employee1._id });

  await Allocation.create({
    asset: laptop2._id,
    allocatedTo: employee2._id,
    allocatedToType: 'User',
    allocatedBy: assetManager._id,
    allocatedDate: new Date('2024-02-01'),
    expectedReturnDate: new Date('2025-12-31'),
    status: 'Active',
  });
  await Asset.findByIdAndUpdate(laptop2._id, { status: 'Allocated', currentHolder: employee2._id });

  await Allocation.create({
    asset: laptop3._id,
    allocatedTo: deptHead1._id,
    allocatedToType: 'User',
    allocatedBy: adminUser._id,
    allocatedDate: new Date('2024-03-01'),
    status: 'Active',
  });
  await Asset.findByIdAndUpdate(laptop3._id, { status: 'Allocated', currentHolder: deptHead1._id });

  // Overdue allocation (past expected return)
  await Allocation.create({
    asset: iphone._id,
    allocatedTo: employee3._id,
    allocatedToType: 'User',
    allocatedBy: assetManager._id,
    allocatedDate: new Date('2023-06-01'),
    expectedReturnDate: new Date('2023-12-31'), // already past
    status: 'Overdue',
  });
  await Asset.findByIdAndUpdate(iphone._id, { status: 'Allocated', currentHolder: employee3._id });

  // Returned allocation (history)
  await Allocation.create({
    asset: createdAssets[3]._id, // HP EliteBook
    allocatedTo: employee4._id,
    allocatedToType: 'User',
    allocatedBy: assetManager._id,
    allocatedDate: new Date('2023-01-01'),
    expectedReturnDate: new Date('2023-06-30'),
    actualReturnDate: new Date('2023-06-28'),
    conditionOnReturn: 'Good',
    status: 'Returned',
  });

  console.log('📋 Allocations created');

  // ────────── Bookings ──────────
  const roomA = createdAssets[8];  // Conference Room A
  const roomB = createdAssets[9];  // Conference Room B

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);

  await Booking.create([
    {
      asset: roomA._id,
      bookedBy: employee1._id,
      startTime: new Date(tomorrow.setHours(9, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(11, 0, 0, 0)),
      purpose: 'Sprint Planning',
      status: 'Upcoming',
    },
    {
      asset: roomA._id,
      bookedBy: deptHead1._id,
      startTime: new Date(tomorrow.setHours(14, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(16, 0, 0, 0)),
      purpose: 'Team Review',
      status: 'Upcoming',
    },
    {
      asset: roomB._id,
      bookedBy: employee2._id,
      startTime: new Date(nextWeek.setHours(10, 0, 0, 0)),
      endTime: new Date(nextWeek.setHours(11, 30, 0, 0)),
      purpose: 'HR Interview',
      status: 'Upcoming',
    },
  ]);
  console.log('📅 Bookings created');

  // ────────── Maintenance Requests ──────────
  const monitor = createdAssets[6]; // Samsung Monitor
  const projector = createdAssets[17]; // Epson Projector

  await MaintenanceRequest.create([
    {
      asset: monitor._id,
      raisedBy: employee1._id,
      issueDescription: 'Screen flickering intermittently, especially in the lower-left quadrant',
      priority: 'High',
      status: 'Approved',
      approvedBy: assetManager._id,
    },
    {
      asset: projector._id,
      raisedBy: deptHead1._id,
      issueDescription: 'Projector bulb is dim and losing brightness, needs replacement',
      priority: 'Medium',
      status: 'Pending',
    },
    {
      asset: createdAssets[0]._id, // MacBook Pro — resolved example
      raisedBy: employee1._id,
      issueDescription: 'Battery not charging consistently',
      priority: 'High',
      status: 'Resolved',
      approvedBy: assetManager._id,
      technicianAssigned: 'John Tech',
      resolutionNotes: 'Battery replaced under warranty',
      resolvedAt: new Date('2024-01-20'),
    },
  ]);

  // Update monitor to UnderMaintenance (because approved)
  await Asset.findByIdAndUpdate(monitor._id, { status: 'UnderMaintenance' });

  console.log('🔧 Maintenance requests created');

  console.log('\n✅ Seed complete! Demo credentials:');
  console.log('──────────────────────────────────────');
  console.log('👑 Admin:         admin@assetflow.com     / password123');
  console.log('🔑 Asset Manager: manager@assetflow.com   / password123');
  console.log('🏢 Dept Head 1:   depthead@assetflow.com  / password123');
  console.log('🏢 Dept Head 2:   depthead2@assetflow.com / password123');
  console.log('👤 Employee 1:    sam@assetflow.com        / password123');
  console.log('👤 Employee 2:    jordan@assetflow.com     / password123');
  console.log('👤 Employee 3:    taylor@assetflow.com     / password123');
  console.log('👤 Employee 4:    casey@assetflow.com      / password123');
  console.log('──────────────────────────────────────\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
