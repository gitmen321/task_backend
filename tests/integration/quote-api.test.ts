import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/db/prisma';

if (!process.env.DATABASE_URL?.includes('quote_request_test')) {
  throw new Error('Tests must use the quote_request_test database.');
}

const password = 'TestPassword123!';

async function registerAndGetToken(email: string): Promise<string> {
  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({ email, password });

  expect(response.status).toBe(201);
  return response.body.accessToken as string;
}

describe('Request and quote API', () => {
  beforeEach(async () => {
    await prisma.quote.deleteMany();
    await prisma.quoteRequest.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers and logs in a user', async () => {
    const email = 'auth@example.test';

    const registration = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password });

    expect(registration.status).toBe(201);
    expect(registration.body.accessToken).toEqual(expect.any(String));

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });

    expect(login.status).toBe(200);
    expect(login.body.accessToken).toEqual(expect.any(String));
  });

  it('rejects request access without a token', async () => {
    const response = await request(app).get('/api/v1/requests');

    expect(response.status).toBe(401);
  });

  it('validates requests, filters by category, and counts quotes', async () => {
    const ownerToken = await registerAndGetToken('owner@example.test');

    const invalidRequest = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Kitchen renovation',
        category: 'home improvement',
        budgetAed: -1,
        city: 'Dubai',
      });

    expect(invalidRequest.status).toBe(400);

    const createdRequest = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Kitchen renovation',
        category: 'home improvement',
        budgetAed: 4500,
        city: 'Dubai',
      });

    expect(createdRequest.status).toBe(201);
    expect(createdRequest.body.data.quoteCount).toBe(0);

    const requestId = createdRequest.body.data.id as string;

    const ownQuote = await request(app)
      .post(`/api/v1/requests/${requestId}/quotes`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ amountAed: 4200, message: 'Includes installation.' });

    expect(ownQuote.status).toBe(403);

    const supplierToken = await registerAndGetToken('supplier@example.test');

    const quote = await request(app)
      .post(`/api/v1/requests/${requestId}/quotes`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({ amountAed: 4200, message: 'Includes installation.' });

    expect(quote.status).toBe(201);

    const duplicateQuote = await request(app)
      .post(`/api/v1/requests/${requestId}/quotes`)
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({ amountAed: 4100 });

    expect(duplicateQuote.status).toBe(409);

    const list = await request(app)
      .get('/api/v1/requests')
      .query({ category: 'home improvement', limit: 20 })
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(list.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].quoteCount).toBe(1);
  });

  it('paginates with a cursor without repeating requests', async () => {
    const token = await registerAndGetToken('pagination@example.test');

    for (const title of ['First request', 'Second request', 'Third request']) {
      const response = await request(app)
        .post('/api/v1/requests')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title,
          category: 'home improvement',
          budgetAed: 1000,
          city: 'Dubai',
        });

      expect(response.status).toBe(201);
    }

    const firstPage = await request(app)
      .get('/api/v1/requests')
      .query({ limit: 2 })
      .set('Authorization', `Bearer ${token}`);

    expect(firstPage.body.items).toHaveLength(2);
    expect(firstPage.body.pagination.hasMore).toBe(true);

    const secondPage = await request(app)
      .get('/api/v1/requests')
      .query({
        limit: 2,
        cursor: firstPage.body.pagination.nextCursor,
      })
      .set('Authorization', `Bearer ${token}`);

    expect(secondPage.body.items).toHaveLength(1);
    expect(secondPage.body.pagination.hasMore).toBe(false);

    const firstPageIds = firstPage.body.items.map(
      (item: { id: string }) => item.id,
    );

    expect(firstPageIds).not.toContain(secondPage.body.items[0].id);
  });
});