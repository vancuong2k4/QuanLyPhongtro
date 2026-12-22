import {
  InvoiceStatus,
  PrismaClient,
  RoomStatus,
  ServiceCalcType,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const tenantPasswordHash = await bcrypt.hash('Tenant@123', 10);

  const admin = await prisma.user.upsert({
    where: { phone: '0900000001' },
    update: {},
    create: {
      phone: '0900000001',
      email: 'admin@quanlyphongtro.vn',
      fullName: 'Chủ Trọ Quản Lý',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  const tenantUser = await prisma.user.upsert({
    where: { phone: '0900000002' },
    update: {},
    create: {
      phone: '0900000002',
      email: 'khachthue@quanlyphongtro.vn',
      fullName: 'Nguyễn Văn An',
      passwordHash: tenantPasswordHash,
      role: UserRole.TENANT,
    },
  });

  const propertyA = await prisma.property.upsert({
    where: { code: 'KHU-A' },
    update: {},
    create: {
      name: 'Khu trọ Bầu Trời - Bình Thạnh',
      code: 'KHU-A',
      address: '123 Đường D2, Phường 25, Bình Thạnh, TP.HCM',
      totalFloors: 4,
      billingDay: 1,
      dueDays: 5,
      bankBin: '970436',
      bankAccountNo: '0123456789',
      bankAccountName: 'CHU NHA TRO DEMO',
    },
  });

  await prisma.property.upsert({
    where: { code: 'KHU-B' },
    update: {},
    create: {
      name: 'Khu trọ Nắng Mai - Thủ Đức',
      code: 'KHU-B',
      address: '45 Hoàng Diệu 2, Linh Trung, Thủ Đức, TP.HCM',
      totalFloors: 3,
      billingDay: 5,
      dueDays: 5,
    },
  });

  const defaultServices = [
    {
      code: 'ELECT',
      name: 'Tiền điện',
      unit: 'kWh',
      calcType: ServiceCalcType.METER,
      unitPrice: 3500,
    },
    {
      code: 'WATER',
      name: 'Tiền nước',
      unit: 'm3',
      calcType: ServiceCalcType.METER,
      unitPrice: 18000,
    },
    {
      code: 'WIFI',
      name: 'Internet Wifi',
      unit: 'Phòng/tháng',
      calcType: ServiceCalcType.FIXED_ROOM,
      unitPrice: 100000,
    },
    {
      code: 'TRASH',
      name: 'Vệ sinh & Rác',
      unit: 'Người/tháng',
      calcType: ServiceCalcType.PER_PERSON,
      unitPrice: 30000,
    },
  ];

  for (const svc of defaultServices) {
    await prisma.serviceConfig.upsert({
      where: {
        propertyId_code: { propertyId: propertyA.id, code: svc.code },
      },
      update: {},
      create: {
        propertyId: propertyA.id,
        ...svc,
      },
    });
  }

  const room101 = await prisma.room.upsert({
    where: { propertyId_code: { propertyId: propertyA.id, code: 'P101' } },
    update: {},
    create: {
      propertyId: propertyA.id,
      code: 'P101',
      floor: 1,
      areaSqm: 25,
      baseRent: 3500000,
      maxOccupants: 2,
      status: RoomStatus.OCCUPIED,
      description: 'Phòng có ban công, máy lạnh Inverter',
    },
  });

  await prisma.room.upsert({
    where: { propertyId_code: { propertyId: propertyA.id, code: 'P102' } },
    update: {},
    create: {
      propertyId: propertyA.id,
      code: 'P102',
      floor: 1,
      areaSqm: 22,
      baseRent: 3200000,
      maxOccupants: 2,
      status: RoomStatus.AVAILABLE,
      description: 'Phòng mới sơn sửa, sạch sẽ',
    },
  });

  const tenant = await prisma.tenant.upsert({
    where: { phone: '0900000002' },
    update: {},
    create: {
      userId: tenantUser.id,
      fullName: 'Nguyễn Văn An',
      phone: '0900000002',
      idCardNumber: '079099001234',
      hometown: 'Đồng Nai',
      licensePlate: '59C1-123.45',
      tempResidenceStatus: true,
    },
  });

  const contract = await prisma.contract.upsert({
    where: { contractCode: 'HD-KHU-A-P101' },
    update: {},
    create: {
      roomId: room101.id,
      contractCode: 'HD-KHU-A-P101',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2027-01-01'),
      rentPrice: 3500000,
      depositAmount: 3500000,
      tenants: {
        create: {
          tenantId: tenant.id,
          isRepresentative: true,
        },
      },
    },
  });

  await prisma.invoice.upsert({
    where: {
      contractId_billingMonth: {
        contractId: contract.id,
        billingMonth: '2026-12',
      },
    },
    update: {},
    create: {
      contractId: contract.id,
      invoiceCode: 'INV-202612-P101',
      billingMonth: '2026-12',
      totalAmount: 4160000,
      paidAmount: 0,
      dueDate: new Date('2026-12-20'),
      status: InvoiceStatus.UNPAID,
      transferNote: 'P101 T12',
      publishedAt: new Date(),
      items: {
        create: [
          {
            itemName: 'Tiền phòng P101',
            quantity: 1,
            unitPrice: 3500000,
            totalPrice: 3500000,
          },
          {
            itemName: 'Tiền điện (120 kWh)',
            quantity: 120,
            unitPrice: 3500,
            totalPrice: 420000,
          },
          {
            itemName: 'Tiền nước (6 m3)',
            quantity: 6,
            unitPrice: 18000,
            totalPrice: 108000,
          },
          {
            itemName: 'Internet Wifi',
            quantity: 1,
            unitPrice: 100000,
            totalPrice: 100000,
          },
          {
            itemName: 'Vệ sinh & Rác',
            quantity: 1,
            unitPrice: 32000,
            totalPrice: 32000,
          },
        ],
      },
    },
  });

  console.log('Seed completed:', { admin: admin.phone, tenant: tenantUser.phone });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
