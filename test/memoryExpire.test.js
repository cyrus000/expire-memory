var assert = require('assert');
var MemoryExpire = require('../');

function wait (ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function test (name, fn) {
  return fn().then(function () {
    console.log('✓ ' + name);
  });
}

var tests = [
  function () {
    return test('stores values and reports keys and existence', function () {
      var memory = new MemoryExpire();

      memory.put('name', 'Ada');
      memory.put(42, { active: true });
      memory.put('zero', 0);
      memory.put('prototype-key', 'safe');
      memory.put('__proto__', 'also safe');

      assert.strictEqual(memory.get('name'), 'Ada');
      assert.deepStrictEqual(memory.get('42'), { active: true });
      assert.strictEqual(memory.get('zero'), 0);
      assert.strictEqual(memory.get('__proto__'), 'also safe');
      assert.strictEqual(memory.exists('name'), true);
      assert.strictEqual(memory.exists('hasOwnProperty'), false);
      assert.strictEqual(memory.exists('__proto__'), true);
      assert.strictEqual(memory.exists('missing'), false);
      assert.deepStrictEqual(memory.keys().sort(), [
        '42', '__proto__', 'name', 'prototype-key', 'zero'
      ]);
      assert.strictEqual(memory.get('missing'), null);
      return Promise.resolve();
    });
  },
  function () {
    return test('replaces a value and its existing timeout', function () {
      var memory = new MemoryExpire();

      memory.put('key', 'old', 60);
      var firstExpiry = memory.expiry('key');
      memory.put('key', 'new', 130);

      assert.strictEqual(memory.get('key'), 'new');
      assert(memory.expiry('key') >= firstExpiry);
      assert.strictEqual(memory.hasTimeout('key'), true);
      assert.deepStrictEqual(memory.timeouts(), ['key']);

      return wait(80).then(function () {
        assert.strictEqual(memory.get('key'), 'new');
        assert.strictEqual(memory.exists('key'), true);
      }).then(function () {
        return wait(80);
      }).then(function () {
        assert.strictEqual(memory.get('key'), null);
        assert.strictEqual(memory.exists('key'), false);
        assert.strictEqual(memory.hasTimeout('key'), false);
        assert.deepStrictEqual(memory.timeouts(), []);
        assert.strictEqual(memory.expiry('key'), null);
      });
    });
  },
  function () {
    return test('reports expiry timestamps only for timed entries', function () {
      var memory = new MemoryExpire();
      var before = Date.now();

      memory.put('timed', 'value', 5000);
      memory.put('untimed', 'value');

      assert(memory.expiry('timed') >= before + 5000);
      assert.strictEqual(memory.expiry('untimed'), null);
      assert.strictEqual(memory.hasTimeout('untimed'), false);
      assert.deepStrictEqual(memory.timeouts(), ['timed']);
      return Promise.resolve();
    });
  },
  function () {
    return test('stores an entry when put is called without a timeout', function () {
      var memory = new MemoryExpire();

      memory.put('key', 'value');

      assert.strictEqual(memory.get('key'), 'value');
      assert.strictEqual(memory.exists('key'), true);
      assert.strictEqual(memory.hasTimeout('key'), false);
      return Promise.resolve();
    });
  },
  function () {
    return test('removes the old expiry when replacing a timed entry', function () {
      var memory = new MemoryExpire();

      memory.put('key', 'timed', 1000);
      memory.put('key', 'permanent');

      assert.strictEqual(memory.get('key'), 'permanent');
      assert.strictEqual(memory.hasTimeout('key'), false);
      assert.strictEqual(memory.expiry('key'), null);
      assert.deepStrictEqual(memory.timeouts(), []);
      return Promise.resolve();
    });
  }
];

tests.reduce(function (chain, runTest) {
  return chain.then(runTest);
}, Promise.resolve()).catch(function (error) {
  console.error(error.stack || error);
  process.exitCode = 1;
});
