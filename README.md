# expire-memory

`expire-memory` is a small, dependency-free in-memory key-value store for
Node.js. Values can be stored indefinitely or given a time-to-live (TTL) in
milliseconds.

## Install

```sh
npm install expire-memory
```

## Quick start

```js
var MemoryExpire = require('expire-memory');
var cache = new MemoryExpire();

// Store a value for one second.
cache.put('session:123', { userId: 42 }, 1000);

console.log(cache.get('session:123')); // { userId: 42 }

// The entry is removed when its timeout expires.
setTimeout(function () {
  console.log(cache.get('session:123')); // null
}, 1100);

// Omitting the TTL keeps the entry until it is replaced or the process exits.
cache.put('settings:theme', 'dark');
console.log(cache.exists('settings:theme')); // true
```

## API

### `new MemoryExpire()`

Create an independent in-memory store.

### `put(key, value, timeout?)`

Store or replace a value. `key` can be a string or number; numeric keys are
treated as their string form. `timeout` is an optional TTL in milliseconds. If
provided as a number, the entry is removed after the timeout. Replacing a key
also replaces its previous timeout. If omitted, any previous timeout is
cleared and the entry remains until replaced or the process exits.

```js
cache.put('temporary', 'expires soon', 500);
cache.put('permanent', 'no timeout');
cache.put('temporary', 'new value', 1000); // resets the timeout
```

### `get(key)`

Return the stored value, or `null` if the key is missing. Falsy values such as
`0`, `false`, and `''` are returned as stored.

### `exists(key)`

Return `true` if the key is in the store, otherwise `false`.

### `keys()`

Return an array of all keys currently in the store.

### `hasTimeout(key)`

Return `true` if the key has an active expiration, otherwise `false`.

### `timeouts()`

Return an array of keys that currently have an active expiration.

### `expiry(key)`

Return the expected expiration time as a Unix timestamp in milliseconds, or
`null` if the key has no timeout.

## Notes

- Data is held only in process memory; it is not persisted or shared between
  processes.
- Expiration uses Node.js timers, so removal can happen later than the requested
  timeout if the event loop is busy.
- Entries without a timeout remain in memory until replaced or the process
  exits.

## Development

Run the test suite:

```sh
npm test
```

Run the benchmark (defaults to 100,000 inserts and ten lookups per insert):

```sh
npm run benchmark
npm run benchmark -- 10000
```

The benchmark reports add/get throughput and process memory usage. Recorded
before-and-after optimization results are in
[`benchmark-baseline.md`](benchmark-baseline.md).
