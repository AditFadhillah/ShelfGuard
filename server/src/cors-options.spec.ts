// @vitest-environment node
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { describe, expect, it } from 'vitest';
import { corsOptions } from './cors-options';

describe('backend CORS', () => {
  it.each(['PUT', 'DELETE'])('allows browser preflight for %s requests', async (method) => {
    const app = Fastify();
    await app.register(cors, corsOptions);
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/inventory/test',
      headers: {
        origin: 'http://localhost:4200',
        'access-control-request-method': method,
        'access-control-request-headers': 'content-type',
      },
    });
    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-methods']).toContain(method);
    await app.close();
  });
});
