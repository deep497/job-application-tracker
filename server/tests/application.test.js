import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import app from '../app.js';

const Application = mongoose.model('Application');

const timezone = 'America/Los_Angeles';
const validApplication = {
  company: 'Acme Inc',
  role: 'Software Engineer',
  status: 'Applied',
  appliedDate: '2020-05-15',
};

let mongoServer;

describe('Application API', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }, 300000);

  beforeEach(async () => {
    await Application.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('creates an application and applies the default status', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({ ...validApplication, status: undefined });

    expect(response.status).toBe(201);
    expect(response.body.company).toBe('Acme Inc');
    expect(response.body.status).toBe('Applied');
    expect(response.body.appliedDate).toBe('2020-05-15');
  });

  it('rejects missing required fields with validation details', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({ appliedDate: '2020-05-15' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(response.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['company', 'role'])
    );
  });

  it('rejects an invalid status', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({ ...validApplication, status: 'Pending' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'status' })])
    );
  });

  it('rejects a date in the client timezone future', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({ ...validApplication, appliedDate: '2999-01-01' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'appliedDate' })])
    );
  });

  it('lists applications with both status filter and escaped company/role search', async () => {
    await Application.create([
      { ...validApplication, company: 'Acme (North)', role: 'Designer' },
      { ...validApplication, company: 'Other Co', role: 'Acme (North) Engineer', status: 'Offer' },
      { ...validApplication, company: 'Acme South', role: 'Developer' },
    ]);

    const response = await request(app)
      .get('/api/applications')
      .query({ status: 'Applied', search: 'Acme (North)' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].company).toBe('Acme (North)');
  });

  it('returns counts for every status', async () => {
    await Application.create([
      { ...validApplication, status: 'Applied' },
      { ...validApplication, status: 'Applied', company: 'Second Co' },
      { ...validApplication, status: 'Interview', company: 'Third Co' },
    ]);

    const response = await request(app).get('/api/applications/stats');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      Applied: 2,
      Interview: 1,
      Offer: 0,
      Rejected: 0,
    });
  });

  it('runs validators when updating application fields', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app)
      .put(`/api/applications/${application.id}`)
      .set('X-Client-Timezone', timezone)
      .send({ status: 'Pending' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'status' })])
    );
    const unchanged = await Application.findById(application.id);
    expect(unchanged.status).toBe('Applied');
  });

  it('rejects a malformed application id with 400', async () => {
    const response = await request(app).get('/api/applications/not-an-id');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      message: 'Invalid application id',
      errors: [
        {
          field: 'id',
          message: 'Id must be a 24-character hexadecimal value',
        },
      ],
    });
  });

  it('returns 404 for an unknown valid id', async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    const response = await request(app).get(`/api/applications/${unknownId}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Application not found', errors: null });
  });

  it('deletes an application', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app).delete(`/api/applications/${application.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Application deleted' });
    await expect(Application.findById(application.id)).resolves.toBeNull();
  });
});
