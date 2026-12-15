import { getLanguage } from './i18n.js';
import { localizeApiMessage } from './messages.js';

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.fieldErrors = data?.fieldErrors || null;
  }
}

function localizeFieldErrors(fieldErrors, language) {
  if (!fieldErrors) return fieldErrors;
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, message]) => [
      field,
      localizeApiMessage(message, language),
    ])
  );
}

export async function apiFetch(path, { method = 'GET', body, headers = {} } = {}) {
  const language = getLanguage();
  const requestHeaders = {
    Accept: 'application/json',
    'Accept-Language': language,
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(localizeApiMessage('Unable to connect. Please try again.', language), {
      status: 0,
    });
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const localizedData = data
      ? { ...data, fieldErrors: localizeFieldErrors(data.fieldErrors, language) }
      : data;
    throw new ApiError(
      localizeApiMessage(
        data?.error || 'Something went wrong. Please try again.',
        language
      ),
      {
        status: response.status,
        data: localizedData,
      }
    );
  }

  return data;
}
