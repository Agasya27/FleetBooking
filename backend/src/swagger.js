/**
 * OpenAPI spec + simple Swagger UI page (CDN).
 * Avoids swagger-ui-express Express 5 mount issues.
 */

export const openApi = {
  openapi: '3.0.3',
  info: {
    title: 'FleetBook API',
    version: '1.0.0',
    description:
      'Mini Fleet Booking & Tracking API.\n\n' +
      '1. Call **POST /api/auth/login** with a seeded user.\n' +
      '2. Click **Authorize** and paste the JWT token.\n' +
      '3. Try the protected endpoints.\n\n' +
      'Seeded: `customer@fleetbook.test` / `driver@fleetbook.test` / `admin@fleetbook.test` — password `Password123!`',
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Rides' },
    { name: 'Admin' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string' },
          role: { type: 'string', enum: ['CUSTOMER', 'DRIVER', 'ADMIN'] },
        },
      },
      Ride: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          customerId: { type: 'string' },
          driverId: { type: 'string', nullable: true },
          pickup: { type: 'string' },
          destination: { type: 'string' },
          estimatedDistanceKm: { type: 'number' },
          estimatedFare: { type: 'number' },
          status: {
            type: 'string',
            enum: [
              'REQUESTED',
              'ACCEPTED',
              'DRIVER_ARRIVING',
              'STARTED',
              'COMPLETED',
              'CANCELLED',
            ],
          },
          requestedAt: { type: 'string', format: 'date-time' },
          notes: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Metrics: {
        type: 'object',
        properties: {
          totalRides: { type: 'integer' },
          requestedRides: { type: 'integer' },
          activeRides: { type: 'integer' },
          completedRides: { type: 'integer' },
          cancelledRides: { type: 'integer' },
          totalCompletedRevenue: { type: 'number' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                example: { success: true, data: { status: 'ok' } },
              },
            },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and receive JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'customer@fleetbook.test' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Logged in' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/rides': {
      get: {
        tags: ['Rides'],
        summary: 'List rides (role-filtered, paginated)',
        description:
          'CUSTOMER: own rides. DRIVER: `scope=available` or assigned. ADMIN: optional filters. Returns `{ items, page, limit, total, totalPages }`.',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'scope',
            in: 'query',
            schema: { type: 'string', enum: ['available', 'mine'] },
          },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'customer', in: 'query', schema: { type: 'string' } },
          { name: 'driver', in: 'query', schema: { type: 'string' } },
          {
            name: 'date',
            in: 'query',
            schema: { type: 'string', example: '2026-12-22' },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'Paginated ride list' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        tags: ['Rides'],
        summary: 'Create a booking (CUSTOMER)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['pickup', 'destination', 'requestedAt', 'distanceKm'],
                properties: {
                  pickup: { type: 'string', example: 'Airport Terminal 1' },
                  destination: { type: 'string', example: 'Downtown Hotel' },
                  requestedAt: {
                    type: 'string',
                    format: 'date-time',
                    example: '2026-12-23T10:00:00.000Z',
                  },
                  distanceKm: { type: 'number', example: 12.5 },
                  notes: { type: 'string', example: 'Extra luggage' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Created' },
          400: { description: 'Validation error' },
          403: { description: 'Not a customer' },
        },
      },
    },
    '/api/rides/{id}': {
      get: {
        tags: ['Rides'],
        summary: 'Get ride by id (includes history)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Ride detail' },
          403: { description: 'Forbidden' },
          404: { description: 'Not found' },
        },
      },
    },
    '/api/rides/{id}/accept': {
      post: {
        tags: ['Rides'],
        summary: 'Accept ride (DRIVER) — atomic',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Accepted' },
          409: { description: 'Already taken' },
        },
      },
    },
    '/api/rides/{id}/status': {
      patch: {
        tags: ['Rides'],
        summary: 'Update status (assigned DRIVER)',
        description: 'Allowed: ACCEPTED → DRIVER_ARRIVING → STARTED → COMPLETED',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['DRIVER_ARRIVING', 'STARTED', 'COMPLETED'],
                    example: 'DRIVER_ARRIVING',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated' },
          400: { description: 'Invalid transition' },
        },
      },
    },
    '/api/rides/{id}/cancel': {
      post: {
        tags: ['Rides'],
        summary: 'Cancel ride (CUSTOMER, before STARTED)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Cancelled' },
          400: { description: 'Cannot cancel' },
        },
      },
    },
    '/api/admin/metrics': {
      get: {
        tags: ['Admin'],
        summary: 'Operational metrics (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Metrics' },
          403: { description: 'Not admin' },
        },
      },
    },
  },
};

const swaggerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>FleetBook API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  <style>body { margin: 0; background: #fafafa; }</style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/api/openapi.json',
      dom_id: '#swagger-ui',
      persistAuthorization: true,
    });
  </script>
</body>
</html>`;

export function mountSwagger(app) {
  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApi);
  });

  app.get(['/docs', '/docs/'], (_req, res) => {
    res.type('html').send(swaggerHtml);
  });

  app.get('/', (_req, res) => {
    res.redirect('/docs');
  });
}
