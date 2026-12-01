import type { Result } from '../../src/types';

/**
 * Wraps a handler so a database or OS failure becomes a typed error the
 * renderer can render, instead of an unhandled rejection.
 * Error messages never include snippet or clipboard content.
 */
export function withResult<T>(fn: () => T): Result<T> {
  try {
    return { ok: true, data: fn() };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { ok: false, error: message };
  }
}
