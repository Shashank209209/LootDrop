import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from '@asteasolutions/zod-to-openapi';
import {
  alertResponseSchema,
  alertsQuerySchema,
  alertsResponseSchema,
  bestDealsQuerySchema,
  curatedDealsResponseSchema,
  dealsQuerySchema,
  dealsResponseSchema,
  authSessionResponseSchema,
  forgotPasswordRequestSchema,
  freeDealsQuerySchema,
  gameDetailResponseSchema,
  gameSearchQuerySchema,
  gameSearchResponseSchema,
  gameSlugSchema,
  regionalOfferRequestSchema,
  regionalOffersResponseSchema,
  historicalLowsQuerySchema,
  historicalLowsResponseSchema,
  loginRequestSchema,
  meResponseSchema,
  preferenceSchema,
  ratesResponseSchema,
  notificationsQuerySchema,
  notificationsResponseSchema,
  unreadCountResponseSchema,
  priceHistoryQuerySchema,
  priceHistoryResponseSchema,
  refreshResponseSchema,
  registerRequestSchema,
  resetPasswordRequestSchema,
  storesResponseSchema,
  taxonomyResponseSchema,
  createAlertRequestSchema,
  updateAlertRequestSchema,
  verifyEmailRequestSchema,
  wishlistAddRequestSchema,
  wishlistIdsResponseSchema,
  wishlistQuerySchema,
  wishlistResponseSchema,
} from '@lootdrop/contracts';
import { z } from 'zod';

extendZodWithOpenApi(z);

const errorSchema = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().nullable().optional(),
    }),
  })
  .openapi('ApiError');

const healthSchema = z.object({ status: z.literal('ok') }).openapi('HealthResponse');
const registry = new OpenAPIRegistry();
registry.register('ApiError', errorSchema);
registry.register('HealthResponse', healthSchema);
registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

function response(schema: z.ZodTypeAny, description: string) {
  return {
    description,
    content: { 'application/json': { schema } },
  };
}

registry.registerPath({
  method: 'get',
  path: '/api/v1/health',
  summary: 'Check API health',
  responses: { 200: response(healthSchema, 'API is healthy') },
});
registry.registerPath({
  method: 'get',
  path: '/health/ready',
  summary: 'Check PostgreSQL and Redis readiness',
  responses: {
    200: response(z.object({ status: z.literal('ready') }), 'Dependencies are ready'),
    503: response(z.object({ status: z.literal('unavailable') }), 'A dependency is unavailable'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/deals',
  summary: 'List and filter deals',
  description:
    'Repeat genre (max 10) or platform (max 6), or use comma-separated slugs. Slugs within a filter are joined by OR. Separate filters are joined by AND. rating_desc sorts by RAWG user rating with nulls last, then by discount and listing ID.',
  request: { query: dealsQuerySchema },
  responses: {
    200: response(dealsResponseSchema, 'Paginated deal results'),
    400: response(errorSchema, 'Invalid query'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/stores',
  summary: 'List active stores',
  responses: { 200: response(storesResponseSchema, 'Active stores') },
});
for (const taxonomy of ['genres', 'platforms']) {
  registry.registerPath({
    method: 'get',
    path: '/api/v1/' + taxonomy,
    summary: 'List ' + taxonomy + ' with on-sale games',
    responses: { 200: response(taxonomyResponseSchema, 'Counts of distinct on-sale games') },
  });
}
registry.registerPath({
  method: 'get',
  path: '/api/v1/games/search',
  summary: 'Search game titles',
  request: { query: gameSearchQuerySchema },
  responses: {
    200: response(gameSearchResponseSchema, 'Matching games, up to 8'),
    400: response(errorSchema, 'Invalid search query'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/games/regional-offers',
  summary: 'Find verified Indian store prices for tracked games',
  request: { body: { content: { 'application/json': { schema: regionalOfferRequestSchema } } } },
  responses: {
    200: response(regionalOffersResponseSchema, 'Regional offers sorted by INR price'),
    400: response(errorSchema, 'Invalid game IDs'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/games/{slug}',
  summary: 'Get game and store comparisons',
  request: { params: z.object({ slug: gameSlugSchema }) },
  responses: {
    200: response(gameDetailResponseSchema, 'Game, current listings and history summary'),
    400: response(errorSchema, 'Invalid game slug'),
    404: response(errorSchema, 'Game not found'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/games/{slug}/price-history',
  summary: 'Get price history for a game',
  request: {
    params: z.object({ slug: gameSlugSchema }),
    query: priceHistoryQuerySchema,
  },
  responses: {
    200: response(priceHistoryResponseSchema, 'Price history grouped by listing'),
    400: response(errorSchema, 'Invalid range or store'),
    404: response(errorSchema, 'Game not found'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/deals/best',
  summary: 'List best qualifying deals',
  description:
    'Only on-sale listings with a regular price of at least 5 in their own currency. Returns the best listing per game and currency.',
  request: { query: bestDealsQuerySchema },
  responses: {
    200: response(curatedDealsResponseSchema, 'Best deals'),
    400: response(errorSchema, 'Invalid limit'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/deals/free',
  summary: 'List legitimate free deals',
  description: 'Current price must be zero and regular price must be greater than zero.',
  request: { query: freeDealsQuerySchema },
  responses: {
    200: response(curatedDealsResponseSchema, 'Free games'),
    400: response(errorSchema, 'Invalid limit'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/deals/historical-lows',
  summary: 'List qualifying historical lows',
  description:
    'A listing qualifies when it has at least two snapshots and its current price is no greater than its recorded minimum in the current currency.',
  request: { query: historicalLowsQuerySchema },
  responses: {
    200: response(historicalLowsResponseSchema, 'Historical-low listings'),
    400: response(errorSchema, 'Invalid limit'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/register',
  summary: 'Register a user',
  request: { body: { content: { 'application/json': { schema: registerRequestSchema } } } },
  responses: {
    201: response(authSessionResponseSchema, 'User registered and session created'),
    400: response(errorSchema, 'Invalid registration request'),
    409: response(errorSchema, 'Registration unavailable'),
    429: response(errorSchema, 'Too many authentication attempts'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/login',
  summary: 'Log in',
  request: { body: { content: { 'application/json': { schema: loginRequestSchema } } } },
  responses: {
    200: response(authSessionResponseSchema, 'Authenticated user and access token'),
    400: response(errorSchema, 'Invalid login request'),
    401: response(errorSchema, 'Invalid email or password'),
    429: response(errorSchema, 'Too many authentication attempts'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/refresh',
  summary: 'Rotate refresh token',
  responses: {
    200: response(refreshResponseSchema, 'New access and refresh tokens'),
    401: response(errorSchema, 'Refresh session is invalid'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/logout',
  summary: 'Log out and revoke refresh token',
  responses: { 204: { description: 'Refresh session revoked and cookie cleared' } },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/me',
  summary: 'Get current user',
  security: [{ bearerAuth: [] }],
  responses: {
    200: response(meResponseSchema, 'Authenticated user'),
    401: response(errorSchema, 'Authentication required'),
  },
});

for (const { path, summary, schema, authenticated, requestEmail } of [
  {
    path: '/api/v1/auth/forgot-password',
    summary: 'Request a password reset link',
    schema: forgotPasswordRequestSchema,
    requestEmail: true,
  },
  {
    path: '/api/v1/auth/reset-password',
    summary: 'Consume a reset link and change the password',
    schema: resetPasswordRequestSchema,
  },
  {
    path: '/api/v1/auth/verify-email',
    summary: 'Verify the signed-in account with a verification link',
    schema: verifyEmailRequestSchema,
    authenticated: true,
  },
  {
    path: '/api/v1/auth/resend-verification',
    summary: 'Request another verification link for the signed-in account',
    authenticated: true,
    requestEmail: true,
  },
]) {
  registry.registerPath({
    method: 'post',
    path,
    summary,
    ...(schema ? { request: { body: { content: { 'application/json': { schema } } } } } : {}),
    ...(authenticated ? { security: [{ bearerAuth: [] }] } : {}),
    responses: {
      204: { description: requestEmail ? 'Request accepted' : 'Account link consumed' },
      ...(schema ? { 400: response(errorSchema, 'Invalid request or account link') } : {}),
      ...(authenticated ? { 401: response(errorSchema, 'Authentication required') } : {}),
      403: response(errorSchema, 'Untrusted request origin'),
      429: response(errorSchema, 'Too many authentication attempts'),
      ...(requestEmail ? { 503: response(errorSchema, 'Account email unavailable') } : {}),
    },
  });
}

registry.registerPath({
  method: 'get',
  path: '/api/v1/alerts',
  summary: 'List the current user alerts',
  security: [{ bearerAuth: [] }],
  request: { query: alertsQuerySchema },
  responses: {
    200: response(alertsResponseSchema, 'Paginated alerts with current prices'),
    400: response(errorSchema, 'Invalid pagination'),
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/rates',
  summary: 'Get USD reference exchange rates',
  responses: {
    200: response(ratesResponseSchema, 'Current or last known rates'),
    503: response(errorSchema, 'Exchange rates unavailable'),
  },
});
registry.registerPath({
  method: 'patch',
  path: '/api/v1/me/preferences',
  summary: 'Save the current user display currency',
  security: [{ bearerAuth: [] }],
  request: { body: { content: { 'application/json': { schema: preferenceSchema } } } },
  responses: {
    200: response(preferenceSchema, 'Saved display currency'),
    400: response(errorSchema, 'Invalid display currency preference'),
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/alerts',
  summary: 'Create a price alert',
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: createAlertRequestSchema } } },
  },
  responses: {
    201: response(alertResponseSchema, 'Created alert with current price'),
    400: response(errorSchema, 'Invalid alert'),
    401: response(errorSchema, 'Authentication required'),
    404: response(errorSchema, 'Game or store not found'),
    409: response(errorSchema, 'Duplicate alert or alert limit reached'),
  },
});
registry.registerPath({
  method: 'patch',
  path: '/api/v1/alerts/{alertId}',
  summary: 'Update or pause an alert',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ alertId: z.string().uuid() }),
    body: { content: { 'application/json': { schema: updateAlertRequestSchema } } },
  },
  responses: {
    200: response(alertResponseSchema, 'Updated alert'),
    400: response(errorSchema, 'Invalid alert update'),
    401: response(errorSchema, 'Authentication required'),
    404: response(errorSchema, 'Alert not found'),
    409: response(errorSchema, 'Duplicate alert'),
  },
});
registry.registerPath({
  method: 'delete',
  path: '/api/v1/alerts/{alertId}',
  summary: 'Delete an alert',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ alertId: z.string().uuid() }) },
  responses: {
    204: { description: 'Alert deleted' },
    400: response(errorSchema, 'Invalid alert ID'),
    401: response(errorSchema, 'Authentication required'),
    404: response(errorSchema, 'Alert not found'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/notifications',
  summary: 'List the current user notifications',
  security: [{ bearerAuth: [] }],
  request: { query: notificationsQuerySchema },
  responses: {
    200: response(notificationsResponseSchema, 'Paginated notifications and unread count'),
    400: response(errorSchema, 'Invalid pagination'),
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/notifications/unread-count',
  summary: 'Get the current user unread notification count',
  security: [{ bearerAuth: [] }],
  responses: {
    200: response(unreadCountResponseSchema, 'Unread notification count'),
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'patch',
  path: '/api/v1/notifications/{notificationId}/read',
  summary: 'Mark one notification as read',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ notificationId: z.string().uuid() }) },
  responses: {
    200: { description: 'Notification was marked read or was already read' },
    401: response(errorSchema, 'Authentication required'),
    404: response(errorSchema, 'Notification not found'),
  },
});
registry.registerPath({
  method: 'patch',
  path: '/api/v1/notifications/read-all',
  summary: 'Mark all current user notifications as read',
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Notifications marked read' },
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/wishlist',
  summary: 'List the current user wishlist',
  security: [{ bearerAuth: [] }],
  request: { query: wishlistQuerySchema },
  responses: {
    200: response(wishlistResponseSchema, 'Paginated wishlist'),
    400: response(errorSchema, 'Invalid pagination'),
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/wishlist',
  summary: 'Add a game to the wishlist',
  security: [{ bearerAuth: [] }],
  request: { body: { content: { 'application/json': { schema: wishlistAddRequestSchema } } } },
  responses: {
    200: { description: 'Game was already wishlisted' },
    201: { description: 'Game added to wishlist' },
    400: response(errorSchema, 'Invalid request'),
    401: response(errorSchema, 'Authentication required'),
    404: response(errorSchema, 'Game not found'),
  },
});
registry.registerPath({
  method: 'delete',
  path: '/api/v1/wishlist/{gameId}',
  summary: 'Remove a game from the wishlist',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ gameId: z.string().uuid() }) },
  responses: {
    204: { description: 'Wishlist item removed if present' },
    401: response(errorSchema, 'Authentication required'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/wishlist/ids',
  summary: 'Get wishlist game IDs',
  security: [{ bearerAuth: [] }],
  responses: {
    200: response(wishlistIdsResponseSchema, 'Up to 1000 wishlisted game IDs'),
    401: response(errorSchema, 'Authentication required'),
  },
});

export function createOpenApiDocument() {
  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.0',
    info: {
      title: 'LootDrop API',
      version: '1.0.0',
      description: 'Read-only deal, store, game search, detail, and price-history endpoints.',
    },
    servers: [{ url: '/' }],
  });
}
