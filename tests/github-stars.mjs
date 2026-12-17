import assert from 'node:assert/strict';
import test from 'node:test';
import { repositoryStars } from '../scripts/github-stars.mjs';

test('Only genuine public counts including zero reach the header', async () => {
  for (const count of [0, 48, -1, 1.3, "30", null]) {
    const result = await repositoryStars(async () => Response.json({ private: false, stargazers_count: count }));
    assert.equal(result, [0, 48].includes(count) ? count : null);
  }
  for (const request of [
    async () => Response.json({ private: true, stargazers_count: 99 }),
    async () => new Response('', { status: 429 }),
    async () => new Response('invalid'),
    async () => { throw new Error('offline'); },
  ]) assert.equal(await repositoryStars(request), null);
});
