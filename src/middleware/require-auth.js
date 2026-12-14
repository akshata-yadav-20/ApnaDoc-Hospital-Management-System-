export function requireAuthApi(request, response, next) {
  if (!request.session?.user) {
    return response.status(401).json({ error: 'Unauthorized' });
  }
  return next();
}
