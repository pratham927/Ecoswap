import { evaluate } from './presentation.mjs';
const snapshot=JSON.parse(document.getElementById('snapshot')?.textContent || 'null');
const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const apiUrl = path => snapshot ? 'data:text/plain;charset=utf-8,'+encodeURIComponent(snapshot.downloads[path.slice(9)]) : `${base}/api/${path}`;
export async function api(path, { signal, body } = {}) {
  if(snapshot)return body?evaluate(snapshot,body):snapshot[path];
  const response = await fetch(apiUrl(path), {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(100000)]) : AbortSignal.timeout(100000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The recipe service is unavailable. Please try again in a minute.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'We could not calculate this recipe.');
  return data;
}
