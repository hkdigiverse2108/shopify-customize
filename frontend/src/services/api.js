// Modified for BlockNest Local Studio on 29 December 2026.
export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function request(path, body, options = {}) {
  const upload=body instanceof FormData;
  const headers={};
  if (body) headers['X-BlockNest']='1';
  if (body && !upload) headers['Content-Type']='application/json';
  if (options.owner) headers['X-BlockNest-Owner']=options.owner;
  if(path.startsWith('admin/')){
    const page=location.hash.match(/^#(?:editor|preview)\/([a-f0-9]{24})(?:$|\?)/);
    headers['X-BlockNest-Page']=options.page||page?.[1]||'root';
  }
  let response;
  try {
    response = await fetch('/api/' + path, {
      method: options.method || (body ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers,
      body: upload ? body : body ? JSON.stringify(body) : undefined,
      signal: options.signal || AbortSignal.timeout(path.includes('projects/generate')?96000:path.includes('releases/build')?600000:path==='ai'?51000:upload?30000:15000)
    });
  } catch {
    throw new ApiError(0, 'Could not reach BlockNest. Check your connection and try again.');
  }
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!data) throw new ApiError(response.status, 'BlockNest is temporarily unavailable. Please try again.');
  if (!response.ok) throw new ApiError(response.status, data.message, data.fields);
  return data;
}
