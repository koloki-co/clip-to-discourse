// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

// Extension pages and the service worker share an origin. Web Locks keep
// their storage read-modify-write operations together. Without Web Locks
// we can still queue operations within this context, independently per key.
const queues = new Map();

export async function withStorageLock(name, task) {
  if (globalThis.navigator?.locks?.request) {
    return navigator.locks.request(name, task);
  }
  const previous = queues.get(name) ?? Promise.resolve();
  const run = previous.catch(() => {}).then(task);
  queues.set(name, run);
  try {
    return await run;
  } finally {
    if (queues.get(name) === run) queues.delete(name);
  }
}
