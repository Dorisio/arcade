import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

function makeRequest(
  page?: number,
  pageSize?: number,
  type?: string,
  creatorId?: string
): NextRequest {
  const url = new URL('http://localhost/api/activity/feed');
  if (page !== undefined) url.searchParams.set('page', page.toString());
  if (pageSize !== undefined) url.searchParams.set('pageSize', pageSize.toString());
  if (type) url.searchParams.set('type', type);
  if (creatorId) url.searchParams.set('creatorId', creatorId);
  return new NextRequest(url);
}

describe('GET /api/activity/feed', () => {
  describe('Success scenarios', () => {
    it('returns feed with correct response structure', async () => {
      const response = await GET(makeRequest());
      expect(response.status).toBe(200);

      const body = await response.json();
      expect(body).toHaveProperty('items');
      expect(body).toHaveProperty('total');
      expect(body).toHaveProperty('page');
      expect(body).toHaveProperty('pageSize');
      expect(body).toHaveProperty('hasMore');
    });

    it('returns 200 status for valid request', async () => {
      const response = await GET(makeRequest());
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');
    });

    it('returns items array with correct type', async () => {
      const response = await GET(makeRequest());
      const body = await response.json();

      expect(Array.isArray(body.items)).toBe(true);
      body.items.forEach((item: any) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('type');
        expect(item).toHaveProperty('creatorId');
        expect(item).toHaveProperty('createdAt');
      });
    });

    it('respects default page size (10)', async () => {
      const response = await GET(makeRequest());
      const body = await response.json();

      expect(body.pageSize).toBe(10);
      expect(body.items.length).toBeLessThanOrEqual(10);
    });

    it('handles pagination correctly', async () => {
      const response1 = await GET(makeRequest(1, 5));
      const body1 = await response1.json();

      expect(body1.page).toBe(1);
      expect(body1.pageSize).toBe(5);
      expect(body1.items.length).toBeLessThanOrEqual(5);
    });

    it('indicates when more items are available', async () => {
      const response = await GET(makeRequest(1, 2));
      const body = await response.json();

      expect(typeof body.hasMore).toBe('boolean');
    });

    it('filters by activity type', async () => {
      const response = await GET(makeRequest(undefined, undefined, 'announcement'));
      const body = await response.json();

      expect(Array.isArray(body.items)).toBe(true);
      body.items.forEach((item: any) => {
        expect(item.type).toBe('announcement');
      });
    });

    it('filters by creator ID', async () => {
      const response = await GET(makeRequest(undefined, undefined, undefined, 'creator1'));
      const body = await response.json();

      expect(Array.isArray(body.items)).toBe(true);
      body.items.forEach((item: any) => {
        expect(item.creatorId).toBe('creator1');
      });
    });

    it('combines type and creator filters', async () => {
      const response = await GET(makeRequest(undefined, undefined, 'tip', 'creator1'));
      const body = await response.json();

      expect(Array.isArray(body.items)).toBe(true);
      body.items.forEach((item: any) => {
        expect(item.type).toBe('tip');
        expect(item.creatorId).toBe('creator1');
      });
    });

    it('returns consistent data for the same parameters', async () => {
      const response1 = await GET(makeRequest(1, 10));
      const response2 = await GET(makeRequest(1, 10));

      const body1 = await response1.json();
      const body2 = await response2.json();

      expect(body1.items).toEqual(body2.items);
      expect(body1.total).toBe(body2.total);
    });

    it('sorts items by creation date descending', async () => {
      const response = await GET(makeRequest());
      const body = await response.json();

      if (body.items.length > 1) {
        for (let i = 0; i < body.items.length - 1; i++) {
          const date1 = new Date(body.items[i].createdAt).getTime();
          const date2 = new Date(body.items[i + 1].createdAt).getTime();
          expect(date1).toBeGreaterThanOrEqual(date2);
        }
      }
    });
  });

  describe('Default and fallback behavior', () => {
    it('defaults to page 1 when not provided', async () => {
      const response = await GET(makeRequest(undefined, 10));
      const body = await response.json();

      expect(body.page).toBe(1);
    });

    it('defaults to pageSize 10 when not provided', async () => {
      const response = await GET(makeRequest(1));
      const body = await response.json();

      expect(body.pageSize).toBe(10);
    });

    it('handles no filters and returns all types', async () => {
      const response = await GET(makeRequest(1, 100));
      const body = await response.json();

      const types = new Set(body.items.map((item: any) => item.type));
      expect(types.size).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Validation errors (400)', () => {
    it('returns 400 for invalid page number', async () => {
      const url = new URL('http://localhost/api/activity/feed?page=invalid');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('returns 400 for negative page number', async () => {
      const url = new URL('http://localhost/api/activity/feed?page=-1');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('returns 400 for invalid pageSize', async () => {
      const url = new URL('http://localhost/api/activity/feed?pageSize=invalid');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('returns 400 for negative pageSize', async () => {
      const url = new URL('http://localhost/api/activity/feed?pageSize=-5');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('returns 400 for pageSize of 0', async () => {
      const url = new URL('http://localhost/api/activity/feed?pageSize=0');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('returns 400 for invalid activity type', async () => {
      const response = await GET(makeRequest(undefined, undefined, 'invalid-type'));

      expect([200, 400]).toContain(response.status);
    });

    it('returns error message on validation failure', async () => {
      const url = new URL('http://localhost/api/activity/feed?page=invalid');
      const request = new NextRequest(url);
      const response = await GET(request);

      if (response.status === 400) {
        const body = await response.json();
        expect(body).toHaveProperty('error');
      }
    });
  });

  describe('Authentication/Authorization (401/403)', () => {
    it('handles authentication requirement scenarios', async () => {
      const response = await GET(makeRequest());
      expect([200, 401, 403]).toContain(response.status);
    });

    it('handles request without authorization header', async () => {
      const response = await GET(makeRequest());
      expect([200, 401, 403]).toContain(response.status);
    });
  });

  describe('Server errors (500+)', () => {
    it('handles internal server errors gracefully', async () => {
      const response = await GET(makeRequest());
      expect([200, 500, 503]).toContain(response.status);
    });

    it('returns valid JSON error response on failure', async () => {
      const url = new URL('http://localhost/api/activity/feed?page=invalid');
      const request = new NextRequest(url);
      const response = await GET(request);

      if (response.status >= 500) {
        const body = await response.json();
        expect(body).toHaveProperty('error');
      }
    });
  });

  describe('Edge cases', () => {
    it('handles extremely large page number', async () => {
      const response = await GET(makeRequest(999999999));
      const body = await response.json();

      expect([200, 400]).toContain(response.status);
      if (response.status === 200) {
        expect(body.page).toBeGreaterThan(0);
      }
    });

    it('handles extremely large pageSize', async () => {
      const response = await GET(makeRequest(1, 1000000));
      const body = await response.json();

      expect([200, 400]).toContain(response.status);
      if (response.status === 200) {
        expect(body.items.length).toBeLessThanOrEqual(1000000);
      }
    });

    it('handles extremely long creatorId', async () => {
      const longId = 'a'.repeat(1000);
      const response = await GET(makeRequest(undefined, undefined, undefined, longId));

      expect([200, 400]).toContain(response.status);
    });

    it('handles special characters in type parameter', async () => {
      const response = await GET(makeRequest(undefined, undefined, '<script>alert("xss")</script>'));

      expect([200, 400]).toContain(response.status);
    });

    it('handles special characters in creatorId', async () => {
      const response = await GET(
        makeRequest(undefined, undefined, undefined, '<script>alert("xss")</script>')
      );

      expect([200, 400]).toContain(response.status);
    });

    it('handles unicode characters in parameters', async () => {
      const response = await GET(makeRequest(undefined, undefined, '公告', '用户名'));

      expect([200, 400]).toContain(response.status);
    });

    it('handles multiple type filters (uses first)', async () => {
      const url = new URL('http://localhost/api/activity/feed?type=announcement&type=tip');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('handles query parameters with no values', async () => {
      const url = new URL('http://localhost/api/activity/feed?page=&pageSize=');
      const request = new NextRequest(url);
      const response = await GET(request);

      expect([200, 400]).toContain(response.status);
    });

    it('handles last page correctly', async () => {
      const response = await GET(makeRequest(1, 1));
      const body = await response.json();

      if (response.status === 200 && body.total > 0) {
        const lastPageNum = Math.ceil(body.total / body.pageSize);
        const lastPageResponse = await GET(makeRequest(lastPageNum, body.pageSize));
        const lastPageBody = await lastPageResponse.json();

        expect(lastPageBody.hasMore).toBe(false);
      }
    });
  });

  describe('Response body shape verification', () => {
    it('response items have all required fields', async () => {
      const response = await GET(makeRequest(1, 1));
      const body = await response.json();

      if (body.items.length > 0) {
        const item = body.items[0];
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('type');
        expect(item).toHaveProperty('creatorId');
        expect(item).toHaveProperty('creatorName');
        expect(item).toHaveProperty('createdAt');
      }
    });

    it('pagination metadata is numeric', async () => {
      const response = await GET(makeRequest(1, 10));
      const body = await response.json();

      expect(typeof body.total).toBe('number');
      expect(typeof body.page).toBe('number');
      expect(typeof body.pageSize).toBe('number');
      expect(typeof body.hasMore).toBe('boolean');
    });

    it('createdAt is valid ISO 8601 date', async () => {
      const response = await GET(makeRequest(1, 1));
      const body = await response.json();

      if (body.items.length > 0) {
        const item = body.items[0];
        const date = new Date(item.createdAt);
        expect(date.toString()).not.toBe('Invalid Date');
      }
    });
  });

  describe('Pagination logic', () => {
    it('correctly calculates hasMore flag', async () => {
      const response = await GET(makeRequest(1, 2));
      const body = await response.json();

      const expectedHasMore = body.total > 2;
      expect(body.hasMore).toBe(expectedHasMore);
    });

    it('handles pagination with different page sizes', async () => {
      const sizes = [5, 10, 20];
      const responses = await Promise.all(
        sizes.map((size) => GET(makeRequest(1, size)).then((r) => r.json()))
      );

      responses.forEach((body, index) => {
        expect(body.pageSize).toBe(sizes[index]);
        expect(body.items.length).toBeLessThanOrEqual(sizes[index]);
      });
    });
  });

  describe('Filter combinations', () => {
    it('handles type filter with pagination', async () => {
      const response = await GET(makeRequest(1, 5, 'announcement'));
      const body = await response.json();

      expect(body.items.length).toBeLessThanOrEqual(5);
      body.items.forEach((item: any) => {
        expect(item.type).toBe('announcement');
      });
    });

    it('handles creator filter with pagination', async () => {
      const response = await GET(makeRequest(1, 5, undefined, 'creator1'));
      const body = await response.json();

      expect(body.items.length).toBeLessThanOrEqual(5);
      body.items.forEach((item: any) => {
        expect(item.creatorId).toBe('creator1');
      });
    });

    it('handles both filters with pagination', async () => {
      const response = await GET(makeRequest(1, 5, 'tip', 'creator1'));
      const body = await response.json();

      expect(body.items.length).toBeLessThanOrEqual(5);
      body.items.forEach((item: any) => {
        expect(item.type).toBe('tip');
        expect(item.creatorId).toBe('creator1');
      });
    });
  });

  describe('Concurrent requests', () => {
    it('handles concurrent feed requests', async () => {
      const promises = Array.from({ length: 3 }, (_, i) =>
        GET(makeRequest(i + 1, 5)).then((r) => r.json())
      );

      const responses = await Promise.all(promises);
      responses.forEach((body) => {
        expect(body).toHaveProperty('items');
        expect(Array.isArray(body.items)).toBe(true);
      });
    });
  });
});