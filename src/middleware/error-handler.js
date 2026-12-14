export function notFound(request, response) {
  if (request.path.startsWith('/api/')) {
    return response.status(404).json({ error: 'Not found' });
  }
  return response.status(404).type('text').send('Not found');
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error?.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Invalid request body' });
  }

  console.error(error);

  if (request.path.startsWith('/api/')) {
    return response.status(500).json({ error: 'Internal server error' });
  }

  return response.status(500).type('text').send('Internal server error');
}
