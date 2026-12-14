export function sameOrigin(request, response, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    return next();
  }

  const origin = request.get('origin');
  if (!origin) {
    return next();
  }

  const expected = `${request.protocol}://${request.get('host')}`;
  if (origin !== expected) {
    return response.status(403).json({ error: 'Forbidden' });
  }

  return next();
}
