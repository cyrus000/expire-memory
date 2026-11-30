var MemoryExpire = require('./');
var DEFAULT_COUNT = 100000;
var TIMER_DELAY = 2147483647;

function parseCount (value) {
  var count = value === undefined ? DEFAULT_COUNT : Number(value);

  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error('Count must be a positive safe integer.');
  }

  return count;
}

function now () {
  return process.hrtime();
}

function elapsedMs (start, end) {
  return ((end[0] - start[0]) * 1e9 + end[1] - start[1]) / 1e6;
}

function formatBytes (bytes) {
  var units = ['B', 'KB', 'MB', 'GB'];
  var value = bytes;
  var unit = 0;

  while (Math.abs(value) >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }

  return value.toFixed(2) + ' ' + units[unit];
}

function memoryUsage () {
  var usage = process.memoryUsage();

  return {
    heapUsed: usage.heapUsed,
    rss: usage.rss
  };
}

function reportMemory (label, before, after) {
  console.log(label + ':');
  console.log('  heapUsed: ' + formatBytes(after.heapUsed) +
    ' (delta ' + formatBytes(after.heapUsed - before.heapUsed) + ')');
  console.log('  rss:      ' + formatBytes(after.rss) +
    ' (delta ' + formatBytes(after.rss - before.rss) + ')');
}

function main () {
  var count = parseCount(process.argv[2]);
  var getCount = count * 10;
  var cache = new MemoryExpire();
  var before;
  var afterAdds;
  var addStart;
  var addEnd;
  var getStart;
  var getEnd;
  var addMs;
  var getMs;
  var checksum = 0;
  var i;

  if (global.gc) {
    global.gc();
  }
  before = memoryUsage();

  addStart = now();
  for (i = 0; i < count; i++) {
    cache.put('key-' + i, i, TIMER_DELAY);
  }
  addEnd = now();

  if (global.gc) {
    global.gc();
  }
  afterAdds = memoryUsage();

  getStart = now();
  for (i = 0; i < getCount; i++) {
    checksum += cache.get('key-' + (i % count));
  }
  getEnd = now();

  addMs = elapsedMs(addStart, addEnd);
  getMs = elapsedMs(getStart, getEnd);

  console.log('expire-memory benchmark');
  console.log('Node: ' + process.version);
  console.log('Entries: ' + count);
  console.log('Gets: ' + getCount);
  console.log('Timer delay: ' + TIMER_DELAY + ' ms (cleared after benchmark)');
  console.log('Add: ' + addMs.toFixed(2) +
    ' ms (' + Math.round(count / (addMs / 1000)) +
    ' ops/sec)');
  console.log('Get: ' + getMs.toFixed(2) +
    ' ms (' + Math.round(getCount / (getMs / 1000)) +
    ' ops/sec)');
  reportMemory('Memory after adds', before, afterAdds);
  console.log('Get checksum: ' + checksum);

  // Timers are internal to this package; clear them so the benchmark exits
  // without waiting for the long expiry delay.
  Object.keys(cache._buckets).forEach(function (expiry) {
    clearTimeout(cache._buckets[expiry].timer);
  });
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
