import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('QuanLyPhongtro API (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  const mockPrisma = {
    onModuleInit: vi.fn(),
    onModuleDestroy: vi.fn(),
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    property: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    user: {
      findUnique: vi.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    jwtService = moduleFixture.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns ok status', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        service: 'quanlyphongtro-api',
      }),
    );
  });

  it('POST /api/v1/auth/login rejects short password via ValidationPipe', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ phone: '0900000001', password: '123' })
      .expect(400);
  });

  it('GET /api/v1/properties enforces JWT (401) and ADMIN/STAFF RolesGuard (403 vs 200)', async () => {
    await request(app.getHttpServer()).get('/api/v1/properties').expect(401);

    const tenantToken = await jwtService.signAsync({
      sub: 'u-tenant',
      phone: '0900000002',
      role: UserRole.TENANT,
    });
    await request(app.getHttpServer())
      .get('/api/v1/properties')
      .set('Authorization', `Bearer ${tenantToken}`)
      .expect(403);

    const adminToken = await jwtService.signAsync({
      sub: 'u-admin',
      phone: '0900000001',
      role: UserRole.ADMIN,
    });
    await request(app.getHttpServer())
      .get('/api/v1/properties')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect([]);
  });
});
