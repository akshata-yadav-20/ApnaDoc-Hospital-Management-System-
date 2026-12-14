export function requireAdminApi(request, response, next) {
  if (!request.session?.user) {
    return response.status(401).json({ error: 'Unauthorized' });
  }
  if (request.session.user.role !== 'admin') {
    return response.status(403).json({ error: 'Forbidden' });
  }
  return next();
}
