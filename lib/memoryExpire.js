function MemoryExpire () {
  this.data = Object.create(null);
  this.timeout = Object.create(null);
  this.expireTimes = Object.create(null);
  this._buckets = Object.create(null);
}

/**
 * Removes a key from its current expiry bucket.
 *
 * @param {string|number} key
 */
MemoryExpire.prototype._removeTimeout = function (key) {
  var bucket = this.timeout[key];

  if (!bucket) {
    return;
  }

  delete bucket.keys[key];
  bucket.count--;
  delete this.timeout[key];
  delete this.expireTimes[key];

  if (bucket.count === 0) {
    clearTimeout(bucket.timer);
    delete this._buckets[bucket.expiry];
  }
};

/**
 * Puts key value pair into cache and sets timeout if one is given.
 * If none is given it wont expire.
 *
 * @param {string|number} key
 * @param {string|number|object} value
 * @param {number} [timeout]
 */
MemoryExpire.prototype.put = function (key, value, timeout) {
  this.data[key] = value;
  this._removeTimeout(key);

  if (typeof timeout !== 'number') {
    return;
  }

  var expiry = Date.now() + timeout;
  var bucket = this._buckets[expiry];

  if (!bucket) {
    bucket = {
      expiry: expiry,
      keys: Object.create(null),
      count: 0,
      timer: null
    };
    this._buckets[expiry] = bucket;
    bucket.timer = setTimeout(function () {
      delete this._buckets[expiry];

      Object.keys(bucket.keys).forEach(function (entryKey) {
        if (this.timeout[entryKey] === bucket) {
          delete this.timeout[entryKey];
          delete this.expireTimes[entryKey];
          delete this.data[entryKey];
        }
      }, this);
    }.bind(this), Math.max(0, expiry - Date.now()));
  }

  bucket.keys[key] = true;
  bucket.count++;
  this.timeout[key] = bucket;
  this.expireTimes[key] = expiry;
};

/**
 * Gets value of given key.
 *
 * @param {string|number} key
 * @returns {string|number|object|null}
 */
MemoryExpire.prototype.get = function (key) {
  var value = this.data[key];

  return typeof value === 'undefined' ? null : value;
};

/**
 * True if given key has a timeout.
 * False if key does not exist or has no timeout.
 *
 * @param {string|number} key
 * @returns {boolean}
 */
MemoryExpire.prototype.hasTimeout = function (key) {
  return Object.prototype.hasOwnProperty.call(this.timeout, key);
};

/**
 * Array of all keys.
 *
 * @returns {Array}
 */
MemoryExpire.prototype.keys = function () {
  return Object.keys(this.data);
};

/**
 * Array of keys with timeouts.
 *
 * @returns {Array}
 */
MemoryExpire.prototype.timeouts = function () {
  return Object.keys(this.timeout);
};

/**
 * True if key exists.
 *
 * @param {string|number} key
 * @returns {boolean}
 */
MemoryExpire.prototype.exists = function (key) {
  return Object.prototype.hasOwnProperty.call(this.data, key);
};

/**
 * Gets the time the key will expire at in ms.
 *
 * @param {string|number} key
 * @returns {null|number}
 */
MemoryExpire.prototype.expiry = function (key) {
  if (!Object.prototype.hasOwnProperty.call(this.expireTimes, key)) {
    return null;
  }

  return this.expireTimes[key];
};

module.exports = MemoryExpire;
