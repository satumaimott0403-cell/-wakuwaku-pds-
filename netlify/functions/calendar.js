// netlify/functions/calendar.js
const { getStore } = require('@netlify/blobs');
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors };
  const store = getStore('calendar');
  try {
    if (event.httpMethod === 'GET') {
      const { ym, verify, pin } = event.queryStringParameters || {};
      if (verify) {
        const ok = !!pin && pin === process.env.ADMIN_PIN;
        return { statusCode: ok ? 200 : 401, headers: cors, body: JSON.stringify({ ok }) };
      }
      if (!ym) return { statusCode: 400, headers: cors, body: 'Missing ym' };
      const data = await store.get(ym, { type: 'json' });
      return { statusCode: 200, headers: cors, body: JSON.stringify({ days: data || {} }) };
    }
    if (event.httpMethod === 'POST') {
      const { ym, patch, mode, pin } = JSON.parse(event.body || '{}');
      if (!ym || !patch) return { statusCode: 400, headers: cors, body: 'Missing ym or patch' };
      if (mode === 'admin') {
        if (!pin || pin !== process.env.ADMIN_PIN) return { statusCode: 401, headers: cors, body: 'Unauthorized' };
      }
      const current = (await store.get(ym, { type: 'json' })) || {};
      const merged = { ...current, ...patch };
      await store.set(ym, JSON.stringify(merged), { metadata: { updatedAt: Date.now() } });
      return { statusCode: 200, headers: cors, body: JSON.stringify({ ok: true }) };
    }
    return { statusCode: 405, headers: cors, body: 'Method not allowed' };
  } catch (err) {
    return { statusCode: 500, headers: cors, body: 'Server error: ' + (err && err.message) };
  }
};
