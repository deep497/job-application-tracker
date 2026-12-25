import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import app from '../app.js';
import errorHandler from '../src/middleware/errorHandler.js';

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
      .send({
        ...validApplication,
        company: '  Acme Inc  ',
        status: undefined,
      });

    expect(response.status).toBe(201);
    expect(response.body.company).toBe('Acme Inc');
    expect(response.body.status).toBe('Applied');
    expect(response.body.appliedDate).toBe('2020-05-15');
  });

  it('accepts today in the timezone sent by the client', async () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const today = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    const localDate = `${today.year}-${today.month}-${today.day}`;

    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({ ...validApplication, appliedDate: localDate });

    expect(response.status).toBe(201);
    expect(response.body.appliedDate).toBe(localDate);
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

  it('rejects fields outside their length and URL constraints', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('X-Client-Timezone', timezone)
      .send({
        ...validApplication,
        company: 'C'.repeat(101),
        jobLink: 'javascript:alert(1)',
        notes: 'N'.repeat(501),
      });

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['company', 'jobLink', 'notes'])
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

  it('searches role text literally without treating regex characters as operators', async () => {
    await Application.create([
      { ...validApplication, company: 'First Co', role: 'C++ (Platform)' },
      { ...validApplication, company: 'Second Co', role: 'Cxx Platform' },
    ]);

    const response = await request(app)
      .get('/api/applications')
      .query({ search: 'C++ (Platform)' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].company).toBe('First Co');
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

  it('updates a valid application and returns the saved values', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app)
      .put(`/api/applications/${application.id}`)
      .set('X-Client-Timezone', timezone)
      .send({ company: 'Updated Co', status: 'Interview' });

    expect(response.status).toBe(200);
    expect(response.body.company).toBe('Updated Co');
    expect(response.body.status).toBe('Interview');
    expect(response.body.role).toBe(validApplication.role);
  });

  it('allows a partial update without a timezone when the date is unchanged', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app)
      .put(`/api/applications/${application.id}`)
      .send({ company: 'Updated Co' });

    expect(response.status).toBe(200);
    expect(response.body.company).toBe('Updated Co');
    expect(response.body.appliedDate).toBe(validApplication.appliedDate);
  });

  it('clears an existing job link when updated with an empty value', async () => {
    const application = await Application.create({
      ...validApplication,
      jobLink: 'https://example.com/job',
    });

    const response = await request(app)
      .put(`/api/applications/${application.id}`)
      .set('X-Client-Timezone', timezone)
      .send({ jobLink: '' });

    expect(response.status).toBe(200);
    expect(response.body.jobLink).toBeNull();
    const savedApplication = await Application.findById(application.id);
    expect(savedApplication.jobLink).toBeNull();
  });

  it('gets an existing application by id', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app).get(`/api/applications/${application.id}`);

    expect(response.status).toBe(200);
    expect(response.body._id).toBe(application.id);
    expect(response.body.company).toBe(validApplication.company);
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

  it('returns 404 for an unknown application route', async () => {
    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Route not found', errors: null });
  });

  it('returns a structured 413 response for oversized JSON', async () => {
    const response = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ value: 'x'.repeat(110000) }));

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      message: 'Request body is too large',
      errors: null,
    });
  });

  it('does not expose unexpected server error messages', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    errorHandler(new Error('Database credentials or query details'), {}, response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Internal server error',
      errors: null,
    });
    expect(logError).toHaveBeenCalledOnce();
    logError.mockRestore();
  });

  it('deletes an application', async () => {
    const application = await Application.create(validApplication);

    const response = await request(app).delete(`/api/applications/${application.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Application deleted' });
    await expect(Application.findById(application.id)).resolves.toBeNull();
  });
});
