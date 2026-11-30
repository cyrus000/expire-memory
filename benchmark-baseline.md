# Performance baseline

Recorded before the storage/timer optimization, using Node v26.13.1 and:

```sh
npm run benchmark -- 100000
```

The benchmark performs 100,000 timed inserts followed by 1,000,000 lookups.
Five runs were recorded; the median results are:

| Measurement | Baseline |
| --- | ---: |
| Add throughput | 1,645,860 ops/sec |
| Get throughput | 17,019,032 ops/sec |
| Heap-used increase after adds | 67.49 MB |
| RSS increase after adds | 96.73 MB |

Results are environment- and load-dependent. Use the same Node version and
machine when comparing changes.

## Optimized results

After the timer-bucket and storage changes, the same five-run benchmark produced
these median results on the same Node version:

| Measurement | Before | After | Change |
| --- | ---: | ---: | ---: |
| Add throughput | 1,645,860 ops/sec | 2,192,456 ops/sec | +33.21% |
| Get throughput | 17,019,032 ops/sec | 20,472,174 ops/sec | +20.29% |
| Heap-used increase after adds | 67.49 MB | 41.95 MB | -37.84% |
| RSS increase after adds | 96.73 MB | 56.97 MB | -41.10% |

The optimized implementation batches keys with the same expiry timestamp onto
one timer, rather than allocating one timer per entry. It also uses
prototype-free dictionaries for cache state.
