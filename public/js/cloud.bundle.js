"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __typeError = (msg) => {
    throw TypeError(msg);
  };
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
  var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
  var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
  var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
  var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
  var __privateWrapper = (obj, member, setter, getter) => ({
    set _(value) {
      __privateSet(obj, member, value, setter);
    },
    get _() {
      return __privateGet(obj, member, getter);
    }
  });

  // node_modules/@convex-dev/auth/dist/lib/password.js
  var DEFAULT_MIN_PASSWORD_LENGTH = 10;

  // node_modules/convex/dist/esm/index.js
  var version = "1.52.0";

  // node_modules/convex/dist/esm/values/base64.js
  var base64_exports = {};
  __export(base64_exports, {
    byteLength: () => byteLength,
    fromByteArray: () => fromByteArray,
    fromByteArrayUrlSafeNoPadding: () => fromByteArrayUrlSafeNoPadding,
    toByteArray: () => toByteArray
  });
  var lookup = [];
  var revLookup = [];
  var Arr = Uint8Array;
  var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  for (i = 0, len = code.length; i < len; ++i) {
    lookup[i] = code[i];
    revLookup[code.charCodeAt(i)] = i;
  }
  var i;
  var len;
  revLookup["-".charCodeAt(0)] = 62;
  revLookup["_".charCodeAt(0)] = 63;
  function getLens(b64) {
    var len = b64.length;
    if (len % 4 > 0) {
      throw new Error("Invalid string. Length must be a multiple of 4");
    }
    var validLen = b64.indexOf("=");
    if (validLen === -1) validLen = len;
    var placeHoldersLen = validLen === len ? 0 : 4 - validLen % 4;
    return [validLen, placeHoldersLen];
  }
  function byteLength(b64) {
    var lens = getLens(b64);
    var validLen = lens[0];
    var placeHoldersLen = lens[1];
    return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
  }
  function _byteLength(_b64, validLen, placeHoldersLen) {
    return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
  }
  function toByteArray(b64) {
    var tmp;
    var lens = getLens(b64);
    var validLen = lens[0];
    var placeHoldersLen = lens[1];
    var arr2 = new Arr(_byteLength(b64, validLen, placeHoldersLen));
    var curByte = 0;
    var len = placeHoldersLen > 0 ? validLen - 4 : validLen;
    var i;
    for (i = 0; i < len; i += 4) {
      tmp = revLookup[b64.charCodeAt(i)] << 18 | revLookup[b64.charCodeAt(i + 1)] << 12 | revLookup[b64.charCodeAt(i + 2)] << 6 | revLookup[b64.charCodeAt(i + 3)];
      arr2[curByte++] = tmp >> 16 & 255;
      arr2[curByte++] = tmp >> 8 & 255;
      arr2[curByte++] = tmp & 255;
    }
    if (placeHoldersLen === 2) {
      tmp = revLookup[b64.charCodeAt(i)] << 2 | revLookup[b64.charCodeAt(i + 1)] >> 4;
      arr2[curByte++] = tmp & 255;
    }
    if (placeHoldersLen === 1) {
      tmp = revLookup[b64.charCodeAt(i)] << 10 | revLookup[b64.charCodeAt(i + 1)] << 4 | revLookup[b64.charCodeAt(i + 2)] >> 2;
      arr2[curByte++] = tmp >> 8 & 255;
      arr2[curByte++] = tmp & 255;
    }
    return arr2;
  }
  function tripletToBase64(num) {
    return lookup[num >> 18 & 63] + lookup[num >> 12 & 63] + lookup[num >> 6 & 63] + lookup[num & 63];
  }
  function encodeChunk(uint8, start, end) {
    var tmp;
    var output = [];
    for (var i = start; i < end; i += 3) {
      tmp = (uint8[i] << 16 & 16711680) + (uint8[i + 1] << 8 & 65280) + (uint8[i + 2] & 255);
      output.push(tripletToBase64(tmp));
    }
    return output.join("");
  }
  function fromByteArray(uint8) {
    var tmp;
    var len = uint8.length;
    var extraBytes = len % 3;
    var parts = [];
    var maxChunkLength = 16383;
    for (var i = 0, len2 = len - extraBytes; i < len2; i += maxChunkLength) {
      parts.push(
        encodeChunk(
          uint8,
          i,
          i + maxChunkLength > len2 ? len2 : i + maxChunkLength
        )
      );
    }
    if (extraBytes === 1) {
      tmp = uint8[len - 1];
      parts.push(lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "==");
    } else if (extraBytes === 2) {
      tmp = (uint8[len - 2] << 8) + uint8[len - 1];
      parts.push(
        lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
      );
    }
    return parts.join("");
  }
  function fromByteArrayUrlSafeNoPadding(uint8) {
    return fromByteArray(uint8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  }

  // node_modules/convex/dist/esm/common/index.js
  function parseArgs(args) {
    if (args === void 0) {
      return {};
    }
    if (!isSimpleObject(args)) {
      throw new Error(
        `The arguments to a Convex function must be an object. Received: ${args}`
      );
    }
    return args;
  }
  function validateDeploymentUrl(deploymentUrl) {
    if (typeof deploymentUrl === "undefined") {
      throw new Error(
        `Client created with undefined deployment address. If you used an environment variable, check that it's set.`
      );
    }
    if (typeof deploymentUrl !== "string") {
      throw new Error(
        `Invalid deployment address: found ${deploymentUrl}".`
      );
    }
    if (!(deploymentUrl.startsWith("http:") || deploymentUrl.startsWith("https:"))) {
      throw new Error(
        `Invalid deployment address: Must start with "https://" or "http://". Found "${deploymentUrl}".`
      );
    }
    try {
      new URL(deploymentUrl);
    } catch {
      throw new Error(
        `Invalid deployment address: "${deploymentUrl}" is not a valid URL. If you believe this URL is correct, use the \`skipConvexDeploymentUrlCheck\` option to bypass this.`
      );
    }
    if (deploymentUrl.endsWith(".convex.site")) {
      throw new Error(
        `Invalid deployment address: "${deploymentUrl}" ends with .convex.site, which is used for HTTP Actions. Convex deployment URLs typically end with .convex.cloud? If you believe this URL is correct, use the \`skipConvexDeploymentUrlCheck\` option to bypass this.`
      );
    }
  }
  function isSimpleObject(value) {
    const isObject = typeof value === "object";
    const prototype = Object.getPrototypeOf(value);
    const isSimple = prototype === null || prototype === Object.prototype || // Objects generated from other contexts (e.g. across Node.js `vm` modules) will not satisfy the previous
    // conditions but are still simple objects.
    prototype?.constructor?.name === "Object";
    return isObject && isSimple;
  }

  // node_modules/convex/dist/esm/values/value.js
  var LITTLE_ENDIAN = true;
  var MIN_INT64 = BigInt("-9223372036854775808");
  var MAX_INT64 = BigInt("9223372036854775807");
  var ZERO = BigInt("0");
  var EIGHT = BigInt("8");
  var TWOFIFTYSIX = BigInt("256");
  var COMMIT_TS_UNRESOLVED = "This commit timestamp is unresolved: its value is assigned when the mutation commits. Read the document after the mutation completes to get its value.";
  var CommitTsPlaceholder = class {
    [Symbol.toPrimitive](hint) {
      if (hint === "string") {
        return this.toString();
      }
      throw new Error(COMMIT_TS_UNRESOLVED);
    }
    valueOf() {
      throw new Error(COMMIT_TS_UNRESOLVED);
    }
    toJSON() {
      throw new Error(COMMIT_TS_UNRESOLVED);
    }
    toString() {
      return "[unresolved commit timestamp]";
    }
  };
  var commitTsPlaceholder = new CommitTsPlaceholder();
  function isSpecial(n) {
    return Number.isNaN(n) || !Number.isFinite(n) || Object.is(n, -0);
  }
  function slowBigIntToBase64(value) {
    if (value < ZERO) {
      value -= MIN_INT64 + MIN_INT64;
    }
    let hex = value.toString(16);
    if (hex.length % 2 === 1) hex = "0" + hex;
    const bytes = new Uint8Array(new ArrayBuffer(8));
    let i = 0;
    for (const hexByte of hex.match(/.{2}/g).reverse()) {
      bytes.set([parseInt(hexByte, 16)], i++);
      value >>= EIGHT;
    }
    return fromByteArray(bytes);
  }
  function slowBase64ToBigInt(encoded) {
    const integerBytes = toByteArray(encoded);
    if (integerBytes.byteLength !== 8) {
      throw new Error(
        `Received ${integerBytes.byteLength} bytes, expected 8 for $integer`
      );
    }
    let value = ZERO;
    let power = ZERO;
    for (const byte of integerBytes) {
      value += BigInt(byte) * TWOFIFTYSIX ** power;
      power++;
    }
    if (value > MAX_INT64) {
      value += MIN_INT64 + MIN_INT64;
    }
    return value;
  }
  function modernBigIntToBase64(value) {
    if (value < MIN_INT64 || MAX_INT64 < value) {
      throw new Error(
        `BigInt ${value} does not fit into a 64-bit signed integer.`
      );
    }
    const buffer = new ArrayBuffer(8);
    new DataView(buffer).setBigInt64(0, value, true);
    return fromByteArray(new Uint8Array(buffer));
  }
  function modernBase64ToBigInt(encoded) {
    const integerBytes = toByteArray(encoded);
    if (integerBytes.byteLength !== 8) {
      throw new Error(
        `Received ${integerBytes.byteLength} bytes, expected 8 for $integer`
      );
    }
    const intBytesView = new DataView(integerBytes.buffer);
    return intBytesView.getBigInt64(0, true);
  }
  var bigIntToBase64 = DataView.prototype.setBigInt64 ? modernBigIntToBase64 : slowBigIntToBase64;
  var base64ToBigInt = DataView.prototype.getBigInt64 ? modernBase64ToBigInt : slowBase64ToBigInt;
  var MAX_IDENTIFIER_LEN = 1024;
  function validateObjectField(k) {
    if (k.length > MAX_IDENTIFIER_LEN) {
      throw new Error(
        `Field name ${k} exceeds maximum field name length ${MAX_IDENTIFIER_LEN}.`
      );
    }
    if (k.startsWith("$")) {
      throw new Error(`Field name ${k} starts with a '$', which is reserved.`);
    }
    for (let i = 0; i < k.length; i += 1) {
      const charCode = k.charCodeAt(i);
      if (charCode < 32 || charCode >= 127) {
        throw new Error(
          `Field name ${k} has invalid character '${k[i]}': Field names can only contain non-control ASCII characters`
        );
      }
    }
  }
  function jsonToConvex(value) {
    if (value === null) {
      return value;
    }
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "number") {
      return value;
    }
    if (typeof value === "string") {
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((value2) => jsonToConvex(value2));
    }
    if (typeof value !== "object") {
      throw new Error(`Unexpected type of ${value}`);
    }
    const entries = Object.entries(value);
    if (entries.length === 1) {
      const key = entries[0][0];
      if (key === "$bytes") {
        if (typeof value.$bytes !== "string") {
          throw new Error(`Malformed $bytes field on ${value}`);
        }
        return toByteArray(value.$bytes).buffer;
      }
      if (key === "$integer") {
        if (typeof value.$integer !== "string") {
          throw new Error(`Malformed $integer field on ${value}`);
        }
        return base64ToBigInt(value.$integer);
      }
      if (key === "$float") {
        if (typeof value.$float !== "string") {
          throw new Error(`Malformed $float field on ${value}`);
        }
        const floatBytes = toByteArray(value.$float);
        if (floatBytes.byteLength !== 8) {
          throw new Error(
            `Received ${floatBytes.byteLength} bytes, expected 8 for $float`
          );
        }
        const floatBytesView = new DataView(floatBytes.buffer);
        const float = floatBytesView.getFloat64(0, LITTLE_ENDIAN);
        if (!isSpecial(float)) {
          throw new Error(`Float ${float} should be encoded as a number`);
        }
        return float;
      }
      if (key === "$commitTs") {
        if (value.$commitTs !== null) {
          throw new Error(`Malformed $commitTs field on ${value}`);
        }
        return commitTsPlaceholder;
      }
      if (key === "$set") {
        throw new Error(
          `Received a Set which is no longer supported as a Convex type.`
        );
      }
      if (key === "$map") {
        throw new Error(
          `Received a Map which is no longer supported as a Convex type.`
        );
      }
    }
    const out = {};
    for (const [k, v2] of Object.entries(value)) {
      validateObjectField(k);
      out[k] = jsonToConvex(v2);
    }
    return out;
  }
  var MAX_VALUE_FOR_ERROR_LEN = 16384;
  function stringifyValueForError(value) {
    const str = JSON.stringify(value, (_key, value2) => {
      if (value2 === void 0) {
        return "undefined";
      }
      if (typeof value2 === "function") {
        return "[Function]";
      }
      if (typeof value2 === "symbol") {
        return String(value2);
      }
      if (typeof value2 === "bigint") {
        return `${value2.toString()}n`;
      }
      return value2;
    });
    if (str.length > MAX_VALUE_FOR_ERROR_LEN) {
      const rest = "[...truncated]";
      let truncateAt = MAX_VALUE_FOR_ERROR_LEN - rest.length;
      const codePoint = str.codePointAt(truncateAt - 1);
      if (codePoint !== void 0 && codePoint > 65535) {
        truncateAt -= 1;
      }
      return str.substring(0, truncateAt) + rest;
    }
    return str;
  }
  function convexToJsonInternal(value, originalValue, context, includeTopLevelUndefined) {
    if (value === void 0) {
      const contextText = context && ` (present at path ${context} in original object ${stringifyValueForError(
        originalValue
      )})`;
      throw new Error(
        `undefined is not a valid Convex value${contextText}. To learn about Convex's supported types, see https://docs.convex.dev/using/types.`
      );
    }
    if (value === null) {
      return value;
    }
    if (typeof value === "bigint") {
      if (value < MIN_INT64 || MAX_INT64 < value) {
        throw new Error(
          `BigInt ${value} does not fit into a 64-bit signed integer.`
        );
      }
      return { $integer: bigIntToBase64(value) };
    }
    if (typeof value === "number") {
      if (isSpecial(value)) {
        const buffer = new ArrayBuffer(8);
        new DataView(buffer).setFloat64(0, value, LITTLE_ENDIAN);
        return { $float: fromByteArray(new Uint8Array(buffer)) };
      } else {
        return value;
      }
    }
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      return value;
    }
    if (value instanceof ArrayBuffer) {
      return { $bytes: fromByteArray(new Uint8Array(value)) };
    }
    if (value instanceof CommitTsPlaceholder) {
      return { $commitTs: null };
    }
    if (Array.isArray(value)) {
      return value.map(
        (value2, i) => convexToJsonInternal(value2, originalValue, context + `[${i}]`, false)
      );
    }
    if (value instanceof Set) {
      throw new Error(
        errorMessageForUnsupportedType(context, "Set", [...value], originalValue)
      );
    }
    if (value instanceof Map) {
      throw new Error(
        errorMessageForUnsupportedType(context, "Map", [...value], originalValue)
      );
    }
    if (!isSimpleObject(value)) {
      const theType = value?.constructor?.name;
      const typeName = theType ? `${theType} ` : "";
      throw new Error(
        errorMessageForUnsupportedType(context, typeName, value, originalValue)
      );
    }
    const out = {};
    const entries = Object.entries(value);
    entries.sort(([k1, _v1], [k2, _v2]) => k1 === k2 ? 0 : k1 < k2 ? -1 : 1);
    for (const [k, v2] of entries) {
      if (v2 !== void 0) {
        validateObjectField(k);
        out[k] = convexToJsonInternal(v2, originalValue, context + `.${k}`, false);
      } else if (includeTopLevelUndefined) {
        validateObjectField(k);
        out[k] = convexOrUndefinedToJsonInternal(
          v2,
          originalValue,
          context + `.${k}`
        );
      }
    }
    return out;
  }
  function errorMessageForUnsupportedType(context, typeName, value, originalValue) {
    if (context) {
      return `${typeName}${stringifyValueForError(
        value
      )} is not a supported Convex type (present at path ${context} in original object ${stringifyValueForError(
        originalValue
      )}). To learn about Convex's supported types, see https://docs.convex.dev/using/types.`;
    } else {
      return `${typeName}${stringifyValueForError(
        value
      )} is not a supported Convex type.`;
    }
  }
  function convexOrUndefinedToJsonInternal(value, originalValue, context) {
    if (value === void 0) {
      return { $undefined: null };
    } else {
      if (originalValue === void 0) {
        throw new Error(
          `Programming error. Current value is ${stringifyValueForError(
            value
          )} but original value is undefined`
        );
      }
      return convexToJsonInternal(value, originalValue, context, false);
    }
  }
  function convexToJson(value) {
    return convexToJsonInternal(value, value, "", false);
  }

  // node_modules/convex/dist/esm/values/validators.js
  var __defProp2 = Object.defineProperty;
  var __defNormalProp2 = (obj, key, value) => key in obj ? __defProp2(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField2 = (obj, key, value) => __defNormalProp2(obj, typeof key !== "symbol" ? key + "" : key, value);
  var UNDEFINED_VALIDATOR_ERROR_URL = "https://docs.convex.dev/error#undefined-validator";
  function throwUndefinedValidatorError(context, fieldName) {
    const fieldInfo = fieldName !== void 0 ? ` for field "${fieldName}"` : "";
    throw new Error(
      `A validator is undefined${fieldInfo} in ${context}. This is often caused by circular imports. See ${UNDEFINED_VALIDATOR_ERROR_URL} for details.`
    );
  }
  var BaseValidator = class {
    constructor({ isOptional }) {
      __publicField2(this, "type");
      __publicField2(this, "fieldPaths");
      __publicField2(this, "isOptional");
      __publicField2(this, "isConvexValidator");
      this.isOptional = isOptional;
      this.isConvexValidator = true;
    }
  };
  var VId = class _VId extends BaseValidator {
    /**
     * Usually you'd use `v.id(tableName)` instead.
     */
    constructor({
      isOptional,
      tableName
    }) {
      super({ isOptional });
      __publicField2(this, "tableName");
      __publicField2(this, "kind", "id");
      if (typeof tableName !== "string") {
        throw new Error("v.id(tableName) requires a string");
      }
      this.tableName = tableName;
    }
    /** @internal */
    get json() {
      return { type: "id", tableName: this.tableName };
    }
    /** Allow this field to be validated as absent. */
    optional() {
      return new _VId({
        isOptional: "optional",
        tableName: this.tableName
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VFloat64 = class _VFloat64 extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "float64");
    }
    /** @internal */
    get json() {
      return { type: "number" };
    }
    /** Allow this field to be validated as absent. */
    optional() {
      return new _VFloat64({
        isOptional: "optional"
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VInt64 = class _VInt64 extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "int64");
    }
    /** @internal */
    get json() {
      return { type: "bigint" };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VInt64({ isOptional: "optional" });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VCommitTs = class _VCommitTs extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "commitTs");
    }
    /** @internal */
    get json() {
      return { type: this.kind };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VCommitTs({
        isOptional: "optional"
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VFunction = class _VFunction extends BaseValidator {
    constructor({
      isOptional,
      fnType,
      args,
      returns
    }) {
      super({ isOptional });
      __publicField2(this, "kind", "function");
      __publicField2(this, "fnType");
      __publicField2(this, "args");
      __publicField2(this, "returns");
      this.fnType = fnType;
      this.args = args;
      this.returns = returns;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        ...this.fnType === void 0 ? {} : { fnType: this.fnType },
        ...this.args === void 0 ? {} : { args: this.args.json },
        ...this.returns === void 0 ? {} : { returns: this.returns.json }
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VFunction({
        isOptional: "optional",
        fnType: this.fnType,
        args: this.args,
        returns: this.returns
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VBoolean = class _VBoolean extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "boolean");
    }
    /** @internal */
    get json() {
      return { type: this.kind };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VBoolean({
        isOptional: "optional"
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VBytes = class _VBytes extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "bytes");
    }
    /** @internal */
    get json() {
      return { type: this.kind };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VBytes({ isOptional: "optional" });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VString = class _VString extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "string");
    }
    /** @internal */
    get json() {
      return { type: this.kind };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VString({
        isOptional: "optional"
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VNull = class _VNull extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "null");
    }
    /** @internal */
    get json() {
      return { type: this.kind };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VNull({ isOptional: "optional" });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VAny = class _VAny extends BaseValidator {
    constructor() {
      super(...arguments);
      __publicField2(this, "kind", "any");
    }
    /** @internal */
    get json() {
      return {
        type: this.kind
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VAny({
        isOptional: "optional"
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VObject = class _VObject extends BaseValidator {
    /**
     * Usually you'd use `v.object({ ... })` instead.
     */
    constructor({
      isOptional,
      fields
    }) {
      super({ isOptional });
      __publicField2(this, "fields");
      __publicField2(this, "kind", "object");
      globalThis.Object.entries(fields).forEach(([fieldName, validator]) => {
        if (validator === void 0) {
          throwUndefinedValidatorError("v.object()", fieldName);
        }
        if (!validator.isConvexValidator) {
          throw new Error("v.object() entries must be validators");
        }
      });
      this.fields = fields;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        value: globalThis.Object.fromEntries(
          globalThis.Object.entries(this.fields).map(([k, v2]) => [
            k,
            {
              fieldType: v2.json,
              optional: v2.isOptional === "optional" ? true : false
            }
          ])
        )
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VObject({
        isOptional: "optional",
        fields: this.fields
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
    /**
     * Create a new VObject with the specified fields omitted.
     * @param fields The field names to omit from this VObject.
     */
    omit(...fields) {
      const newFields = { ...this.fields };
      for (const field of fields) {
        delete newFields[field];
      }
      return new _VObject({
        isOptional: this.isOptional,
        fields: newFields
      });
    }
    /**
     * Create a new VObject with only the specified fields.
     * @param fields The field names to pick from this VObject.
     */
    pick(...fields) {
      const newFields = {};
      for (const field of fields) {
        newFields[field] = this.fields[field];
      }
      return new _VObject({
        isOptional: this.isOptional,
        fields: newFields
      });
    }
    /**
     * Create a new VObject with all fields marked as optional.
     */
    partial() {
      const newFields = {};
      for (const [key, validator] of globalThis.Object.entries(this.fields)) {
        newFields[key] = validator.asOptional();
      }
      return new _VObject({
        isOptional: this.isOptional,
        fields: newFields
      });
    }
    /**
     * Create a new VObject with additional fields merged in.
     * @param fields An object with additional validators to merge into this VObject.
     */
    extend(fields) {
      return new _VObject({
        isOptional: this.isOptional,
        fields: { ...this.fields, ...fields }
      });
    }
  };
  var VLiteral = class _VLiteral extends BaseValidator {
    /**
     * Usually you'd use `v.literal(value)` instead.
     */
    constructor({ isOptional, value }) {
      super({ isOptional });
      __publicField2(this, "value");
      __publicField2(this, "kind", "literal");
      if (typeof value !== "string" && typeof value !== "boolean" && typeof value !== "number" && typeof value !== "bigint") {
        throw new Error("v.literal(value) must be a string, number, or boolean");
      }
      this.value = value;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        value: convexToJson(this.value)
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VLiteral({
        isOptional: "optional",
        value: this.value
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VArray = class _VArray extends BaseValidator {
    /**
     * Usually you'd use `v.array(element)` instead.
     */
    constructor({
      isOptional,
      element
    }) {
      super({ isOptional });
      __publicField2(this, "element");
      __publicField2(this, "kind", "array");
      if (element === void 0) {
        throwUndefinedValidatorError("v.array()");
      }
      this.element = element;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        value: this.element.json
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VArray({
        isOptional: "optional",
        element: this.element
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VRecord = class _VRecord extends BaseValidator {
    /**
     * Usually you'd use `v.record(key, value)` instead.
     */
    constructor({
      isOptional,
      key,
      value
    }) {
      super({ isOptional });
      __publicField2(this, "key");
      __publicField2(this, "value");
      __publicField2(this, "kind", "record");
      if (key === void 0) {
        throwUndefinedValidatorError("v.record()", "key");
      }
      if (value === void 0) {
        throwUndefinedValidatorError("v.record()", "value");
      }
      if (key.isOptional === "optional") {
        throw new Error("Record validator cannot have optional keys");
      }
      if (value.isOptional === "optional") {
        throw new Error("Record validator cannot have optional values");
      }
      if (!key.isConvexValidator || !value.isConvexValidator) {
        throw new Error("Key and value of v.record() must be validators");
      }
      this.key = key;
      this.value = value;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        // This cast is needed because TypeScript thinks the key type is too wide
        keys: this.key.json,
        values: {
          fieldType: this.value.json,
          optional: false
        }
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VRecord({
        isOptional: "optional",
        key: this.key,
        value: this.value
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };
  var VUnion = class _VUnion extends BaseValidator {
    /**
     * Usually you'd use `v.union(...members)` instead.
     */
    constructor({ isOptional, members }) {
      super({ isOptional });
      __publicField2(this, "members");
      __publicField2(this, "kind", "union");
      members.forEach((member, index) => {
        if (member === void 0) {
          throwUndefinedValidatorError("v.union()", `member at index ${index}`);
        }
        if (!member.isConvexValidator) {
          throw new Error("All members of v.union() must be validators");
        }
      });
      this.members = members;
    }
    /** @internal */
    get json() {
      return {
        type: this.kind,
        value: this.members.map((v2) => v2.json)
      };
    }
    /** Allow this validated field to be absent. */
    optional() {
      return new _VUnion({
        isOptional: "optional",
        members: this.members
      });
    }
    /** @internal */
    asOptional() {
      return this.optional();
    }
  };

  // node_modules/convex/dist/esm/values/validator.js
  function isValidator(v2) {
    return v2?.isConvexValidator === true;
  }
  function asObjectValidator(obj) {
    if (isValidator(obj)) {
      return obj;
    } else {
      return v.object(obj);
    }
  }
  var v = {
    /**
     * Validates that the value is a document ID for the given table.
     *
     * IDs are strings at runtime but are typed as `Id<"tableName">` in
     * TypeScript for type safety.
     *
     * @example
     * ```typescript
     * args: { userId: v.id("users") }
     * ```
     *
     * @param tableName The name of the table.
     */
    id: (tableName) => {
      return new VId({
        isOptional: "required",
        tableName
      });
    },
    /**
     * Validates that the value is `null`.
     *
     * Use `returns: v.null()` for functions that don't return a meaningful value.
     * JavaScript `undefined` is not a valid Convex value, it is automatically
     * converted to `null`.
     */
    null: () => {
      return new VNull({ isOptional: "required" });
    },
    /**
     * Validates that the value is a JavaScript `number` (Convex Float64).
     *
     * Supports all IEEE-754 double-precision floating point numbers including
     * NaN and Infinity.
     *
     * Alias for `v.float64()`.
     */
    number: () => {
      return new VFloat64({ isOptional: "required" });
    },
    /**
     * Validates that the value is a JavaScript `number` (Convex Float64).
     *
     * Supports all IEEE-754 double-precision floating point numbers.
     */
    float64: () => {
      return new VFloat64({ isOptional: "required" });
    },
    /**
     * @deprecated Use `v.int64()` instead.
     */
    bigint: () => {
      return new VInt64({ isOptional: "required" });
    },
    /**
     * Validates that the value is a JavaScript `bigint` (Convex Int64).
     *
     * Supports BigInts between -2^63 and 2^63-1.
     *
     * @example
     * ```typescript
     * args: { timestamp: v.int64() }
     * // Usage: createDoc({ timestamp: 1234567890n })
     * ```
     */
    int64: () => {
      return new VInt64({ isOptional: "required" });
    },
    /**
     * Validates that the value is a commit timestamp: an int64 (`bigint`)
     * assigned from the transaction's commit timestamp.
     *
     * An index on a field with this validator orders documents by commit order.
     * Accepts any int64 value; write `db.vars.commitTs` to have the field
     * resolve to the commit timestamp when the mutation commits.
     */
    commitTs: () => {
      return new VCommitTs({ isOptional: "required" });
    },
    /**
     * Validates that the value is a function handle, as returned by
     * {@link server.createFunctionHandle}. The validated type is a
     * {@link server.FunctionHandle_future}.
     *
     * Note that this does not validate that the function handle is for a valid function at runtime, as functions may be deleted during code push.
     *
     * The `fnType`, `args`, and `returns` provide types for typechecking and codegen. They will not be enforced at runtime.
     *
     * @example
     * ```typescript
     * args: {
     *   onComplete: v.function({
     *     fnType: "mutation",
     *     args: { jobId: v.string() },
     *     returns: v.null(),
     *   }),
     * }
     * ```
     */
    function: (signature) => {
      return new VFunction({
        isOptional: "required",
        fnType: signature?.fnType,
        args: signature?.args && asObjectValidator(signature.args),
        returns: signature?.returns && asObjectValidator(signature.returns)
      });
    },
    /**
     * Validates that the value is a `boolean`.
     */
    boolean: () => {
      return new VBoolean({ isOptional: "required" });
    },
    /**
     * Validates that the value is a `string`.
     *
     * Strings are stored as UTF-8 and their storage size is calculated as their
     * UTF-8 encoded size.
     */
    string: () => {
      return new VString({ isOptional: "required" });
    },
    /**
     * Validates that the value is an `ArrayBuffer` (Convex Bytes).
     *
     * Use for binary data.
     */
    bytes: () => {
      return new VBytes({ isOptional: "required" });
    },
    /**
     * Validates that the value is exactly equal to the given literal.
     *
     * Useful for discriminated unions and enum-like patterns.
     *
     * @example
     * ```typescript
     * // Discriminated union pattern:
     * v.union(
     *   v.object({ kind: v.literal("error"), message: v.string() }),
     *   v.object({ kind: v.literal("success"), value: v.number() }),
     * )
     * ```
     *
     * @param literal The literal value to compare against.
     */
    literal: (literal) => {
      return new VLiteral({ isOptional: "required", value: literal });
    },
    /**
     * Validates that the value is an `Array` where every element matches the
     * given validator.
     *
     * Arrays can have at most 8192 elements.
     *
     * @example
     * ```typescript
     * args: { tags: v.array(v.string()) }
     * args: { coordinates: v.array(v.number()) }
     * args: { items: v.array(v.object({ name: v.string(), qty: v.number() })) }
     * ```
     *
     * @param element The validator for the elements of the array.
     */
    array: (element) => {
      return new VArray({ isOptional: "required", element });
    },
    /**
     * Validates that the value is an `Object` with the specified properties.
     *
     * Objects can have at most 1024 entries. Field names must be non-empty and
     * must not start with `"$"` or `"_"` (`_` is reserved for system fields
     * like `_id` and `_creationTime`; `$` is reserved for Convex internal use).
     *
     * @example
     * ```typescript
     * args: {
     *   user: v.object({
     *     name: v.string(),
     *     email: v.string(),
     *     age: v.optional(v.number()),
     *   })
     * }
     * ```
     *
     * @param fields An object mapping property names to their validators.
     */
    object: (fields) => {
      return new VObject({ isOptional: "required", fields });
    },
    /**
     * Validates that the value is a `Record` (object with dynamic keys).
     *
     * Records are objects at runtime but allow dynamic keys, unlike `v.object()`
     * which requires known property names. Keys must be ASCII characters only,
     * non-empty, and not start with `"$"` or `"_"`.
     *
     * @example
     * ```typescript
     * // Map of user IDs to scores:
     * args: { scores: v.record(v.id("users"), v.number()) }
     *
     * // Map of string keys to string values:
     * args: { metadata: v.record(v.string(), v.string()) }
     * ```
     *
     * @param keys The validator for the keys of the record.
     * @param values The validator for the values of the record.
     */
    record: (keys, values) => {
      return new VRecord({
        isOptional: "required",
        key: keys,
        value: values
      });
    },
    /**
     * Validates that the value matches at least one of the given validators.
     *
     * @example
     * ```typescript
     * // Allow string or number:
     * args: { value: v.union(v.string(), v.number()) }
     *
     * // Discriminated union (recommended pattern):
     * v.union(
     *   v.object({ kind: v.literal("text"), body: v.string() }),
     *   v.object({ kind: v.literal("image"), url: v.string() }),
     * )
     *
     * // Nullable value:
     * returns: v.union(v.object({ ... }), v.null())
     * ```
     *
     * @param members The validators to match against.
     */
    union: (...members) => {
      return new VUnion({
        isOptional: "required",
        members
      });
    },
    /**
     * A validator that accepts any Convex value without validation.
     *
     * Prefer using specific validators when possible for better type safety
     * and runtime validation.
     */
    any: () => {
      return new VAny({ isOptional: "required" });
    },
    /**
     * Makes a property optional in an object validator.
     *
     * An optional property can be omitted entirely when creating a document or
     * calling a function. This is different from `v.nullable()` which requires
     * the property to be present but allows `null`.
     *
     * @example
     * ```typescript
     * v.object({
     *   name: v.string(),              // required
     *   nickname: v.optional(v.string()), // can be omitted
     * })
     *
     * // Valid: { name: "Alice" }
     * // Valid: { name: "Alice", nickname: "Ali" }
     * // Invalid: { name: "Alice", nickname: null }  - use v.nullable() for this
     * ```
     *
     * @param value The property value validator to make optional.
     */
    optional: (value) => {
      return value.asOptional();
    },
    /**
     * Allows a value to be either the given type or `null`.
     *
     * This is shorthand for `v.union(value, v.null())`. Unlike `v.optional()`,
     * the property must still be present, but may be `null`.
     *
     * @example
     * ```typescript
     * v.object({
     *   name: v.string(),
     *   deletedAt: v.nullable(v.number()), // must be present, can be null
     * })
     *
     * // Valid: { name: "Alice", deletedAt: null }
     * // Valid: { name: "Alice", deletedAt: 1234567890 }
     * // Invalid: { name: "Alice" }  - deletedAt is required
     * ```
     */
    nullable: (value) => {
      return v.union(value, v.null());
    }
  };

  // node_modules/convex/dist/esm/values/errors.js
  var __defProp3 = Object.defineProperty;
  var __defNormalProp3 = (obj, key, value) => key in obj ? __defProp3(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField3 = (obj, key, value) => __defNormalProp3(obj, typeof key !== "symbol" ? key + "" : key, value);
  var _a;
  var _b;
  var IDENTIFYING_FIELD = Symbol.for("ConvexError");
  var ConvexError = class extends (_b = Error, _a = IDENTIFYING_FIELD, _b) {
    constructor(data) {
      super(typeof data === "string" ? data : stringifyValueForError(data));
      __publicField3(this, "name", "ConvexError");
      __publicField3(this, "data");
      __publicField3(this, _a, true);
      this.data = data;
    }
  };

  // node_modules/convex/dist/esm/values/compare_utf8.js
  var arr = () => Array.from({ length: 4 }, () => 0);
  var aBytes = arr();
  var bBytes = arr();

  // node_modules/convex/dist/esm/browser/logging.js
  var __defProp4 = Object.defineProperty;
  var __defNormalProp4 = (obj, key, value) => key in obj ? __defProp4(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField4 = (obj, key, value) => __defNormalProp4(obj, typeof key !== "symbol" ? key + "" : key, value);
  var INFO_COLOR = "color:rgb(0, 145, 255)";
  function prefix_for_source(source) {
    switch (source) {
      case "query":
        return "Q";
      case "mutation":
        return "M";
      case "action":
        return "A";
      case "any":
        return "?";
    }
  }
  var DefaultLogger = class {
    constructor(options) {
      __publicField4(this, "_onLogLineFuncs");
      __publicField4(this, "_verbose");
      this._onLogLineFuncs = {};
      this._verbose = options.verbose;
    }
    addLogLineListener(func) {
      let id = Math.random().toString(36).substring(2, 15);
      for (let i = 0; i < 10; i++) {
        if (this._onLogLineFuncs[id] === void 0) {
          break;
        }
        id = Math.random().toString(36).substring(2, 15);
      }
      this._onLogLineFuncs[id] = func;
      return () => {
        delete this._onLogLineFuncs[id];
      };
    }
    logVerbose(...args) {
      if (this._verbose) {
        for (const func of Object.values(this._onLogLineFuncs)) {
          func("debug", `${(/* @__PURE__ */ new Date()).toISOString()}`, ...args);
        }
      }
    }
    log(...args) {
      for (const func of Object.values(this._onLogLineFuncs)) {
        func("info", ...args);
      }
    }
    warn(...args) {
      for (const func of Object.values(this._onLogLineFuncs)) {
        func("warn", ...args);
      }
    }
    error(...args) {
      for (const func of Object.values(this._onLogLineFuncs)) {
        func("error", ...args);
      }
    }
  };
  function instantiateDefaultLogger(options) {
    const logger = new DefaultLogger(options);
    logger.addLogLineListener((level, ...args) => {
      switch (level) {
        case "debug":
          console.debug(...args);
          break;
        case "info":
          console.log(...args);
          break;
        case "warn":
          console.warn(...args);
          break;
        case "error":
          console.error(...args);
          break;
        default: {
          level;
          console.log(...args);
        }
      }
    });
    return logger;
  }
  function instantiateNoopLogger(options) {
    return new DefaultLogger(options);
  }
  function logForFunction(logger, type, source, udfPath, message) {
    const prefix = prefix_for_source(source);
    if (typeof message === "object") {
      message = `ConvexError ${JSON.stringify(message.errorData, null, 2)}`;
    }
    if (type === "info") {
      const match = message.match(/^\[.*?\] /);
      if (match === null) {
        logger.error(
          `[CONVEX ${prefix}(${udfPath})] Could not parse console.log`
        );
        return;
      }
      const level = message.slice(1, match[0].length - 2);
      const args = message.slice(match[0].length);
      logger.log(`%c[CONVEX ${prefix}(${udfPath})] [${level}]`, INFO_COLOR, args);
    } else {
      logger.error(`[CONVEX ${prefix}(${udfPath})] ${message}`);
    }
  }
  function logFatalError(logger, message) {
    const errorMessage = `[CONVEX FATAL ERROR] ${message}`;
    logger.error(errorMessage);
    return new Error(errorMessage);
  }
  function createHybridErrorStacktrace(source, udfPath, result) {
    const prefix = prefix_for_source(source);
    return `[CONVEX ${prefix}(${udfPath})] ${result.errorMessage}
  Called by client`;
  }
  function forwardData(result, error) {
    error.data = result.errorData;
    return error;
  }

  // node_modules/convex/dist/esm/browser/sync/udf_path_utils.js
  function canonicalizeUdfPath(udfPath) {
    const pieces = udfPath.split(":");
    let moduleName;
    let functionName2;
    if (pieces.length === 1) {
      moduleName = pieces[0];
      functionName2 = "default";
    } else {
      moduleName = pieces.slice(0, pieces.length - 1).join(":");
      functionName2 = pieces[pieces.length - 1];
    }
    if (moduleName.endsWith(".js")) {
      moduleName = moduleName.slice(0, -3);
    }
    return `${moduleName}:${functionName2}`;
  }
  function serializePathAndArgs(udfPath, args) {
    return JSON.stringify({
      udfPath: canonicalizeUdfPath(udfPath),
      args: convexToJson(args)
    });
  }
  function serializePaginatedPathAndArgs(udfPath, args, options) {
    const { initialNumItems, id } = options;
    const result = JSON.stringify({
      type: "paginated",
      udfPath: canonicalizeUdfPath(udfPath),
      args: convexToJson(args),
      options: convexToJson({ initialNumItems, id })
    });
    return result;
  }
  function serializedQueryTokenIsPaginated(token) {
    return JSON.parse(token).type === "paginated";
  }

  // node_modules/convex/dist/esm/browser/sync/local_state.js
  var __defProp5 = Object.defineProperty;
  var __defNormalProp5 = (obj, key, value) => key in obj ? __defProp5(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField5 = (obj, key, value) => __defNormalProp5(obj, typeof key !== "symbol" ? key + "" : key, value);
  var LocalSyncState = class {
    constructor() {
      __publicField5(this, "nextQueryId");
      __publicField5(this, "querySetVersion");
      __publicField5(this, "querySet");
      __publicField5(this, "queryIdToToken");
      __publicField5(this, "identityVersion");
      __publicField5(this, "auth");
      __publicField5(this, "outstandingQueriesOlderThanRestart");
      __publicField5(this, "outstandingAuthOlderThanRestart");
      __publicField5(this, "paused");
      __publicField5(this, "pendingQuerySetModifications");
      this.nextQueryId = 0;
      this.querySetVersion = 0;
      this.identityVersion = 0;
      this.querySet = /* @__PURE__ */ new Map();
      this.queryIdToToken = /* @__PURE__ */ new Map();
      this.outstandingQueriesOlderThanRestart = /* @__PURE__ */ new Set();
      this.outstandingAuthOlderThanRestart = false;
      this.paused = false;
      this.pendingQuerySetModifications = /* @__PURE__ */ new Map();
    }
    hasSyncedPastLastReconnect() {
      return this.outstandingQueriesOlderThanRestart.size === 0 && !this.outstandingAuthOlderThanRestart;
    }
    markAuthCompletion() {
      this.outstandingAuthOlderThanRestart = false;
    }
    subscribe(udfPath, args, journal, componentPath) {
      const canonicalizedUdfPath = canonicalizeUdfPath(udfPath);
      const queryToken = serializePathAndArgs(canonicalizedUdfPath, args);
      const existingEntry = this.querySet.get(queryToken);
      if (existingEntry !== void 0) {
        existingEntry.numSubscribers += 1;
        return {
          queryToken,
          modification: null,
          unsubscribe: () => this.removeSubscriber(queryToken)
        };
      } else {
        const queryId = this.nextQueryId++;
        const query = {
          id: queryId,
          canonicalizedUdfPath,
          args,
          numSubscribers: 1,
          journal,
          componentPath
        };
        this.querySet.set(queryToken, query);
        this.queryIdToToken.set(queryId, queryToken);
        const baseVersion = this.querySetVersion;
        const newVersion = this.querySetVersion + 1;
        const add = {
          type: "Add",
          queryId,
          udfPath: canonicalizedUdfPath,
          args: [convexToJson(args)],
          journal,
          componentPath
        };
        if (this.paused) {
          this.pendingQuerySetModifications.set(queryId, add);
        } else {
          this.querySetVersion = newVersion;
        }
        const modification = {
          type: "ModifyQuerySet",
          baseVersion,
          newVersion,
          modifications: [add]
        };
        return {
          queryToken,
          modification,
          unsubscribe: () => this.removeSubscriber(queryToken)
        };
      }
    }
    transition(transition) {
      for (const modification of transition.modifications) {
        switch (modification.type) {
          case "QueryUpdated":
          case "QueryFailed": {
            this.outstandingQueriesOlderThanRestart.delete(modification.queryId);
            const journal = modification.journal;
            if (journal !== void 0) {
              const queryToken = this.queryIdToToken.get(modification.queryId);
              if (queryToken !== void 0) {
                this.querySet.get(queryToken).journal = journal;
              }
            }
            break;
          }
          case "QueryRemoved": {
            this.outstandingQueriesOlderThanRestart.delete(modification.queryId);
            break;
          }
          default: {
            modification;
            throw new Error(`Invalid modification ${modification.type}`);
          }
        }
      }
    }
    queryId(udfPath, args) {
      const canonicalizedUdfPath = canonicalizeUdfPath(udfPath);
      const queryToken = serializePathAndArgs(canonicalizedUdfPath, args);
      const existingEntry = this.querySet.get(queryToken);
      if (existingEntry !== void 0) {
        return existingEntry.id;
      }
      return null;
    }
    isCurrentOrNewerAuthVersion(version2) {
      return version2 >= this.identityVersion;
    }
    getAuth() {
      return this.auth;
    }
    setAuth(value) {
      this.auth = {
        tokenType: "User",
        value
      };
      const baseVersion = this.identityVersion;
      if (!this.paused) {
        this.identityVersion = baseVersion + 1;
      }
      return {
        type: "Authenticate",
        baseVersion,
        ...this.auth
      };
    }
    setAdminAuth(value, actingAs) {
      const auth = {
        tokenType: "Admin",
        value,
        impersonating: actingAs
      };
      this.auth = auth;
      const baseVersion = this.identityVersion;
      if (!this.paused) {
        this.identityVersion = baseVersion + 1;
      }
      return {
        type: "Authenticate",
        baseVersion,
        ...auth
      };
    }
    clearAuth() {
      this.auth = void 0;
      this.markAuthCompletion();
      const baseVersion = this.identityVersion;
      if (!this.paused) {
        this.identityVersion = baseVersion + 1;
      }
      return {
        type: "Authenticate",
        tokenType: "None",
        baseVersion
      };
    }
    hasAuth() {
      return !!this.auth;
    }
    isNewAuth(value) {
      return this.auth?.value !== value;
    }
    queryPath(queryId) {
      const pathAndArgs = this.queryIdToToken.get(queryId);
      if (pathAndArgs) {
        return this.querySet.get(pathAndArgs).canonicalizedUdfPath;
      }
      return null;
    }
    queryArgs(queryId) {
      const pathAndArgs = this.queryIdToToken.get(queryId);
      if (pathAndArgs) {
        return this.querySet.get(pathAndArgs).args;
      }
      return null;
    }
    queryToken(queryId) {
      return this.queryIdToToken.get(queryId) ?? null;
    }
    queryJournal(queryToken) {
      return this.querySet.get(queryToken)?.journal;
    }
    restart() {
      this.unpause();
      this.outstandingQueriesOlderThanRestart.clear();
      const modifications = [];
      for (const localQuery of this.querySet.values()) {
        const add = {
          type: "Add",
          queryId: localQuery.id,
          udfPath: localQuery.canonicalizedUdfPath,
          args: [convexToJson(localQuery.args)],
          journal: localQuery.journal,
          componentPath: localQuery.componentPath
        };
        modifications.push(add);
        this.outstandingQueriesOlderThanRestart.add(localQuery.id);
      }
      this.querySetVersion = 1;
      const querySet = {
        type: "ModifyQuerySet",
        baseVersion: 0,
        newVersion: 1,
        modifications
      };
      if (!this.auth) {
        this.identityVersion = 0;
        return [querySet, void 0];
      }
      this.outstandingAuthOlderThanRestart = true;
      const authenticate = {
        type: "Authenticate",
        baseVersion: 0,
        ...this.auth
      };
      this.identityVersion = 1;
      return [querySet, authenticate];
    }
    pause() {
      this.paused = true;
    }
    resume() {
      const querySet = this.pendingQuerySetModifications.size > 0 ? {
        type: "ModifyQuerySet",
        baseVersion: this.querySetVersion,
        newVersion: ++this.querySetVersion,
        modifications: Array.from(
          this.pendingQuerySetModifications.values()
        )
      } : void 0;
      const authenticate = this.auth !== void 0 ? {
        type: "Authenticate",
        baseVersion: this.identityVersion++,
        ...this.auth
      } : void 0;
      this.unpause();
      return [querySet, authenticate];
    }
    unpause() {
      this.paused = false;
      this.pendingQuerySetModifications.clear();
    }
    removeSubscriber(queryToken) {
      const localQuery = this.querySet.get(queryToken);
      if (localQuery.numSubscribers > 1) {
        localQuery.numSubscribers -= 1;
        return null;
      } else {
        this.querySet.delete(queryToken);
        this.queryIdToToken.delete(localQuery.id);
        this.outstandingQueriesOlderThanRestart.delete(localQuery.id);
        const baseVersion = this.querySetVersion;
        const newVersion = this.querySetVersion + 1;
        const remove = {
          type: "Remove",
          queryId: localQuery.id
        };
        if (this.paused) {
          if (this.pendingQuerySetModifications.has(localQuery.id)) {
            this.pendingQuerySetModifications.delete(localQuery.id);
          } else {
            this.pendingQuerySetModifications.set(localQuery.id, remove);
          }
        } else {
          this.querySetVersion = newVersion;
        }
        return {
          type: "ModifyQuerySet",
          baseVersion,
          newVersion,
          modifications: [remove]
        };
      }
    }
  };

  // node_modules/convex/dist/esm/browser/sync/request_manager.js
  var __defProp6 = Object.defineProperty;
  var __defNormalProp6 = (obj, key, value) => key in obj ? __defProp6(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField6 = (obj, key, value) => __defNormalProp6(obj, typeof key !== "symbol" ? key + "" : key, value);
  var RequestManager = class {
    constructor(logger, markConnectionStateDirty) {
      this.logger = logger;
      this.markConnectionStateDirty = markConnectionStateDirty;
      __publicField6(this, "inflightRequests");
      __publicField6(this, "requestsOlderThanRestart");
      __publicField6(this, "inflightMutationsCount", 0);
      __publicField6(this, "inflightActionsCount", 0);
      this.inflightRequests = /* @__PURE__ */ new Map();
      this.requestsOlderThanRestart = /* @__PURE__ */ new Set();
    }
    request(message, sent) {
      const result = new Promise((resolve) => {
        const status = sent ? "Requested" : "NotSent";
        this.inflightRequests.set(message.requestId, {
          message,
          status: { status, requestedAt: /* @__PURE__ */ new Date(), onResult: resolve }
        });
        if (message.type === "Mutation") {
          this.inflightMutationsCount++;
        } else if (message.type === "Action") {
          this.inflightActionsCount++;
        }
      });
      this.markConnectionStateDirty();
      return result;
    }
    /**
     * Update the state after receiving a response.
     *
     * @returns A RequestId if the request is complete and its optimistic update
     * can be dropped, null otherwise.
     */
    onResponse(response) {
      const requestInfo = this.inflightRequests.get(response.requestId);
      if (requestInfo === void 0) {
        return null;
      }
      if (requestInfo.status.status === "Completed") {
        return null;
      }
      const udfType = requestInfo.message.type === "Mutation" ? "mutation" : "action";
      const udfPath = requestInfo.message.udfPath;
      for (const line of response.logLines) {
        logForFunction(this.logger, "info", udfType, udfPath, line);
      }
      const status = requestInfo.status;
      let result;
      let onResolve;
      if (response.success) {
        result = {
          success: true,
          logLines: response.logLines,
          value: jsonToConvex(response.result)
        };
        onResolve = () => status.onResult(result);
      } else {
        const errorMessage = response.result;
        const { errorData } = response;
        logForFunction(this.logger, "error", udfType, udfPath, errorMessage);
        result = {
          success: false,
          errorMessage,
          errorData: errorData !== void 0 ? jsonToConvex(errorData) : void 0,
          logLines: response.logLines
        };
        onResolve = () => status.onResult(result);
      }
      if (response.type === "ActionResponse" || !response.success) {
        onResolve();
        this.inflightRequests.delete(response.requestId);
        this.requestsOlderThanRestart.delete(response.requestId);
        if (requestInfo.message.type === "Action") {
          this.inflightActionsCount--;
        } else if (requestInfo.message.type === "Mutation") {
          this.inflightMutationsCount--;
        }
        this.markConnectionStateDirty();
        return { requestId: response.requestId, result };
      }
      requestInfo.status = {
        status: "Completed",
        result,
        ts: response.ts,
        onResolve
      };
      return null;
    }
    // Remove and returns completed requests.
    removeCompleted(ts) {
      const completeRequests = /* @__PURE__ */ new Map();
      for (const [requestId, requestInfo] of this.inflightRequests.entries()) {
        const status = requestInfo.status;
        if (status.status === "Completed" && status.ts.lessThanOrEqual(ts)) {
          status.onResolve();
          completeRequests.set(requestId, status.result);
          if (requestInfo.message.type === "Mutation") {
            this.inflightMutationsCount--;
          } else if (requestInfo.message.type === "Action") {
            this.inflightActionsCount--;
          }
          this.inflightRequests.delete(requestId);
          this.requestsOlderThanRestart.delete(requestId);
        }
      }
      if (completeRequests.size > 0) {
        this.markConnectionStateDirty();
      }
      return completeRequests;
    }
    restart() {
      this.requestsOlderThanRestart = new Set(this.inflightRequests.keys());
      const allMessages = [];
      for (const [requestId, value] of this.inflightRequests) {
        if (value.status.status === "NotSent") {
          value.status.status = "Requested";
          allMessages.push(value.message);
          continue;
        }
        if (value.message.type === "Mutation") {
          allMessages.push(value.message);
        } else if (value.message.type === "Action") {
          this.inflightRequests.delete(requestId);
          this.requestsOlderThanRestart.delete(requestId);
          this.inflightActionsCount--;
          if (value.status.status === "Completed") {
            throw new Error("Action should never be in 'Completed' state");
          }
          value.status.onResult({
            success: false,
            errorMessage: "Connection lost while action was in flight",
            logLines: []
          });
        }
      }
      this.markConnectionStateDirty();
      return allMessages;
    }
    resume() {
      const allMessages = [];
      for (const [, value] of this.inflightRequests) {
        if (value.status.status === "NotSent") {
          value.status.status = "Requested";
          allMessages.push(value.message);
          continue;
        }
      }
      return allMessages;
    }
    /**
     * @returns true if there are any requests that have been requested but have
     * not be completed yet.
     */
    hasIncompleteRequests() {
      for (const requestInfo of this.inflightRequests.values()) {
        if (requestInfo.status.status === "Requested") {
          return true;
        }
      }
      return false;
    }
    /**
     * @returns true if there are any inflight requests, including ones that have
     * completed on the server, but have not been applied.
     */
    hasInflightRequests() {
      return this.inflightRequests.size > 0;
    }
    /**
     * @returns true if there are any inflight requests, that have been hanging around
     * since prior to the most recent restart.
     */
    hasSyncedPastLastReconnect() {
      return this.requestsOlderThanRestart.size === 0;
    }
    timeOfOldestInflightRequest() {
      if (this.inflightRequests.size === 0) {
        return null;
      }
      let oldestInflightRequest = Date.now();
      for (const request of this.inflightRequests.values()) {
        if (request.status.status !== "Completed") {
          if (request.status.requestedAt.getTime() < oldestInflightRequest) {
            oldestInflightRequest = request.status.requestedAt.getTime();
          }
        }
      }
      return new Date(oldestInflightRequest);
    }
    /**
     * @returns The number of mutations currently in flight.
     */
    inflightMutations() {
      return this.inflightMutationsCount;
    }
    /**
     * @returns The number of actions currently in flight.
     */
    inflightActions() {
      return this.inflightActionsCount;
    }
  };

  // node_modules/convex/dist/esm/server/functionName.js
  var functionName = Symbol.for("functionName");

  // node_modules/convex/dist/esm/server/components/paths.js
  var toReferencePath = Symbol.for("toReferencePath");
  function extractReferencePath(reference) {
    return reference[toReferencePath] ?? null;
  }
  function isFunctionHandle(s) {
    return s.startsWith("function://");
  }
  function getFunctionAddress(functionReference) {
    let functionAddress;
    if (typeof functionReference === "string") {
      if (isFunctionHandle(functionReference)) {
        functionAddress = { functionHandle: functionReference };
      } else {
        functionAddress = { name: functionReference };
      }
    } else if (functionReference[functionName]) {
      functionAddress = { name: functionReference[functionName] };
    } else {
      const referencePath = extractReferencePath(functionReference);
      if (!referencePath) {
        throw new Error(`${functionReference} is not a functionReference`);
      }
      functionAddress = { reference: referencePath };
    }
    return functionAddress;
  }

  // node_modules/convex/dist/esm/server/api.js
  function getFunctionName(functionReference) {
    const address = getFunctionAddress(functionReference);
    if (address.name === void 0) {
      if (address.functionHandle !== void 0) {
        throw new Error(
          `Expected function reference like "api.file.func" or "internal.file.func", but received function handle ${address.functionHandle}`
        );
      } else if (address.reference !== void 0) {
        throw new Error(
          `Expected function reference in the current component like "api.file.func" or "internal.file.func", but received reference ${address.reference}`
        );
      }
      throw new Error(
        `Expected function reference like "api.file.func" or "internal.file.func", but received ${JSON.stringify(address)}`
      );
    }
    if (typeof functionReference === "string") return functionReference;
    const name = functionReference[functionName];
    if (!name) {
      throw new Error(`${functionReference} is not a functionReference`);
    }
    return name;
  }
  function createApi(pathParts = []) {
    const handler = {
      get(_, prop) {
        if (typeof prop === "string") {
          const newParts = [...pathParts, prop];
          return createApi(newParts);
        } else if (prop === functionName) {
          if (pathParts.length < 2) {
            const found = ["api", ...pathParts].join(".");
            throw new Error(
              `API path is expected to be of the form \`api.moduleName.functionName\`. Found: \`${found}\``
            );
          }
          const path = pathParts.slice(0, -1).join("/");
          const exportName = pathParts[pathParts.length - 1];
          if (exportName === "default") {
            return path;
          } else {
            return path + ":" + exportName;
          }
        } else if (prop === Symbol.toStringTag) {
          return "FunctionReference";
        } else {
          return void 0;
        }
      }
    };
    return new Proxy({}, handler);
  }
  var anyApi = createApi();

  // node_modules/convex/dist/esm/browser/sync/optimistic_updates_impl.js
  var __defProp7 = Object.defineProperty;
  var __defNormalProp7 = (obj, key, value) => key in obj ? __defProp7(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField7 = (obj, key, value) => __defNormalProp7(obj, typeof key !== "symbol" ? key + "" : key, value);
  var OptimisticLocalStoreImpl = class _OptimisticLocalStoreImpl {
    constructor(queryResults) {
      __publicField7(this, "queryResults");
      __publicField7(this, "modifiedQueries");
      this.queryResults = queryResults;
      this.modifiedQueries = [];
    }
    getQuery(query, ...args) {
      const queryArgs = parseArgs(args[0]);
      const name = getFunctionName(query);
      const queryResult = this.queryResults.get(
        serializePathAndArgs(name, queryArgs)
      );
      if (queryResult === void 0) {
        return void 0;
      }
      return _OptimisticLocalStoreImpl.queryValue(queryResult.result);
    }
    getAllQueries(query) {
      const queriesWithName = [];
      const name = getFunctionName(query);
      for (const queryResult of this.queryResults.values()) {
        if (queryResult.udfPath === canonicalizeUdfPath(name)) {
          queriesWithName.push({
            args: queryResult.args,
            value: _OptimisticLocalStoreImpl.queryValue(queryResult.result)
          });
        }
      }
      return queriesWithName;
    }
    setQuery(queryReference, args, value) {
      const queryArgs = parseArgs(args);
      const name = getFunctionName(queryReference);
      const queryToken = serializePathAndArgs(name, queryArgs);
      let result;
      if (value === void 0) {
        result = void 0;
      } else {
        result = {
          success: true,
          value,
          // It's an optimistic update, so there are no function logs to show.
          logLines: []
        };
      }
      const query = {
        udfPath: name,
        args: queryArgs,
        result
      };
      this.queryResults.set(queryToken, query);
      this.modifiedQueries.push(queryToken);
    }
    static queryValue(result) {
      if (result === void 0) {
        return void 0;
      } else if (result.success) {
        return result.value;
      } else {
        return void 0;
      }
    }
  };
  var OptimisticQueryResults = class {
    constructor() {
      __publicField7(this, "queryResults");
      __publicField7(this, "optimisticUpdates");
      this.queryResults = /* @__PURE__ */ new Map();
      this.optimisticUpdates = [];
    }
    /**
     * Apply all optimistic updates on top of server query results
     */
    ingestQueryResultsFromServer(serverQueryResults, optimisticUpdatesToDrop) {
      this.optimisticUpdates = this.optimisticUpdates.filter((updateAndId) => {
        return !optimisticUpdatesToDrop.has(updateAndId.mutationId);
      });
      const oldQueryResults = this.queryResults;
      this.queryResults = new Map(serverQueryResults);
      const localStore = new OptimisticLocalStoreImpl(this.queryResults);
      for (const updateAndId of this.optimisticUpdates) {
        updateAndId.update(localStore);
      }
      const changedQueries = [];
      for (const [queryToken, query] of this.queryResults) {
        const oldQuery = oldQueryResults.get(queryToken);
        if (oldQuery === void 0 || oldQuery.result !== query.result) {
          changedQueries.push(queryToken);
        }
      }
      return changedQueries;
    }
    applyOptimisticUpdate(update, mutationId) {
      this.optimisticUpdates.push({
        update,
        mutationId
      });
      const localStore = new OptimisticLocalStoreImpl(this.queryResults);
      update(localStore);
      return localStore.modifiedQueries;
    }
    /**
     * "Raw" with respect to errors vs values, but query results still have
     * optimistic updates applied.
     *
     * @internal
     */
    rawQueryResult(queryToken) {
      const query = this.queryResults.get(queryToken);
      if (query === void 0) {
        return void 0;
      }
      return query.result;
    }
    queryResult(queryToken) {
      const query = this.queryResults.get(queryToken);
      if (query === void 0) {
        return void 0;
      }
      const result = query.result;
      if (result === void 0) {
        return void 0;
      } else if (result.success) {
        return result.value;
      } else {
        if (result.errorData !== void 0) {
          throw forwardData(
            result,
            new ConvexError(
              createHybridErrorStacktrace("query", query.udfPath, result)
            )
          );
        }
        throw new Error(
          createHybridErrorStacktrace("query", query.udfPath, result)
        );
      }
    }
    hasQueryResult(queryToken) {
      return this.queryResults.get(queryToken) !== void 0;
    }
    /**
     * @internal
     */
    queryLogs(queryToken) {
      const query = this.queryResults.get(queryToken);
      return query?.result?.logLines;
    }
  };

  // node_modules/convex/dist/esm/vendor/long.js
  var __defProp8 = Object.defineProperty;
  var __defNormalProp8 = (obj, key, value) => key in obj ? __defProp8(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField8 = (obj, key, value) => __defNormalProp8(obj, typeof key !== "symbol" ? key + "" : key, value);
  var Long = class _Long {
    constructor(low, high) {
      __publicField8(this, "low");
      __publicField8(this, "high");
      __publicField8(this, "__isUnsignedLong__");
      this.low = low | 0;
      this.high = high | 0;
      this.__isUnsignedLong__ = true;
    }
    static isLong(obj) {
      return (obj && obj.__isUnsignedLong__) === true;
    }
    // prettier-ignore
    static fromBytesLE(bytes) {
      return new _Long(
        bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24,
        bytes[4] | bytes[5] << 8 | bytes[6] << 16 | bytes[7] << 24
      );
    }
    // prettier-ignore
    toBytesLE() {
      const hi = this.high;
      const lo = this.low;
      return [
        lo & 255,
        lo >>> 8 & 255,
        lo >>> 16 & 255,
        lo >>> 24,
        hi & 255,
        hi >>> 8 & 255,
        hi >>> 16 & 255,
        hi >>> 24
      ];
    }
    static fromNumber(value) {
      if (isNaN(value)) return UZERO;
      if (value < 0) return UZERO;
      if (value >= TWO_PWR_64_DBL) return MAX_UNSIGNED_VALUE;
      return new _Long(value % TWO_PWR_32_DBL | 0, value / TWO_PWR_32_DBL | 0);
    }
    toString() {
      return (BigInt(this.high) * BigInt(TWO_PWR_32_DBL) + BigInt(this.low)).toString();
    }
    equals(other) {
      if (!_Long.isLong(other)) other = _Long.fromValue(other);
      if (this.high >>> 31 === 1 && other.high >>> 31 === 1) return false;
      return this.high === other.high && this.low === other.low;
    }
    notEquals(other) {
      return !this.equals(other);
    }
    comp(other) {
      if (!_Long.isLong(other)) other = _Long.fromValue(other);
      if (this.equals(other)) return 0;
      return other.high >>> 0 > this.high >>> 0 || other.high === this.high && other.low >>> 0 > this.low >>> 0 ? -1 : 1;
    }
    lessThanOrEqual(other) {
      return this.comp(
        /* validates */
        other
      ) <= 0;
    }
    static fromValue(val) {
      if (typeof val === "number") return _Long.fromNumber(val);
      return new _Long(val.low, val.high);
    }
  };
  var UZERO = new Long(0, 0);
  var TWO_PWR_16_DBL = 1 << 16;
  var TWO_PWR_32_DBL = TWO_PWR_16_DBL * TWO_PWR_16_DBL;
  var TWO_PWR_64_DBL = TWO_PWR_32_DBL * TWO_PWR_32_DBL;
  var MAX_UNSIGNED_VALUE = new Long(4294967295 | 0, 4294967295 | 0);

  // node_modules/convex/dist/esm/browser/sync/remote_query_set.js
  var __defProp9 = Object.defineProperty;
  var __defNormalProp9 = (obj, key, value) => key in obj ? __defProp9(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField9 = (obj, key, value) => __defNormalProp9(obj, typeof key !== "symbol" ? key + "" : key, value);
  var RemoteQuerySet = class {
    constructor(queryPath, logger) {
      __publicField9(this, "version");
      __publicField9(this, "remoteQuerySet");
      __publicField9(this, "queryPath");
      __publicField9(this, "logger");
      this.version = { querySet: 0, ts: Long.fromNumber(0), identity: 0 };
      this.remoteQuerySet = /* @__PURE__ */ new Map();
      this.queryPath = queryPath;
      this.logger = logger;
    }
    transition(transition) {
      const start = transition.startVersion;
      if (this.version.querySet !== start.querySet || this.version.ts.notEquals(start.ts) || this.version.identity !== start.identity) {
        throw new Error(
          `Invalid start version: ${start.ts.toString()}:${start.querySet}:${start.identity}, transitioning from ${this.version.ts.toString()}:${this.version.querySet}:${this.version.identity}`
        );
      }
      for (const modification of transition.modifications) {
        switch (modification.type) {
          case "QueryUpdated": {
            const queryPath = this.queryPath(modification.queryId);
            if (queryPath) {
              for (const line of modification.logLines) {
                logForFunction(this.logger, "info", "query", queryPath, line);
              }
            }
            const value = jsonToConvex(modification.value ?? null);
            this.remoteQuerySet.set(modification.queryId, {
              success: true,
              value,
              logLines: modification.logLines
            });
            break;
          }
          case "QueryFailed": {
            const queryPath = this.queryPath(modification.queryId);
            if (queryPath) {
              for (const line of modification.logLines) {
                logForFunction(this.logger, "info", "query", queryPath, line);
              }
            }
            const { errorData } = modification;
            this.remoteQuerySet.set(modification.queryId, {
              success: false,
              errorMessage: modification.errorMessage,
              errorData: errorData !== void 0 ? jsonToConvex(errorData) : void 0,
              logLines: modification.logLines
            });
            break;
          }
          case "QueryRemoved": {
            this.remoteQuerySet.delete(modification.queryId);
            break;
          }
          default: {
            modification;
            throw new Error(`Invalid modification ${modification.type}`);
          }
        }
      }
      this.version = transition.endVersion;
    }
    remoteQueryResults() {
      return this.remoteQuerySet;
    }
    timestamp() {
      return this.version.ts;
    }
  };

  // node_modules/convex/dist/esm/browser/sync/protocol.js
  function u64ToLong(encoded) {
    const integerBytes = base64_exports.toByteArray(encoded);
    return Long.fromBytesLE(Array.from(integerBytes));
  }
  function longToU64(raw) {
    const integerBytes = new Uint8Array(raw.toBytesLE());
    return base64_exports.fromByteArray(integerBytes);
  }
  function parseServerMessage(encoded) {
    switch (encoded.type) {
      case "FatalError":
      case "AuthError":
      case "ActionResponse":
      case "TransitionChunk":
      case "Ping": {
        return { ...encoded };
      }
      case "MutationResponse": {
        if (encoded.success) {
          return { ...encoded, ts: u64ToLong(encoded.ts) };
        } else {
          return { ...encoded };
        }
      }
      case "Transition": {
        return {
          ...encoded,
          startVersion: {
            ...encoded.startVersion,
            ts: u64ToLong(encoded.startVersion.ts)
          },
          endVersion: {
            ...encoded.endVersion,
            ts: u64ToLong(encoded.endVersion.ts)
          }
        };
      }
      default: {
        encoded;
      }
    }
    return void 0;
  }
  function encodeClientMessage(message) {
    switch (message.type) {
      case "Authenticate":
      case "ModifyQuerySet":
      case "Mutation":
      case "Action":
      case "Event": {
        return { ...message };
      }
      case "Connect": {
        if (message.maxObservedTimestamp !== void 0) {
          return {
            ...message,
            maxObservedTimestamp: longToU64(message.maxObservedTimestamp)
          };
        } else {
          return { ...message, maxObservedTimestamp: void 0 };
        }
      }
      default: {
        message;
      }
    }
    return void 0;
  }

  // node_modules/convex/dist/esm/browser/sync/web_socket_manager.js
  var __defProp10 = Object.defineProperty;
  var __defNormalProp10 = (obj, key, value) => key in obj ? __defProp10(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField10 = (obj, key, value) => __defNormalProp10(obj, typeof key !== "symbol" ? key + "" : key, value);
  var CLOSE_NORMAL = 1e3;
  var CLOSE_GOING_AWAY = 1001;
  var CLOSE_NO_STATUS = 1005;
  var CLOSE_NOT_FOUND = 4040;
  var firstTime;
  function monotonicMillis() {
    if (firstTime === void 0) {
      firstTime = Date.now();
    }
    if (typeof performance === "undefined" || !performance.now) {
      return Date.now();
    }
    return Math.round(firstTime + performance.now());
  }
  function prettyNow() {
    return `t=${Math.round((monotonicMillis() - firstTime) / 100) / 10}s`;
  }
  var serverDisconnectErrors = {
    // A known error, e.g. during a restart or push
    InternalServerError: { timeout: 1e3 },
    // ErrorMetadata::overloaded() messages that we realy should back off
    SubscriptionsWorkerFullError: { timeout: 3e3 },
    TooManyConcurrentRequests: { timeout: 3e3 },
    CommitterFullError: { timeout: 3e3 },
    AwsTooManyRequestsException: { timeout: 3e3 },
    ExecuteFullError: { timeout: 3e3 },
    SystemTimeoutError: { timeout: 3e3 },
    ExpiredInQueue: { timeout: 3e3 },
    // ErrorMetadata::feature_temporarily_unavailable() that typically indicate a deploy just happened
    VectorIndexesUnavailable: { timeout: 1e3 },
    SearchIndexesUnavailable: { timeout: 1e3 },
    TableSummariesUnavailable: { timeout: 1e3 },
    // More ErrorMetadata::overloaded()
    VectorIndexTooLarge: { timeout: 3e3 },
    TextIndexTooLarge: { timeout: 3e3 },
    TooManyWritesInTimePeriod: { timeout: 3e3 }
  };
  function classifyDisconnectError(s) {
    if (s === void 0) return "Unknown";
    for (const prefix of Object.keys(
      serverDisconnectErrors
    )) {
      if (s.startsWith(prefix)) {
        return prefix;
      }
    }
    return "Unknown";
  }
  var WebSocketManager = class {
    constructor(uri, callbacks, webSocketConstructor, logger, markConnectionStateDirty, debug) {
      this.markConnectionStateDirty = markConnectionStateDirty;
      this.debug = debug;
      __publicField10(this, "socket");
      __publicField10(this, "connectionCount");
      __publicField10(this, "_hasEverConnected", false);
      __publicField10(this, "lastCloseReason");
      __publicField10(this, "transitionChunkBuffer", null);
      __publicField10(this, "defaultInitialBackoff");
      __publicField10(this, "maxBackoff");
      __publicField10(this, "retries");
      __publicField10(this, "serverInactivityThreshold");
      __publicField10(this, "reconnectDueToServerInactivityTimeout");
      __publicField10(this, "scheduledReconnect", null);
      __publicField10(this, "networkOnlineHandler", null);
      __publicField10(this, "pendingNetworkRecoveryInfo", null);
      __publicField10(this, "uri");
      __publicField10(this, "onOpen");
      __publicField10(this, "onResume");
      __publicField10(this, "onMessage");
      __publicField10(this, "webSocketConstructor");
      __publicField10(this, "logger");
      __publicField10(this, "onServerDisconnectError");
      this.webSocketConstructor = webSocketConstructor;
      this.socket = { state: "disconnected" };
      this.connectionCount = 0;
      this.lastCloseReason = "InitialConnect";
      this.defaultInitialBackoff = 1e3;
      this.maxBackoff = 16e3;
      this.retries = 0;
      this.serverInactivityThreshold = 6e4;
      this.reconnectDueToServerInactivityTimeout = null;
      this.uri = uri;
      this.onOpen = callbacks.onOpen;
      this.onResume = callbacks.onResume;
      this.onMessage = callbacks.onMessage;
      this.onServerDisconnectError = callbacks.onServerDisconnectError;
      this.logger = logger;
      this.setupNetworkListener();
      this.connect();
    }
    setSocketState(state) {
      this.socket = state;
      this._logVerbose(
        `socket state changed: ${this.socket.state}, paused: ${"paused" in this.socket ? this.socket.paused : void 0}`
      );
      this.markConnectionStateDirty();
    }
    setupNetworkListener() {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
        return;
      }
      if (this.networkOnlineHandler !== null) {
        return;
      }
      this.networkOnlineHandler = () => {
        this._logVerbose("network online event detected");
        this.tryReconnectImmediately();
      };
      window.addEventListener("online", this.networkOnlineHandler);
      this._logVerbose("network online event listener registered");
    }
    cleanupNetworkListener() {
      if (this.networkOnlineHandler && typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("online", this.networkOnlineHandler);
        this.networkOnlineHandler = null;
        this._logVerbose("network online event listener removed");
      }
    }
    assembleTransition(chunk) {
      if (chunk.partNumber < 0 || chunk.partNumber >= chunk.totalParts || chunk.totalParts === 0 || this.transitionChunkBuffer && (this.transitionChunkBuffer.totalParts !== chunk.totalParts || this.transitionChunkBuffer.transitionId !== chunk.transitionId)) {
        this.transitionChunkBuffer = null;
        throw new Error("Invalid TransitionChunk");
      }
      if (this.transitionChunkBuffer === null) {
        this.transitionChunkBuffer = {
          chunks: [],
          totalParts: chunk.totalParts,
          transitionId: chunk.transitionId
        };
      }
      if (chunk.partNumber !== this.transitionChunkBuffer.chunks.length) {
        const expectedLength = this.transitionChunkBuffer.chunks.length;
        this.transitionChunkBuffer = null;
        throw new Error(
          `TransitionChunk received out of order: expected part ${expectedLength}, got ${chunk.partNumber}`
        );
      }
      this.transitionChunkBuffer.chunks.push(chunk.chunk);
      if (this.transitionChunkBuffer.chunks.length === chunk.totalParts) {
        const fullJson = this.transitionChunkBuffer.chunks.join("");
        this.transitionChunkBuffer = null;
        const transition = parseServerMessage(JSON.parse(fullJson));
        if (transition.type !== "Transition") {
          throw new Error(
            `Expected Transition, got ${transition.type} after assembling chunks`
          );
        }
        return transition;
      }
      return null;
    }
    connect() {
      if (this.socket.state === "terminated") {
        return;
      }
      if (this.socket.state !== "disconnected" && this.socket.state !== "stopped") {
        throw new Error(
          "Didn't start connection from disconnected state: " + this.socket.state
        );
      }
      const ws = new this.webSocketConstructor(this.uri);
      this._logVerbose("constructed WebSocket");
      this.setSocketState({
        state: "connecting",
        ws,
        paused: "no"
      });
      this.resetServerInactivityTimeout();
      ws.onopen = () => {
        this.logger.logVerbose("begin ws.onopen");
        if (this.socket.state !== "connecting") {
          throw new Error("onopen called with socket not in connecting state");
        }
        this.setSocketState({
          state: "ready",
          ws,
          paused: this.socket.paused === "yes" ? "uninitialized" : "no"
        });
        this.resetServerInactivityTimeout();
        if (this.socket.paused === "no") {
          this._hasEverConnected = true;
          this.onOpen({
            connectionCount: this.connectionCount,
            lastCloseReason: this.lastCloseReason,
            clientTs: monotonicMillis()
          });
        }
        if (this.lastCloseReason !== "InitialConnect") {
          if (this.lastCloseReason) {
            this.logger.log(
              "WebSocket reconnected at",
              prettyNow(),
              "after disconnect due to",
              this.lastCloseReason
            );
          } else {
            this.logger.log("WebSocket reconnected at", prettyNow());
          }
        }
        this.connectionCount += 1;
        this.lastCloseReason = null;
        if (this.pendingNetworkRecoveryInfo !== null) {
          const { timeSavedMs } = this.pendingNetworkRecoveryInfo;
          this.pendingNetworkRecoveryInfo = null;
          this.sendMessage({
            type: "Event",
            eventType: "NetworkRecoveryReconnect",
            event: { timeSavedMs }
          });
          this.logger.log(
            `Network recovery reconnect saved ~${Math.round(timeSavedMs / 1e3)}s of waiting`
          );
        }
      };
      ws.onerror = (error) => {
        this.transitionChunkBuffer = null;
        const message = error.message;
        if (message) {
          this.logger.log(`WebSocket error message: ${message}`);
        }
      };
      ws.onmessage = (message) => {
        this.resetServerInactivityTimeout();
        const messageLength = message.data.length;
        let serverMessage = parseServerMessage(JSON.parse(message.data));
        this._logVerbose(`received ws message with type ${serverMessage.type}`);
        if (serverMessage.type === "Ping") {
          return;
        }
        if (serverMessage.type === "TransitionChunk") {
          const transition = this.assembleTransition(serverMessage);
          if (!transition) {
            return;
          }
          serverMessage = transition;
          this._logVerbose(
            `assembled full ws message of type ${serverMessage.type}`
          );
        }
        if (this.transitionChunkBuffer !== null) {
          this.transitionChunkBuffer = null;
          this.logger.log(
            `Received unexpected ${serverMessage.type} while buffering TransitionChunks`
          );
        }
        if (serverMessage.type === "Transition") {
          this.reportLargeTransition({
            messageLength,
            transition: serverMessage
          });
        }
        const response = this.onMessage(serverMessage);
        if (response.hasSyncedPastLastReconnect) {
          this.retries = 0;
          this.markConnectionStateDirty();
        }
      };
      ws.onclose = (event) => {
        this._logVerbose("begin ws.onclose");
        this.transitionChunkBuffer = null;
        if (this.lastCloseReason === null) {
          this.lastCloseReason = event.reason || `closed with code ${event.code}`;
        }
        if (event.code !== CLOSE_NORMAL && event.code !== CLOSE_GOING_AWAY && // This commonly gets fired on mobile apps when the app is backgrounded
        event.code !== CLOSE_NO_STATUS && event.code !== CLOSE_NOT_FOUND) {
          let msg = `WebSocket closed with code ${event.code}`;
          if (event.reason) {
            msg += `: ${event.reason}`;
          }
          this.logger.log(msg);
          if (this.onServerDisconnectError && event.reason) {
            this.onServerDisconnectError(msg);
          }
        }
        const reason = classifyDisconnectError(event.reason);
        this.scheduleReconnect(reason);
        return;
      };
    }
    /**
     * @returns The state of the {@link Socket}.
     */
    socketState() {
      return this.socket.state;
    }
    /**
     * @param message - A ClientMessage to send.
     * @returns Whether the message (might have been) sent.
     */
    sendMessage(message) {
      const messageForLog = {
        type: message.type,
        ...message.type === "Authenticate" && message.tokenType === "User" ? {
          value: `...${message.value.slice(-7)}`
        } : {}
      };
      if (this.socket.state === "ready" && this.socket.paused === "no") {
        const encodedMessage = encodeClientMessage(message);
        const request = JSON.stringify(encodedMessage);
        let sent = false;
        try {
          this.socket.ws.send(request);
          sent = true;
        } catch (error) {
          this.logger.log(
            `Failed to send message on WebSocket, reconnecting: ${error}`
          );
          this.closeAndReconnect("FailedToSendMessage");
        }
        this._logVerbose(
          `${sent ? "sent" : "failed to send"} message with type ${message.type}: ${JSON.stringify(
            messageForLog
          )}`
        );
        return true;
      }
      this._logVerbose(
        `message not sent (socket state: ${this.socket.state}, paused: ${"paused" in this.socket ? this.socket.paused : void 0}): ${JSON.stringify(
          messageForLog
        )}`
      );
      return false;
    }
    resetServerInactivityTimeout() {
      if (this.socket.state === "terminated") {
        return;
      }
      if (this.reconnectDueToServerInactivityTimeout !== null) {
        clearTimeout(this.reconnectDueToServerInactivityTimeout);
        this.reconnectDueToServerInactivityTimeout = null;
      }
      this.reconnectDueToServerInactivityTimeout = setTimeout(() => {
        this.closeAndReconnect("InactiveServer");
      }, this.serverInactivityThreshold);
    }
    scheduleReconnect(reason) {
      if (this.scheduledReconnect) {
        clearTimeout(this.scheduledReconnect.timeout);
        this.scheduledReconnect = null;
      }
      this.socket = { state: "disconnected" };
      const backoff = this.nextBackoff(reason);
      this.markConnectionStateDirty();
      this.logger.log(`Attempting reconnect in ${Math.round(backoff)}ms`);
      const scheduledAt = monotonicMillis();
      const timeoutId = setTimeout(() => {
        if (this.scheduledReconnect?.timeout === timeoutId) {
          this.scheduledReconnect = null;
          this.connect();
        }
      }, backoff);
      this.scheduledReconnect = {
        timeout: timeoutId,
        scheduledAt,
        backoffMs: backoff
      };
    }
    /**
     * Close the WebSocket and schedule a reconnect.
     *
     * This should be used when we hit an error and would like to restart the session.
     */
    closeAndReconnect(closeReason) {
      this._logVerbose(`begin closeAndReconnect with reason ${closeReason}`);
      switch (this.socket.state) {
        case "disconnected":
        case "terminated":
        case "stopped":
          return;
        case "connecting":
        case "ready": {
          this.lastCloseReason = closeReason;
          void this.close();
          this.scheduleReconnect("client");
          return;
        }
        default: {
          this.socket;
        }
      }
    }
    /**
     * Close the WebSocket, being careful to clear the onclose handler to avoid re-entrant
     * calls. Use this instead of directly calling `ws.close()`
     *
     * It is the callers responsibility to update the state after this method is called so that the
     * closed socket is not accessible or used again after this method is called
     */
    close() {
      this.transitionChunkBuffer = null;
      switch (this.socket.state) {
        case "disconnected":
        case "terminated":
        case "stopped":
          return Promise.resolve();
        case "connecting": {
          const ws = this.socket.ws;
          ws.onmessage = (_message) => {
            this._logVerbose("Ignoring message received after close");
          };
          return new Promise((r) => {
            ws.onclose = () => {
              this._logVerbose("Closed after connecting");
              r();
            };
            ws.onopen = () => {
              this._logVerbose("Opened after connecting");
              ws.close();
            };
          });
        }
        case "ready": {
          this._logVerbose("ws.close called");
          const ws = this.socket.ws;
          ws.onmessage = (_message) => {
            this._logVerbose("Ignoring message received after close");
          };
          const result = new Promise((r) => {
            ws.onclose = () => {
              r();
            };
          });
          ws.close();
          return result;
        }
        default: {
          this.socket;
          return Promise.resolve();
        }
      }
    }
    /**
     * Close the WebSocket and do not reconnect.
     * @returns A Promise that resolves when the WebSocket `onClose` callback is called.
     */
    terminate() {
      if (this.reconnectDueToServerInactivityTimeout) {
        clearTimeout(this.reconnectDueToServerInactivityTimeout);
      }
      if (this.scheduledReconnect) {
        clearTimeout(this.scheduledReconnect.timeout);
        this.scheduledReconnect = null;
      }
      this.cleanupNetworkListener();
      switch (this.socket.state) {
        case "terminated":
        case "stopped":
        case "disconnected":
        case "connecting":
        case "ready": {
          const result = this.close();
          this.setSocketState({ state: "terminated" });
          return result;
        }
        default: {
          this.socket;
          throw new Error(
            `Invalid websocket state: ${this.socket.state}`
          );
        }
      }
    }
    stop() {
      switch (this.socket.state) {
        case "terminated":
          return Promise.resolve();
        case "connecting":
        case "stopped":
        case "disconnected":
        case "ready": {
          this.cleanupNetworkListener();
          const result = this.close();
          this.socket = { state: "stopped" };
          return result;
        }
        default: {
          this.socket;
          return Promise.resolve();
        }
      }
    }
    /**
     * Create a new WebSocket after a previous `stop()`, unless `terminate()` was
     * called before.
     */
    tryRestart() {
      switch (this.socket.state) {
        case "stopped":
          break;
        case "terminated":
        case "connecting":
        case "ready":
        case "disconnected":
          this.logger.logVerbose("Restart called without stopping first");
          return;
        default: {
          this.socket;
        }
      }
      this.setupNetworkListener();
      this.connect();
    }
    pause() {
      switch (this.socket.state) {
        case "disconnected":
        case "stopped":
        case "terminated":
          return;
        case "connecting":
        case "ready": {
          this.socket = { ...this.socket, paused: "yes" };
          return;
        }
        default: {
          this.socket;
          return;
        }
      }
    }
    /**
     * Try to reconnect immediately, canceling any scheduled reconnect.
     * This is useful when detecting network recovery.
     * Only takes action if we're in disconnected state (waiting to reconnect).
     */
    tryReconnectImmediately() {
      this._logVerbose("tryReconnectImmediately called");
      if (this.socket.state !== "disconnected") {
        this._logVerbose(
          `tryReconnectImmediately called but socket state is ${this.socket.state}, no action taken`
        );
        return;
      }
      let timeSavedMs = null;
      if (this.scheduledReconnect) {
        const elapsed = monotonicMillis() - this.scheduledReconnect.scheduledAt;
        timeSavedMs = Math.max(0, this.scheduledReconnect.backoffMs - elapsed);
        this._logVerbose(
          `would have waited ${Math.round(timeSavedMs)}ms more (backoff was ${Math.round(this.scheduledReconnect.backoffMs)}ms, elapsed ${Math.round(elapsed)}ms)`
        );
        clearTimeout(this.scheduledReconnect.timeout);
        this.scheduledReconnect = null;
        this._logVerbose("canceled scheduled reconnect");
      }
      this.logger.log("Network recovery detected, reconnecting immediately");
      this.pendingNetworkRecoveryInfo = timeSavedMs !== null ? { timeSavedMs } : null;
      this.connect();
    }
    /**
     * Resume the state machine if previously paused.
     */
    resume() {
      switch (this.socket.state) {
        case "connecting":
          this.socket = { ...this.socket, paused: "no" };
          return;
        case "ready":
          if (this.socket.paused === "uninitialized") {
            this.socket = { ...this.socket, paused: "no" };
            this._hasEverConnected = true;
            this.onOpen({
              connectionCount: this.connectionCount,
              lastCloseReason: this.lastCloseReason,
              clientTs: monotonicMillis()
            });
          } else if (this.socket.paused === "yes") {
            this.socket = { ...this.socket, paused: "no" };
            this.onResume();
          }
          return;
        case "terminated":
        case "stopped":
        case "disconnected":
          return;
        default: {
          this.socket;
        }
      }
      this.connect();
    }
    connectionState() {
      return {
        isConnected: this.socket.state === "ready",
        hasEverConnected: this._hasEverConnected,
        connectionCount: this.connectionCount,
        connectionRetries: this.retries
      };
    }
    _logVerbose(message) {
      this.logger.logVerbose(message);
    }
    nextBackoff(reason) {
      const initialBackoff = reason === "client" ? 100 : reason === "Unknown" ? this.defaultInitialBackoff : serverDisconnectErrors[reason].timeout;
      const baseBackoff = initialBackoff * Math.pow(2, this.retries);
      this.retries += 1;
      const actualBackoff = Math.min(baseBackoff, this.maxBackoff);
      const jitter = actualBackoff * (Math.random() - 0.5);
      return actualBackoff + jitter;
    }
    reportLargeTransition({
      transition,
      messageLength
    }) {
      if (transition.clientClockSkew === void 0 || transition.serverTs === void 0) {
        return;
      }
      const transitionTransitTime = monotonicMillis() - // client time now
      // clientClockSkew = (server time + upstream latency) - client time
      // clientClockSkew is "how many milliseconds behind (slow) is the client clock"
      // but the latency of the Connect message inflates this, making it appear further behind
      transition.clientClockSkew - transition.serverTs / 1e6;
      const prettyTransitionTime = `${Math.round(transitionTransitTime)}ms`;
      const prettyMessageMB = `${Math.round(messageLength / 1e4) / 100}MB`;
      const bytesPerSecond = messageLength / (transitionTransitTime / 1e3);
      const prettyBytesPerSecond = `${Math.round(bytesPerSecond / 1e4) / 100}MB per second`;
      this._logVerbose(
        `received ${prettyMessageMB} transition in ${prettyTransitionTime} at ${prettyBytesPerSecond}`
      );
      if (messageLength > 2e7) {
        this.logger.log(
          `received query results totaling more that 20MB (${prettyMessageMB}) which will take a long time to download on slower connections`
        );
      } else if (transitionTransitTime > 2e4) {
        this.logger.log(
          `received query results totaling ${prettyMessageMB} which took more than 20s to arrive (${prettyTransitionTime})`
        );
      }
      if (this.debug) {
        this.sendMessage({
          type: "Event",
          eventType: "ClientReceivedTransition",
          event: { transitionTransitTime, messageLength }
        });
      }
    }
  };

  // node_modules/convex/dist/esm/browser/sync/session.js
  var warnedAboutMathRandomFallback = false;
  function newSessionId(logger) {
    const bytes = randomBytes(16, logger);
    bytes[6] = bytes[6] & 15 | 64;
    bytes[8] = bytes[8] & 63 | 128;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      ""
    );
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  function randomBytes(length, logger) {
    const bytes = new Uint8Array(length);
    const crypto = globalThis.crypto;
    if (typeof crypto?.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      if (!warnedAboutMathRandomFallback) {
        warnedAboutMathRandomFallback = true;
        logger.warn(
          '`crypto.getRandomValues` is not available, so Convex session IDs are generated with `Math.random()`. To improve security in React Native, run `npm install react-native-get-random-values` and add `import "react-native-get-random-values";` at the top of your entry file, before creating the Convex client.'
        );
      }
      for (let i = 0; i < length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return bytes;
  }

  // node_modules/convex/dist/esm/vendor/jwt-decode/index.js
  var InvalidTokenError = class extends Error {
  };
  InvalidTokenError.prototype.name = "InvalidTokenError";
  function b64DecodeUnicode(str) {
    return decodeURIComponent(
      atob(str).replace(/(.)/g, (_m, p) => {
        let code2 = p.charCodeAt(0).toString(16).toUpperCase();
        if (code2.length < 2) {
          code2 = "0" + code2;
        }
        return "%" + code2;
      })
    );
  }
  function base64UrlDecode(str) {
    let output = str.replace(/-/g, "+").replace(/_/g, "/");
    switch (output.length % 4) {
      case 0:
        break;
      case 2:
        output += "==";
        break;
      case 3:
        output += "=";
        break;
      default:
        throw new Error("base64 string is not of the correct length");
    }
    try {
      return b64DecodeUnicode(output);
    } catch {
      return atob(output);
    }
  }
  function jwtDecode(token, options) {
    if (typeof token !== "string") {
      throw new InvalidTokenError("Invalid token specified: must be a string");
    }
    options || (options = {});
    const pos = options.header === true ? 0 : 1;
    const part = token.split(".")[pos];
    if (typeof part !== "string") {
      throw new InvalidTokenError(
        `Invalid token specified: missing part #${pos + 1}`
      );
    }
    let decoded;
    try {
      decoded = base64UrlDecode(part);
    } catch (e) {
      throw new InvalidTokenError(
        `Invalid token specified: invalid base64 for part #${pos + 1} (${e.message})`
      );
    }
    try {
      return JSON.parse(decoded);
    } catch (e) {
      throw new InvalidTokenError(
        `Invalid token specified: invalid json for part #${pos + 1} (${e.message})`
      );
    }
  }

  // node_modules/convex/dist/esm/browser/sync/authentication_manager.js
  var __defProp11 = Object.defineProperty;
  var __defNormalProp11 = (obj, key, value) => key in obj ? __defProp11(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField11 = (obj, key, value) => __defNormalProp11(obj, typeof key !== "symbol" ? key + "" : key, value);
  var MAXIMUM_REFRESH_DELAY = 20 * 24 * 60 * 60 * 1e3;
  var MAX_TOKEN_CONFIRMATION_ATTEMPTS = 2;
  var AuthenticationManager = class {
    constructor(syncState, callbacks, config) {
      __publicField11(this, "authState", { state: "noAuth" });
      __publicField11(this, "configVersion", 0);
      __publicField11(this, "syncState");
      __publicField11(this, "authenticate");
      __publicField11(this, "stopSocket");
      __publicField11(this, "tryRestartSocket");
      __publicField11(this, "pauseSocket");
      __publicField11(this, "resumeSocket");
      __publicField11(this, "clearAuth");
      __publicField11(this, "logger");
      __publicField11(this, "refreshTokenLeewaySeconds");
      __publicField11(this, "initialAuthTokenReuse");
      __publicField11(this, "lastRefreshChange");
      __publicField11(this, "tokenConfirmationAttempts", 0);
      this.syncState = syncState;
      this.authenticate = callbacks.authenticate;
      this.stopSocket = callbacks.stopSocket;
      this.tryRestartSocket = callbacks.tryRestartSocket;
      this.pauseSocket = callbacks.pauseSocket;
      this.resumeSocket = callbacks.resumeSocket;
      this.clearAuth = callbacks.clearAuth;
      this.logger = config.logger;
      this.refreshTokenLeewaySeconds = config.refreshTokenLeewaySeconds;
      this.initialAuthTokenReuse = config.initialAuthTokenReuse;
      this.lastRefreshChange = false;
    }
    notifyRefreshChange(isRefreshing) {
      if (this.authState.state !== "noAuth" && this.authState.state !== "initialRefetch" && this.authState.config.onRefreshChange && this.lastRefreshChange !== isRefreshing) {
        this.lastRefreshChange = isRefreshing;
        this.authState.config.onRefreshChange(isRefreshing);
      }
    }
    async setConfig(fetchToken, onChange, onRefreshChange) {
      this.resetAuthState();
      this._logVerbose("pausing WS for auth token fetch");
      this.pauseSocket();
      const token = await this.fetchTokenAndGuardAgainstRace(fetchToken, {
        forceRefreshToken: false
      });
      if (token.isFromOutdatedConfig) {
        return;
      }
      const config = {
        fetchToken,
        onAuthChange: onChange,
        onRefreshChange
      };
      if (token.value) {
        this.setAuthState({
          state: "waitingForServerConfirmationOfCachedToken",
          config,
          hasRetried: false
        });
        this.authenticate(token.value);
      } else {
        this.setAuthState({
          state: "initialRefetch",
          config
        });
        await this.refetchToken();
      }
      this._logVerbose("resuming WS after auth token fetch");
      this.resumeSocket();
    }
    onTransition(serverMessage) {
      if (!this.syncState.isCurrentOrNewerAuthVersion(
        serverMessage.endVersion.identity
      )) {
        return;
      }
      if (serverMessage.endVersion.identity <= serverMessage.startVersion.identity) {
        return;
      }
      this._logVerbose(
        `auth state is ${this.authState.state} when handling transition`
      );
      this.syncState.markAuthCompletion();
      if (this.authState.state === "waitingForServerConfirmationOfCachedToken") {
        this._logVerbose("server confirmed auth token is valid");
        const cachedToken = this.syncState.getAuth()?.value;
        if (this.initialAuthTokenReuse && cachedToken) {
          this.scheduleTokenRefetch(cachedToken, serverMessage.clientClockSkew);
        } else {
          void this.refetchToken();
        }
        this.authState.config.onAuthChange(true);
        return;
      }
      if (this.authState.state === "waitingForServerConfirmationOfFreshToken") {
        this._logVerbose("server confirmed new auth token is valid");
        this.notifyRefreshChange(false);
        this.scheduleTokenRefetch(this.authState.token);
        this.tokenConfirmationAttempts = 0;
        if (!this.authState.hadAuth) {
          this.authState.config.onAuthChange(true);
        }
      }
    }
    onAuthError(serverMessage) {
      if (serverMessage.authUpdateAttempted === false && (this.authState.state === "waitingForServerConfirmationOfFreshToken" || this.authState.state === "waitingForServerConfirmationOfCachedToken")) {
        this._logVerbose("ignoring non-auth token expired error");
        return;
      }
      const { baseVersion } = serverMessage;
      if (!this.syncState.isCurrentOrNewerAuthVersion(baseVersion + 1)) {
        this._logVerbose("ignoring auth error for previous auth attempt");
        return;
      }
      void this.tryToReauthenticate(serverMessage);
      return;
    }
    // This is similar to `refetchToken` defined below, in fact we
    // don't represent them as different states, but it is different
    // in that we pause the WebSocket so that mutations
    // don't retry with bad auth.
    async tryToReauthenticate(serverMessage) {
      this._logVerbose(`attempting to reauthenticate: ${serverMessage.error}`);
      if (
        // No way to fetch another token, kaboom
        this.authState.state === "noAuth" || // We failed on a fresh token. After a small number of retries, we give up
        // and clear the auth state to avoid infinite retries.
        this.authState.state === "waitingForServerConfirmationOfFreshToken" && this.tokenConfirmationAttempts >= MAX_TOKEN_CONFIRMATION_ATTEMPTS
      ) {
        this.logger.error(
          `Failed to authenticate: "${serverMessage.error}", check your server auth config`
        );
        if (this.syncState.hasAuth()) {
          this.syncState.clearAuth();
        }
        if (this.authState.state !== "noAuth") {
          this.setAndReportAuthFailed(this.authState.config.onAuthChange);
        }
        return;
      }
      if (this.authState.state === "waitingForServerConfirmationOfFreshToken") {
        this.tokenConfirmationAttempts++;
        this._logVerbose(
          `retrying reauthentication, ${MAX_TOKEN_CONFIRMATION_ATTEMPTS - this.tokenConfirmationAttempts} attempts remaining`
        );
      }
      this.notifyRefreshChange(true);
      await this.stopSocket();
      if (this.authState.state === "noAuth") {
        return;
      }
      const token = await this.fetchTokenAndGuardAgainstRace(
        this.authState.config.fetchToken,
        {
          forceRefreshToken: true
        }
      );
      if (token.isFromOutdatedConfig) {
        return;
      }
      if (token.value && this.syncState.isNewAuth(token.value)) {
        this.authenticate(token.value);
        this.setAuthState({
          state: "waitingForServerConfirmationOfFreshToken",
          config: this.authState.config,
          token: token.value,
          hadAuth: this.authState.state === "notRefetching" || this.authState.state === "waitingForScheduledRefetch"
        });
      } else {
        this._logVerbose("reauthentication failed, could not fetch a new token");
        if (this.syncState.hasAuth()) {
          this.syncState.clearAuth();
        }
        this.setAndReportAuthFailed(this.authState.config.onAuthChange);
      }
      this.tryRestartSocket();
    }
    // Force refetch the token and schedule another refetch
    // before the token expires - an active client should never
    // need to reauthenticate.
    async refetchToken() {
      if (this.authState.state === "noAuth") {
        return;
      }
      this._logVerbose("refetching auth token");
      const token = await this.fetchTokenAndGuardAgainstRace(
        this.authState.config.fetchToken,
        {
          forceRefreshToken: true
        }
      );
      if (token.isFromOutdatedConfig) {
        return;
      }
      if (token.value) {
        if (this.syncState.isNewAuth(token.value)) {
          this.setAuthState({
            state: "waitingForServerConfirmationOfFreshToken",
            hadAuth: this.syncState.hasAuth(),
            token: token.value,
            config: this.authState.config
          });
          this.authenticate(token.value);
        } else {
          this.setAuthState({
            state: "notRefetching",
            config: this.authState.config
          });
        }
      } else {
        this._logVerbose("refetching token failed");
        if (this.syncState.hasAuth()) {
          this.clearAuth();
        }
        this.setAndReportAuthFailed(this.authState.config.onAuthChange);
      }
      this._logVerbose(
        "restarting WS after auth token fetch (if currently stopped)"
      );
      this.tryRestartSocket();
    }
    scheduleTokenRefetch(token, clientClockSkewMs) {
      if (this.authState.state === "noAuth") {
        return;
      }
      const decodedToken = this.decodeToken(token);
      if (!decodedToken) {
        this.logger.error(
          "Auth token is not a valid JWT, cannot refetch the token"
        );
        return;
      }
      const { iat, exp } = decodedToken;
      if (!iat || !exp) {
        this.logger.error(
          "Auth token does not have required fields, cannot refetch the token"
        );
        return;
      }
      const fullLifetimeSeconds = exp - iat;
      if (fullLifetimeSeconds <= 2) {
        this.logger.error(
          "Auth token does not live long enough, cannot refetch the token"
        );
        return;
      }
      let tokenValiditySeconds;
      if (clientClockSkewMs !== void 0) {
        const estimatedServerNowSeconds = (Date.now() - clientClockSkewMs) / 1e3;
        tokenValiditySeconds = exp - estimatedServerNowSeconds;
        if (tokenValiditySeconds <= 0) {
          tokenValiditySeconds = 0;
        }
      } else {
        tokenValiditySeconds = fullLifetimeSeconds;
      }
      let delay2 = Math.min(
        MAXIMUM_REFRESH_DELAY,
        (tokenValiditySeconds - this.refreshTokenLeewaySeconds) * 1e3
      );
      if (delay2 <= 0) {
        this.logger.warn(
          `Refetching auth token immediately, configured leeway ${this.refreshTokenLeewaySeconds}s is larger than the token's lifetime ${tokenValiditySeconds}s`
        );
        delay2 = 0;
      }
      const refetchTokenTimeoutId = setTimeout(() => {
        this._logVerbose("running scheduled token refetch");
        void this.refetchToken();
      }, delay2);
      this.setAuthState({
        state: "waitingForScheduledRefetch",
        refetchTokenTimeoutId,
        config: this.authState.config
      });
      this._logVerbose(
        `scheduled preemptive auth token refetching in ${delay2}ms`
      );
    }
    // Protects against simultaneous calls to `setConfig`
    // while we're fetching a token
    async fetchTokenAndGuardAgainstRace(fetchToken, fetchArgs) {
      const originalConfigVersion = ++this.configVersion;
      this._logVerbose(
        `fetching token with config version ${originalConfigVersion}`
      );
      const token = await fetchToken(fetchArgs);
      if (this.configVersion !== originalConfigVersion) {
        this._logVerbose(
          `stale config version, expected ${originalConfigVersion}, got ${this.configVersion}`
        );
        return { isFromOutdatedConfig: true };
      }
      return { isFromOutdatedConfig: false, value: token };
    }
    stop() {
      this.resetAuthState();
      this.configVersion++;
      this._logVerbose(`config version bumped to ${this.configVersion}`);
    }
    setAndReportAuthFailed(onAuthChange) {
      onAuthChange(false);
      this.resetAuthState();
    }
    // The sole path to `state === "noAuth"`; consumers rely on this firing
    // `notifyRefreshChange(false)` to pair any in-flight `(true)`. May run
    // when refresh state is already false.
    resetAuthState() {
      this.notifyRefreshChange(false);
      this.setAuthState({ state: "noAuth" });
    }
    setAuthState(newAuth) {
      const authStateForLog = newAuth.state === "waitingForServerConfirmationOfFreshToken" ? {
        hadAuth: newAuth.hadAuth,
        state: newAuth.state,
        token: `...${newAuth.token.slice(-7)}`
      } : { state: newAuth.state };
      this._logVerbose(
        `setting auth state to ${JSON.stringify(authStateForLog)}`
      );
      switch (newAuth.state) {
        case "waitingForScheduledRefetch":
        case "notRefetching":
        case "noAuth":
          this.tokenConfirmationAttempts = 0;
          break;
        case "waitingForServerConfirmationOfFreshToken":
        case "waitingForServerConfirmationOfCachedToken":
        case "initialRefetch":
          break;
        default: {
          newAuth;
        }
      }
      if (this.authState.state === "waitingForScheduledRefetch") {
        clearTimeout(this.authState.refetchTokenTimeoutId);
      }
      this.authState = newAuth;
    }
    decodeToken(token) {
      try {
        return jwtDecode(token);
      } catch (e) {
        this._logVerbose(
          `Error decoding token: ${e instanceof Error ? e.message : "Unknown error"}`
        );
        return null;
      }
    }
    _logVerbose(message) {
      this.logger.logVerbose(`${message} [v${this.configVersion}]`);
    }
  };

  // node_modules/convex/dist/esm/browser/sync/metrics.js
  var markNames = [
    "convexClientConstructed",
    "convexWebSocketOpen",
    "convexFirstMessageReceived"
  ];
  function mark(name, sessionId) {
    const detail = { sessionId };
    if (typeof performance === "undefined" || !performance.mark) return;
    performance.mark(name, { detail });
  }
  function performanceMarkToJson(mark2) {
    let name = mark2.name.slice("convex".length);
    name = name.charAt(0).toLowerCase() + name.slice(1);
    return {
      name,
      startTime: mark2.startTime
    };
  }
  function getMarksReport(sessionId) {
    if (typeof performance === "undefined" || !performance.getEntriesByName) {
      return [];
    }
    const allMarks = [];
    for (const name of markNames) {
      const marks = performance.getEntriesByName(name).filter((entry) => entry.entryType === "mark").filter((mark2) => mark2.detail.sessionId === sessionId);
      allMarks.push(...marks);
    }
    return allMarks.map(performanceMarkToJson);
  }

  // node_modules/convex/dist/esm/browser/sync/client.js
  var __defProp12 = Object.defineProperty;
  var __defNormalProp12 = (obj, key, value) => key in obj ? __defProp12(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField12 = (obj, key, value) => __defNormalProp12(obj, typeof key !== "symbol" ? key + "" : key, value);
  var BaseConvexClient = class {
    /**
     * @param address - The url of your Convex deployment, often provided
     * by an environment variable. E.g. `https://small-mouse-123.convex.cloud`.
     * @param onTransition - A callback receiving an array of query tokens
     * corresponding to query results that have changed -- additional handlers
     * can be added via `addOnTransitionHandler`.
     * @param options - See {@link BaseConvexClientOptions} for a full description.
     */
    constructor(address, onTransition, options) {
      __publicField12(this, "address");
      __publicField12(this, "state");
      __publicField12(this, "requestManager");
      __publicField12(this, "webSocketManager");
      __publicField12(this, "authenticationManager");
      __publicField12(this, "remoteQuerySet");
      __publicField12(this, "optimisticQueryResults");
      __publicField12(this, "_transitionHandlerCounter", 0);
      __publicField12(this, "_nextRequestId");
      __publicField12(this, "_onTransitionFns", /* @__PURE__ */ new Map());
      __publicField12(this, "_sessionId");
      __publicField12(this, "firstMessageReceived", false);
      __publicField12(this, "debug");
      __publicField12(this, "logger");
      __publicField12(this, "maxObservedTimestamp");
      __publicField12(this, "connectionStateSubscribers", /* @__PURE__ */ new Map());
      __publicField12(this, "nextConnectionStateSubscriberId", 0);
      __publicField12(this, "_lastPublishedConnectionState");
      __publicField12(this, "markConnectionStateDirty", () => {
        void Promise.resolve().then(() => {
          const curConnectionState = this.connectionState();
          if (JSON.stringify(curConnectionState) !== JSON.stringify(this._lastPublishedConnectionState)) {
            this._lastPublishedConnectionState = curConnectionState;
            for (const cb of this.connectionStateSubscribers.values()) {
              cb(curConnectionState);
            }
          }
        });
      });
      __publicField12(this, "mark", (name) => {
        if (this.debug) {
          mark(name, this.sessionId);
        }
      });
      if (typeof address === "object") {
        throw new Error(
          "Passing a ClientConfig object is no longer supported. Pass the URL of the Convex deployment as a string directly."
        );
      }
      if (options?.skipConvexDeploymentUrlCheck !== true) {
        validateDeploymentUrl(address);
      }
      options = { ...options };
      const authRefreshTokenLeewaySeconds = options.authRefreshTokenLeewaySeconds ?? 10;
      let webSocketConstructor = options.webSocketConstructor;
      if (!webSocketConstructor && typeof WebSocket === "undefined") {
        throw new Error(
          "No WebSocket global variable defined! To use Convex in an environment without WebSocket try the HTTP client: https://docs.convex.dev/api/classes/browser.ConvexHttpClient"
        );
      }
      webSocketConstructor = webSocketConstructor || WebSocket;
      this.debug = options.reportDebugInfoToConvex ?? false;
      this.address = address;
      this.logger = options.logger === false ? instantiateNoopLogger({ verbose: options.verbose ?? false }) : options.logger !== true && options.logger ? options.logger : instantiateDefaultLogger({ verbose: options.verbose ?? false });
      const i = address.search("://");
      if (i === -1) {
        throw new Error("Provided address was not an absolute URL.");
      }
      const origin = address.substring(i + 3);
      const protocol = address.substring(0, i);
      let wsProtocol;
      if (protocol === "http") {
        wsProtocol = "ws";
      } else if (protocol === "https") {
        wsProtocol = "wss";
      } else {
        throw new Error(`Unknown parent protocol ${protocol}`);
      }
      const wsUri = `${wsProtocol}://${origin}/api/${version}/sync`;
      this.state = new LocalSyncState();
      this.remoteQuerySet = new RemoteQuerySet(
        (queryId) => this.state.queryPath(queryId),
        this.logger
      );
      this.requestManager = new RequestManager(
        this.logger,
        this.markConnectionStateDirty
      );
      const pauseSocket = () => {
        this.webSocketManager.pause();
        this.state.pause();
      };
      this.authenticationManager = new AuthenticationManager(
        this.state,
        {
          authenticate: (token) => {
            const message = this.state.setAuth(token);
            this.webSocketManager.sendMessage(message);
            return message.baseVersion;
          },
          stopSocket: () => this.webSocketManager.stop(),
          tryRestartSocket: () => this.webSocketManager.tryRestart(),
          pauseSocket,
          resumeSocket: () => this.webSocketManager.resume(),
          clearAuth: () => {
            this.clearAuth();
          }
        },
        {
          logger: this.logger,
          refreshTokenLeewaySeconds: authRefreshTokenLeewaySeconds,
          initialAuthTokenReuse: options.initialAuthTokenReuse ?? false
        }
      );
      this.optimisticQueryResults = new OptimisticQueryResults();
      this.addOnTransitionHandler((transition) => {
        onTransition(transition.queries.map((q) => q.token));
      });
      this._nextRequestId = 0;
      this._sessionId = newSessionId(this.logger);
      const { unsavedChangesWarning } = options;
      if (typeof window === "undefined" || typeof window.addEventListener === "undefined") {
        if (unsavedChangesWarning === true) {
          throw new Error(
            "unsavedChangesWarning requested, but window.addEventListener not found! Remove {unsavedChangesWarning: true} from Convex client options."
          );
        }
      } else if (unsavedChangesWarning !== false) {
        window.addEventListener("beforeunload", (e) => {
          if (this.requestManager.hasIncompleteRequests()) {
            e.preventDefault();
            const confirmationMessage = "Are you sure you want to leave? Your changes may not be saved.";
            (e || window.event).returnValue = confirmationMessage;
            return confirmationMessage;
          }
        });
      }
      this.webSocketManager = new WebSocketManager(
        wsUri,
        {
          onOpen: (reconnectMetadata) => {
            this.mark("convexWebSocketOpen");
            this.webSocketManager.sendMessage({
              ...reconnectMetadata,
              type: "Connect",
              sessionId: this._sessionId,
              maxObservedTimestamp: this.maxObservedTimestamp
            });
            this.remoteQuerySet = new RemoteQuerySet(
              (queryId) => this.state.queryPath(queryId),
              this.logger
            );
            const [querySetModification, authModification] = this.state.restart();
            if (authModification) {
              this.webSocketManager.sendMessage(authModification);
            }
            this.webSocketManager.sendMessage(querySetModification);
            for (const message of this.requestManager.restart()) {
              this.webSocketManager.sendMessage(message);
            }
          },
          onResume: () => {
            const [querySetModification, authModification] = this.state.resume();
            if (authModification) {
              this.webSocketManager.sendMessage(authModification);
            }
            if (querySetModification) {
              this.webSocketManager.sendMessage(querySetModification);
            }
            for (const message of this.requestManager.resume()) {
              this.webSocketManager.sendMessage(message);
            }
          },
          onMessage: (serverMessage) => {
            if (!this.firstMessageReceived) {
              this.firstMessageReceived = true;
              this.mark("convexFirstMessageReceived");
              this.reportMarks();
            }
            switch (serverMessage.type) {
              case "Transition": {
                this.observedTimestamp(serverMessage.endVersion.ts);
                this.authenticationManager.onTransition(serverMessage);
                this.remoteQuerySet.transition(serverMessage);
                this.state.transition(serverMessage);
                const completedRequests = this.requestManager.removeCompleted(
                  this.remoteQuerySet.timestamp()
                );
                this.notifyOnQueryResultChanges(completedRequests);
                break;
              }
              case "MutationResponse": {
                if (serverMessage.success) {
                  this.observedTimestamp(serverMessage.ts);
                }
                const completedMutationInfo = this.requestManager.onResponse(serverMessage);
                if (completedMutationInfo !== null) {
                  this.notifyOnQueryResultChanges(
                    /* @__PURE__ */ new Map([
                      [
                        completedMutationInfo.requestId,
                        completedMutationInfo.result
                      ]
                    ])
                  );
                }
                break;
              }
              case "ActionResponse": {
                this.requestManager.onResponse(serverMessage);
                break;
              }
              case "AuthError": {
                this.authenticationManager.onAuthError(serverMessage);
                break;
              }
              case "FatalError": {
                const error = logFatalError(this.logger, serverMessage.error);
                void this.webSocketManager.terminate();
                throw error;
              }
              default: {
                serverMessage;
              }
            }
            return {
              hasSyncedPastLastReconnect: this.hasSyncedPastLastReconnect()
            };
          },
          onServerDisconnectError: options.onServerDisconnectError
        },
        webSocketConstructor,
        this.logger,
        this.markConnectionStateDirty,
        this.debug
      );
      this.mark("convexClientConstructed");
      if (options.expectAuth) {
        pauseSocket();
      }
    }
    /**
     * Return true if there is outstanding work from prior to the time of the most recent restart.
     * This indicates that the client has not proven itself to have gotten past the issue that
     * potentially led to the restart. Use this to influence when to reset backoff after a failure.
     */
    hasSyncedPastLastReconnect() {
      const hasSyncedPastLastReconnect = this.requestManager.hasSyncedPastLastReconnect() && this.state.hasSyncedPastLastReconnect();
      return hasSyncedPastLastReconnect;
    }
    observedTimestamp(observedTs) {
      if (this.maxObservedTimestamp === void 0 || this.maxObservedTimestamp.lessThanOrEqual(observedTs)) {
        this.maxObservedTimestamp = observedTs;
      }
    }
    getMaxObservedTimestamp() {
      return this.maxObservedTimestamp;
    }
    /**
     * Compute the current query results based on the remoteQuerySet and the
     * current optimistic updates and call `onTransition` for all the changed
     * queries.
     *
     * @param completedMutations - A set of mutation IDs whose optimistic updates
     * are no longer needed.
     */
    notifyOnQueryResultChanges(completedRequests) {
      const remoteQueryResults = this.remoteQuerySet.remoteQueryResults();
      const queryTokenToValue = /* @__PURE__ */ new Map();
      for (const [queryId, result] of remoteQueryResults) {
        const queryToken = this.state.queryToken(queryId);
        if (queryToken !== null) {
          const query = {
            result,
            udfPath: this.state.queryPath(queryId),
            args: this.state.queryArgs(queryId)
          };
          queryTokenToValue.set(queryToken, query);
        }
      }
      const changedQueryTokens = this.optimisticQueryResults.ingestQueryResultsFromServer(
        queryTokenToValue,
        new Set(completedRequests.keys())
      );
      this.handleTransition({
        queries: changedQueryTokens.map((token) => {
          const optimisticResult = this.optimisticQueryResults.rawQueryResult(token);
          return {
            token,
            modification: {
              kind: "Updated",
              result: optimisticResult
            }
          };
        }),
        reflectedMutations: Array.from(completedRequests).map(
          ([requestId, result]) => ({
            requestId,
            result
          })
        ),
        timestamp: this.remoteQuerySet.timestamp()
      });
    }
    handleTransition(transition) {
      for (const fn of this._onTransitionFns.values()) {
        fn(transition);
      }
    }
    /**
     * Add a handler that will be called on a transition.
     *
     * Any external side effects (e.g. setting React state) should be handled here.
     *
     * @param fn
     *
     * @returns
     */
    addOnTransitionHandler(fn) {
      const id = this._transitionHandlerCounter++;
      this._onTransitionFns.set(id, fn);
      return () => this._onTransitionFns.delete(id);
    }
    /**
     * Get the current JWT auth token and decoded claims.
     */
    getCurrentAuthClaims() {
      const authToken = this.state.getAuth();
      let decoded = {};
      if (authToken && authToken.tokenType === "User") {
        try {
          decoded = authToken ? jwtDecode(authToken.value) : {};
        } catch {
          decoded = {};
        }
      } else {
        return void 0;
      }
      return { token: authToken.value, decoded };
    }
    /**
     * Set the authentication token to be used for subsequent queries and mutations.
     * `fetchToken` will be called automatically again if a token expires.
     * `fetchToken` should return `null` if the token cannot be retrieved, for example
     * when the user's rights were permanently revoked.
     * @param fetchToken - an async function returning the JWT-encoded OpenID Connect Identity Token
     * @param onChange - a callback that will be called when the authentication status changes
     * @param onRefreshChange - a callback called with `true` when the socket is paused to fetch a replacement token after a server rejection, and `false` when refresh completes
     */
    setAuth(fetchToken, onChange, onRefreshChange) {
      void this.authenticationManager.setConfig(
        fetchToken,
        onChange,
        onRefreshChange
      );
    }
    hasAuth() {
      return this.state.hasAuth();
    }
    /** @internal */
    setAdminAuth(value, fakeUserIdentity) {
      const message = this.state.setAdminAuth(value, fakeUserIdentity);
      this.webSocketManager.sendMessage(message);
    }
    clearAuth() {
      const message = this.state.clearAuth();
      this.webSocketManager.sendMessage(message);
    }
    /**
       * Subscribe to a query function.
       *
       * Whenever this query's result changes, the `onTransition` callback
       * passed into the constructor will be called.
       *
       * @param name - The name of the query.
       * @param args - An arguments object for the query. If this is omitted, the
       * arguments will be `{}`.
       * @param options - A {@link SubscribeOptions} options object for this query.
    
       * @returns An object containing a {@link QueryToken} corresponding to this
       * query and an `unsubscribe` callback.
       */
    subscribe(name, args, options) {
      const argsObject = parseArgs(args);
      const { modification, queryToken, unsubscribe } = this.state.subscribe(
        name,
        argsObject,
        options?.journal,
        options?.componentPath
      );
      if (modification !== null) {
        this.webSocketManager.sendMessage(modification);
      }
      return {
        queryToken,
        unsubscribe: () => {
          const modification2 = unsubscribe();
          if (modification2) {
            this.webSocketManager.sendMessage(modification2);
          }
        }
      };
    }
    /**
     * A query result based only on the current, local state.
     *
     * The only way this will return a value is if we're already subscribed to the
     * query or its value has been set optimistically.
     */
    localQueryResult(udfPath, args) {
      const argsObject = parseArgs(args);
      const queryToken = serializePathAndArgs(udfPath, argsObject);
      return this.optimisticQueryResults.queryResult(queryToken);
    }
    /**
     * Get query result by query token based on current, local state
     *
     * The only way this will return a value is if we're already subscribed to the
     * query or its value has been set optimistically.
     *
     * @internal
     */
    localQueryResultByToken(queryToken) {
      return this.optimisticQueryResults.queryResult(queryToken);
    }
    /**
     * Whether local query result is available for a token.
     *
     * This method does not throw if the result is an error.
     *
     * @internal
     */
    hasLocalQueryResultByToken(queryToken) {
      return this.optimisticQueryResults.hasQueryResult(queryToken);
    }
    /**
     * @internal
     */
    localQueryLogs(udfPath, args) {
      const argsObject = parseArgs(args);
      const queryToken = serializePathAndArgs(udfPath, argsObject);
      return this.optimisticQueryResults.queryLogs(queryToken);
    }
    /**
     * Retrieve the current {@link QueryJournal} for this query function.
     *
     * If we have not yet received a result for this query, this will be `undefined`.
     *
     * @param name - The name of the query.
     * @param args - The arguments object for this query.
     * @returns The query's {@link QueryJournal} or `undefined`.
     */
    queryJournal(name, args) {
      const argsObject = parseArgs(args);
      const queryToken = serializePathAndArgs(name, argsObject);
      return this.state.queryJournal(queryToken);
    }
    /**
     * Get the current {@link ConnectionState} between the client and the Convex
     * backend.
     *
     * @returns The {@link ConnectionState} with the Convex backend.
     */
    connectionState() {
      const wsConnectionState = this.webSocketManager.connectionState();
      return {
        hasInflightRequests: this.requestManager.hasInflightRequests(),
        isWebSocketConnected: wsConnectionState.isConnected,
        hasEverConnected: wsConnectionState.hasEverConnected,
        connectionCount: wsConnectionState.connectionCount,
        connectionRetries: wsConnectionState.connectionRetries,
        timeOfOldestInflightRequest: this.requestManager.timeOfOldestInflightRequest(),
        inflightMutations: this.requestManager.inflightMutations(),
        inflightActions: this.requestManager.inflightActions()
      };
    }
    /**
     * Subscribe to the {@link ConnectionState} between the client and the Convex
     * backend, calling a callback each time it changes.
     *
     * Subscribed callbacks will be called when any part of ConnectionState changes.
     * ConnectionState may grow in future versions (e.g. to provide a array of
     * inflight requests) in which case callbacks would be called more frequently.
     *
     * @returns An unsubscribe function to stop listening.
     */
    subscribeToConnectionState(cb) {
      const id = this.nextConnectionStateSubscriberId++;
      this.connectionStateSubscribers.set(id, cb);
      return () => {
        this.connectionStateSubscribers.delete(id);
      };
    }
    /**
       * Execute a mutation function.
       *
       * @param name - The name of the mutation.
       * @param args - An arguments object for the mutation. If this is omitted,
       * the arguments will be `{}`.
       * @param options - A {@link MutationOptions} options object for this mutation.
    
       * @returns - A promise of the mutation's result.
       */
    async mutation(name, args, options) {
      const result = await this.mutationInternal(name, args, options);
      if (!result.success) {
        if (result.errorData !== void 0) {
          throw forwardData(
            result,
            new ConvexError(
              createHybridErrorStacktrace("mutation", name, result)
            )
          );
        }
        throw new Error(createHybridErrorStacktrace("mutation", name, result));
      }
      return result.value;
    }
    /**
     * @internal
     */
    async mutationInternal(udfPath, args, options, componentPath) {
      const { mutationPromise } = this.enqueueMutation(
        udfPath,
        args,
        options,
        componentPath
      );
      return mutationPromise;
    }
    /**
     * @internal
     */
    enqueueMutation(udfPath, args, options, componentPath) {
      const mutationArgs = parseArgs(args);
      this.tryReportLongDisconnect();
      const requestId = this.nextRequestId;
      this._nextRequestId++;
      if (options !== void 0) {
        const optimisticUpdate = options.optimisticUpdate;
        if (optimisticUpdate !== void 0) {
          const wrappedUpdate = (localQueryStore) => {
            const result = optimisticUpdate(
              localQueryStore,
              mutationArgs
            );
            if (result instanceof Promise) {
              this.logger.warn(
                "Optimistic update handler returned a Promise. Optimistic updates should be synchronous."
              );
            }
          };
          const changedQueryTokens = this.optimisticQueryResults.applyOptimisticUpdate(
            wrappedUpdate,
            requestId
          );
          const changedQueries = changedQueryTokens.map((token) => {
            const localResult = this.localQueryResultByToken(token);
            return {
              token,
              modification: {
                kind: "Updated",
                result: localResult === void 0 ? void 0 : {
                  success: true,
                  value: localResult,
                  logLines: []
                }
              }
            };
          });
          this.handleTransition({
            queries: changedQueries,
            reflectedMutations: [],
            timestamp: this.remoteQuerySet.timestamp()
          });
        }
      }
      const message = {
        type: "Mutation",
        requestId,
        udfPath,
        componentPath,
        args: [convexToJson(mutationArgs)]
      };
      const mightBeSent = this.webSocketManager.sendMessage(message);
      const mutationPromise = this.requestManager.request(message, mightBeSent);
      return {
        requestId,
        mutationPromise
      };
    }
    /**
     * Execute an action function.
     *
     * @param name - The name of the action.
     * @param args - An arguments object for the action. If this is omitted,
     * the arguments will be `{}`.
     * @returns A promise of the action's result.
     */
    async action(name, args) {
      const result = await this.actionInternal(name, args);
      if (!result.success) {
        if (result.errorData !== void 0) {
          throw forwardData(
            result,
            new ConvexError(createHybridErrorStacktrace("action", name, result))
          );
        }
        throw new Error(createHybridErrorStacktrace("action", name, result));
      }
      return result.value;
    }
    /**
     * @internal
     */
    async actionInternal(udfPath, args, componentPath) {
      const actionArgs = parseArgs(args);
      const requestId = this.nextRequestId;
      this._nextRequestId++;
      this.tryReportLongDisconnect();
      const message = {
        type: "Action",
        requestId,
        udfPath,
        componentPath,
        args: [convexToJson(actionArgs)]
      };
      const mightBeSent = this.webSocketManager.sendMessage(message);
      return this.requestManager.request(message, mightBeSent);
    }
    /**
     * Close any network handles associated with this client and stop all subscriptions.
     *
     * Call this method when you're done with an {@link BaseConvexClient} to
     * dispose of its sockets and resources.
     *
     * @returns A `Promise` fulfilled when the connection has been completely closed.
     */
    async close() {
      this.authenticationManager.stop();
      return this.webSocketManager.terminate();
    }
    /**
     * Return the address for this client, useful for creating a new client.
     *
     * Not guaranteed to match the address with which this client was constructed:
     * it may be canonicalized.
     */
    get url() {
      return this.address;
    }
    /**
     * @internal
     */
    get nextRequestId() {
      return this._nextRequestId;
    }
    /**
     * @internal
     */
    get sessionId() {
      return this._sessionId;
    }
    /**
     * Reports performance marks to the server. This should only be called when
     * we have a functional websocket.
     */
    reportMarks() {
      if (this.debug) {
        const report = getMarksReport(this.sessionId);
        this.webSocketManager.sendMessage({
          type: "Event",
          eventType: "ClientConnect",
          event: report
        });
      }
    }
    tryReportLongDisconnect() {
      if (!this.debug) {
        return;
      }
      const timeOfOldestRequest = this.connectionState().timeOfOldestInflightRequest;
      if (timeOfOldestRequest === null || Date.now() - timeOfOldestRequest.getTime() <= 60 * 1e3) {
        return;
      }
      const endpoint = `${this.address}/api/debug_event`;
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Convex-Client": `npm-${version}`
        },
        body: JSON.stringify({ event: "LongWebsocketDisconnect" })
      }).then((response) => {
        if (!response.ok) {
          this.logger.warn(
            "Analytics request failed with response:",
            response.body
          );
        }
      }).catch((error) => {
        this.logger.warn("Analytics response failed with error:", error);
      });
    }
  };

  // node_modules/convex/dist/esm/browser/sync/pagination.js
  function asPaginationResult(value) {
    if (typeof value !== "object" || value === null || !Array.isArray(value.page) || typeof value.isDone !== "boolean" || typeof value.continueCursor !== "string") {
      throw new Error(`Not a valid paginated query result: ${value?.toString()}`);
    }
    return value;
  }

  // node_modules/convex/dist/esm/browser/sync/paginated_query_client.js
  var __defProp13 = Object.defineProperty;
  var __defNormalProp13 = (obj, key, value) => key in obj ? __defProp13(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField13 = (obj, key, value) => __defNormalProp13(obj, typeof key !== "symbol" ? key + "" : key, value);
  var PaginatedQueryClient = class {
    constructor(client, onTransition) {
      this.client = client;
      this.onTransition = onTransition;
      __publicField13(this, "paginatedQuerySet", /* @__PURE__ */ new Map());
      __publicField13(this, "lastTransitionTs");
      this.lastTransitionTs = Long.fromNumber(0);
      this.client.addOnTransitionHandler(
        (transition) => this.onBaseTransition(transition)
      );
    }
    /**
     * Subscribe to a paginated query.
     *
     * @param name - The name of the paginated query function
     * @param args - Arguments for the query (excluding paginationOpts)
     * @param options - Pagination options including initialNumItems
     * @returns Object with paginatedQueryToken and unsubscribe function
     */
    subscribe(name, args, options) {
      const canonicalizedUdfPath = canonicalizeUdfPath(name);
      const token = serializePaginatedPathAndArgs(
        canonicalizedUdfPath,
        args,
        options
      );
      const unsubscribe = () => this.removePaginatedQuerySubscriber(token);
      const existingEntry = this.paginatedQuerySet.get(token);
      if (existingEntry) {
        existingEntry.numSubscribers += 1;
        return {
          paginatedQueryToken: token,
          unsubscribe
        };
      }
      this.paginatedQuerySet.set(token, {
        token,
        canonicalizedUdfPath,
        args,
        numSubscribers: 1,
        options: { initialNumItems: options.initialNumItems },
        nextPageKey: 0,
        pageKeys: [],
        pageKeyToQuery: /* @__PURE__ */ new Map(),
        ongoingSplits: /* @__PURE__ */ new Map(),
        skip: false,
        id: options.id
      });
      this.addPageToPaginatedQuery(token, null, options.initialNumItems);
      return {
        paginatedQueryToken: token,
        unsubscribe
      };
    }
    /**
     * Get current results for a paginated query based on local state.
     *
     * Throws an error when one of the pages has errored.
     */
    localQueryResult(name, args, options) {
      const canonicalizedUdfPath = canonicalizeUdfPath(name);
      const token = serializePaginatedPathAndArgs(
        canonicalizedUdfPath,
        args,
        options
      );
      return this.localQueryResultByToken(token);
    }
    /**
     * @internal
     */
    localQueryResultByToken(token) {
      const paginatedQuery = this.paginatedQuerySet.get(token);
      if (!paginatedQuery) {
        return void 0;
      }
      const activePages = this.activePageQueryTokens(paginatedQuery);
      if (activePages.length === 0) {
        return {
          results: [],
          status: "LoadingFirstPage",
          loadMore: (numItems) => {
            return this.loadMoreOfPaginatedQuery(token, numItems);
          }
        };
      }
      let allResults = [];
      let hasUndefined = false;
      let isDone = false;
      for (const pageToken of activePages) {
        const result = this.client.localQueryResultByToken(pageToken);
        if (result === void 0) {
          hasUndefined = true;
          isDone = false;
          continue;
        }
        const paginationResult = asPaginationResult(result);
        allResults = allResults.concat(paginationResult.page);
        isDone = !!paginationResult.isDone;
      }
      let status;
      if (hasUndefined) {
        status = allResults.length === 0 ? "LoadingFirstPage" : "LoadingMore";
      } else if (isDone) {
        status = "Exhausted";
      } else {
        status = "CanLoadMore";
      }
      return {
        results: allResults,
        status,
        loadMore: (numItems) => {
          return this.loadMoreOfPaginatedQuery(token, numItems);
        }
      };
    }
    onBaseTransition(transition) {
      const changedBaseTokens = transition.queries.map((q) => q.token);
      const changed = this.queriesContainingTokens(changedBaseTokens);
      let paginatedQueries = [];
      if (changed.length > 0) {
        this.processPaginatedQuerySplits(
          changed,
          (token) => this.client.localQueryResultByToken(token)
        );
        paginatedQueries = changed.map((token) => ({
          token,
          modification: {
            kind: "Updated",
            result: this.localQueryResultByToken(token)
          }
        }));
      }
      const extendedTransition = {
        ...transition,
        paginatedQueries
      };
      this.onTransition(extendedTransition);
    }
    /**
     * Load more items for a paginated query.
     *
     * This *always* causes a transition, the status of the query
     * has probably changed from "CanLoadMore" to "LoadingMore".
     * Data might have changed too: maybe a subscription to this page
     * query already exists (unlikely but possible) or this page query
     * has an optimistic update providing some initial data.
     *
     * @internal
     */
    loadMoreOfPaginatedQuery(token, numItems) {
      this.mustGetPaginatedQuery(token);
      const lastPageToken = this.queryTokenForLastPageOfPaginatedQuery(token);
      const lastPageResult = this.client.localQueryResultByToken(lastPageToken);
      if (!lastPageResult) {
        return false;
      }
      const paginationResult = asPaginationResult(lastPageResult);
      if (paginationResult.isDone) {
        return false;
      }
      this.addPageToPaginatedQuery(
        token,
        paginationResult.continueCursor,
        numItems
      );
      const loadMoreTransition = {
        timestamp: this.lastTransitionTs,
        reflectedMutations: [],
        queries: [],
        paginatedQueries: [
          {
            token,
            modification: {
              kind: "Updated",
              result: this.localQueryResultByToken(token)
            }
          }
        ]
      };
      this.onTransition(loadMoreTransition);
      return true;
    }
    /**
     * @internal
     */
    queriesContainingTokens(queryTokens) {
      if (queryTokens.length === 0) {
        return [];
      }
      const changed = [];
      const queryTokenSet = new Set(queryTokens);
      for (const [paginatedToken, paginatedQuery] of this.paginatedQuerySet) {
        for (const pageToken of this.allQueryTokens(paginatedQuery)) {
          if (queryTokenSet.has(pageToken)) {
            changed.push(paginatedToken);
            break;
          }
        }
      }
      return changed;
    }
    /**
     * @internal
     */
    processPaginatedQuerySplits(changed, getResult) {
      for (const paginatedQueryToken of changed) {
        const paginatedQuery = this.mustGetPaginatedQuery(paginatedQueryToken);
        const { ongoingSplits, pageKeyToQuery, pageKeys } = paginatedQuery;
        for (const [pageKey, [splitKey1, splitKey2]] of ongoingSplits) {
          const bothNewPagesLoaded = getResult(pageKeyToQuery.get(splitKey1).queryToken) !== void 0 && getResult(pageKeyToQuery.get(splitKey2).queryToken) !== void 0;
          if (bothNewPagesLoaded) {
            this.completePaginatedQuerySplit(
              paginatedQuery,
              pageKey,
              splitKey1,
              splitKey2
            );
          }
        }
        for (const pageKey of pageKeys) {
          if (ongoingSplits.has(pageKey)) {
            continue;
          }
          const pageEntry = pageKeyToQuery.get(pageKey);
          if (!pageEntry) {
            throw new Error(`No page query for active pageKey ${pageKey}`);
          }
          const pageResult = getResult(pageEntry.queryToken);
          if (!pageResult) {
            continue;
          }
          const result = asPaginationResult(pageResult);
          const shouldSplit = result.splitCursor && (result.pageStatus === "SplitRecommended" || result.pageStatus === "SplitRequired" || // This client-driven page splitting condition will change in the future.
          result.page.length > paginatedQuery.options.initialNumItems * 2);
          if (shouldSplit) {
            this.splitPaginatedQueryPage(
              paginatedQuery,
              pageKey,
              pageEntry.cursor,
              result.splitCursor,
              // we just checked
              result.continueCursor
            );
          }
        }
      }
    }
    splitPaginatedQueryPage(paginatedQuery, pageKey, startCursor, splitCursor, continueCursor) {
      const splitKey1 = paginatedQuery.nextPageKey++;
      const splitKey2 = paginatedQuery.nextPageKey++;
      const paginationOpts = {
        numItems: paginatedQuery.options.initialNumItems,
        id: paginatedQuery.id
      };
      const firstSubscription = this.client.subscribe(
        paginatedQuery.canonicalizedUdfPath,
        {
          ...paginatedQuery.args,
          paginationOpts: {
            ...paginationOpts,
            cursor: startCursor,
            endCursor: splitCursor
          }
        }
      );
      paginatedQuery.pageKeyToQuery.set(splitKey1, {
        ...firstSubscription,
        cursor: startCursor
      });
      const secondSubscription = this.client.subscribe(
        paginatedQuery.canonicalizedUdfPath,
        {
          ...paginatedQuery.args,
          paginationOpts: {
            ...paginationOpts,
            cursor: splitCursor,
            endCursor: continueCursor
          }
        }
      );
      paginatedQuery.pageKeyToQuery.set(splitKey2, {
        ...secondSubscription,
        cursor: splitCursor
      });
      paginatedQuery.ongoingSplits.set(pageKey, [splitKey1, splitKey2]);
    }
    /**
     * @internal
     */
    addPageToPaginatedQuery(token, continueCursor, numItems) {
      const paginatedQuery = this.mustGetPaginatedQuery(token);
      const pageKey = paginatedQuery.nextPageKey++;
      const paginationOpts = {
        cursor: continueCursor,
        numItems,
        id: paginatedQuery.id
      };
      const pageArgs = {
        ...paginatedQuery.args,
        paginationOpts
      };
      const subscription = this.client.subscribe(
        paginatedQuery.canonicalizedUdfPath,
        pageArgs
      );
      paginatedQuery.pageKeys.push(pageKey);
      paginatedQuery.pageKeyToQuery.set(pageKey, {
        ...subscription,
        cursor: continueCursor
      });
      return subscription;
    }
    removePaginatedQuerySubscriber(token) {
      const paginatedQuery = this.paginatedQuerySet.get(token);
      if (!paginatedQuery) {
        return;
      }
      paginatedQuery.numSubscribers -= 1;
      if (paginatedQuery.numSubscribers > 0) {
        return;
      }
      for (const subscription of paginatedQuery.pageKeyToQuery.values()) {
        subscription.unsubscribe();
      }
      this.paginatedQuerySet.delete(token);
    }
    completePaginatedQuerySplit(paginatedQuery, pageKey, splitKey1, splitKey2) {
      const originalQuery = paginatedQuery.pageKeyToQuery.get(pageKey);
      paginatedQuery.pageKeyToQuery.delete(pageKey);
      const pageIndex = paginatedQuery.pageKeys.indexOf(pageKey);
      paginatedQuery.pageKeys.splice(pageIndex, 1, splitKey1, splitKey2);
      paginatedQuery.ongoingSplits.delete(pageKey);
      originalQuery.unsubscribe();
    }
    /** The query tokens for all active pages, in result order */
    activePageQueryTokens(paginatedQuery) {
      return paginatedQuery.pageKeys.map(
        (pageKey) => paginatedQuery.pageKeyToQuery.get(pageKey).queryToken
      );
    }
    allQueryTokens(paginatedQuery) {
      return Array.from(paginatedQuery.pageKeyToQuery.values()).map(
        (sub) => sub.queryToken
      );
    }
    queryTokenForLastPageOfPaginatedQuery(token) {
      const paginatedQuery = this.mustGetPaginatedQuery(token);
      const lastPageKey = paginatedQuery.pageKeys[paginatedQuery.pageKeys.length - 1];
      if (lastPageKey === void 0) {
        throw new Error(`No pages for paginated query ${token}`);
      }
      return paginatedQuery.pageKeyToQuery.get(lastPageKey).queryToken;
    }
    mustGetPaginatedQuery(token) {
      const paginatedQuery = this.paginatedQuerySet.get(token);
      if (!paginatedQuery) {
        throw new Error("paginated query no longer exists for token " + token);
      }
      return paginatedQuery;
    }
  };

  // node_modules/convex/dist/esm/browser/simple_client.js
  var __defProp14 = Object.defineProperty;
  var __defNormalProp14 = (obj, key, value) => key in obj ? __defProp14(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField14 = (obj, key, value) => __defNormalProp14(obj, typeof key !== "symbol" ? key + "" : key, value);
  var defaultWebSocketConstructor;
  var ConvexClient = class {
    /**
     * Construct a client and immediately initiate a WebSocket connection to the passed address.
     *
     * @public
     */
    constructor(address, options = {}) {
      __publicField14(this, "listeners");
      __publicField14(this, "_client");
      __publicField14(this, "_paginatedClient");
      __publicField14(this, "callNewListenersWithCurrentValuesTimer");
      __publicField14(this, "_closed");
      __publicField14(this, "_disabled");
      if (options.skipConvexDeploymentUrlCheck !== true) {
        validateDeploymentUrl(address);
      }
      const { disabled, ...baseOptions } = options;
      this._closed = false;
      this._disabled = !!disabled;
      if (defaultWebSocketConstructor && !("webSocketConstructor" in baseOptions) && typeof WebSocket === "undefined") {
        baseOptions.webSocketConstructor = defaultWebSocketConstructor;
      }
      if (typeof window === "undefined" && !("unsavedChangesWarning" in baseOptions)) {
        baseOptions.unsavedChangesWarning = false;
      }
      if (!this.disabled) {
        this._client = new BaseConvexClient(
          address,
          () => {
          },
          // NOP, let the paginated query client do it all
          baseOptions
        );
        this._paginatedClient = new PaginatedQueryClient(
          this._client,
          (transition) => this._transition(transition)
        );
      }
      this.listeners = /* @__PURE__ */ new Set();
    }
    /**
     * Once closed no registered callbacks will fire again.
     */
    get closed() {
      return this._closed;
    }
    get client() {
      if (this._client) return this._client;
      throw new Error("ConvexClient is disabled");
    }
    /**
     * @internal
     */
    get paginatedClient() {
      if (this._paginatedClient) return this._paginatedClient;
      throw new Error("ConvexClient is disabled");
    }
    get disabled() {
      return this._disabled;
    }
    /**
     * Call a callback whenever a new result for a query is received. The callback
     * will run soon after being registered if a result for the query is already
     * in memory.
     *
     * The return value is an {@link Unsubscribe} object which is both a function
     * an an object with properties. Both of the patterns below work with this object:
     *
     *```ts
     * // call the return value as a function
     * const unsubscribe = client.onUpdate(api.messages.list, {}, (messages) => {
     *   console.log(messages);
     * });
     * unsubscribe();
     *
     * // unpack the return value into its properties
     * const {
     *   getCurrentValue,
     *   unsubscribe,
     * } = client.onUpdate(api.messages.list, {}, (messages) => {
     *   console.log(messages);
     * });
     *```
     *
     * @param query - A {@link server.FunctionReference} for the public query to run.
     * @param args - The arguments to run the query with.
     * @param callback - Function to call when the query result updates.
     * @param onError - Function to call when the query result updates with an error.
     * If not provided, errors will be thrown instead of calling the callback.
     *
     * @return an {@link Unsubscribe} function to stop calling the onUpdate function.
     */
    onUpdate(query, args, callback, onError) {
      if (this.disabled) {
        return this.createDisabledUnsubscribe();
      }
      const { queryToken, unsubscribe } = this.client.subscribe(
        getFunctionName(query),
        args
      );
      const queryInfo = {
        queryToken,
        callback,
        onError,
        unsubscribe,
        hasEverRun: false,
        query,
        args,
        paginationOptions: void 0
      };
      this.listeners.add(queryInfo);
      if (this.queryResultReady(queryToken) && this.callNewListenersWithCurrentValuesTimer === void 0) {
        this.callNewListenersWithCurrentValuesTimer = setTimeout(
          () => this.callNewListenersWithCurrentValues(),
          0
        );
      }
      const unsubscribeProps = {
        unsubscribe: () => {
          if (this.closed) {
            return;
          }
          this.listeners.delete(queryInfo);
          unsubscribe();
        },
        getCurrentValue: () => this.client.localQueryResultByToken(queryToken),
        getQueryLogs: () => this.client.localQueryLogs(queryToken)
      };
      const ret = unsubscribeProps.unsubscribe;
      Object.assign(ret, unsubscribeProps);
      return ret;
    }
    /**
     * Call a callback whenever a new result for a paginated query is received.
     *
     * This is an experimental preview: the final API may change.
     * In particular, caching behavior, page splitting, and required paginated query options
     * may change.
     *
     * @param query - A {@link server.FunctionReference} for the public query to run.
     * @param args - The arguments to run the query with.
     * @param options - Options for the paginated query including initialNumItems and id.
     * @param callback - Function to call when the query result updates.
     * @param onError - Function to call when the query result updates with an error.
     *
     * @return an {@link Unsubscribe} function to stop calling the callback.
     */
    onPaginatedUpdate_experimental(query, args, options, callback, onError) {
      if (this.disabled) {
        return this.createDisabledUnsubscribe();
      }
      const paginationOptions = {
        initialNumItems: options.initialNumItems,
        id: -1
      };
      const { paginatedQueryToken, unsubscribe } = this.paginatedClient.subscribe(
        getFunctionName(query),
        args,
        // Simple client doesn't use IDs, there's no expectation that these queries remain separate.
        paginationOptions
      );
      const queryInfo = {
        queryToken: paginatedQueryToken,
        callback,
        onError,
        unsubscribe,
        hasEverRun: false,
        query,
        args,
        paginationOptions
      };
      this.listeners.add(queryInfo);
      if (!!this.paginatedClient.localQueryResultByToken(paginatedQueryToken) && this.callNewListenersWithCurrentValuesTimer === void 0) {
        this.callNewListenersWithCurrentValuesTimer = setTimeout(
          () => this.callNewListenersWithCurrentValues(),
          0
        );
      }
      const unsubscribeProps = {
        unsubscribe: () => {
          if (this.closed) {
            return;
          }
          this.listeners.delete(queryInfo);
          unsubscribe();
        },
        getCurrentValue: () => {
          const result = this.paginatedClient.localQueryResult(
            getFunctionName(query),
            args,
            paginationOptions
          );
          return result;
        },
        getQueryLogs: () => []
        // Paginated queries don't aggregate their logs
      };
      const ret = unsubscribeProps.unsubscribe;
      Object.assign(ret, unsubscribeProps);
      return ret;
    }
    // Run all callbacks that have never been run before if they have a query
    // result available now.
    callNewListenersWithCurrentValues() {
      this.callNewListenersWithCurrentValuesTimer = void 0;
      this._transition({ queries: [], paginatedQueries: [] }, true);
    }
    queryResultReady(queryToken) {
      return this.client.hasLocalQueryResultByToken(queryToken);
    }
    createDisabledUnsubscribe() {
      const disabledUnsubscribe = (() => {
      });
      const unsubscribeProps = {
        unsubscribe: disabledUnsubscribe,
        getCurrentValue: () => void 0,
        getQueryLogs: () => void 0
      };
      Object.assign(disabledUnsubscribe, unsubscribeProps);
      return disabledUnsubscribe;
    }
    async close() {
      if (this.disabled) return;
      this.listeners.clear();
      this._closed = true;
      if (this._paginatedClient) {
        this._paginatedClient = void 0;
      }
      return this.client.close();
    }
    /**
     * Get the current JWT auth token and decoded claims.
     */
    getAuth() {
      if (this.disabled) return;
      return this.client.getCurrentAuthClaims();
    }
    /**
     * Set the authentication token to be used for subsequent queries and mutations.
     * `fetchToken` will be called automatically again if a token expires.
     * `fetchToken` should return `null` if the token cannot be retrieved, for example
     * when the user's rights were permanently revoked.
     * @param fetchToken - an async function returning the JWT (typically an OpenID Connect Identity Token)
     * @param onChange - a callback that will be called when the authentication status changes
     */
    setAuth(fetchToken, onChange) {
      if (this.disabled) return;
      this.client.setAuth(
        fetchToken,
        onChange ?? (() => {
        })
      );
    }
    /**
     * @internal
     */
    setAdminAuth(token, identity) {
      if (this.closed) {
        throw new Error("ConvexClient has already been closed.");
      }
      if (this.disabled) return;
      this.client.setAdminAuth(token, identity);
    }
    /**
     * @internal
     */
    _transition({
      queries,
      paginatedQueries
    }, callNewListeners = false) {
      const updatedQueries = [
        ...queries.map((q) => q.token),
        ...paginatedQueries.map((q) => q.token)
      ];
      for (const queryInfo of this.listeners) {
        const { callback, queryToken, onError, hasEverRun } = queryInfo;
        const isPaginatedQuery = serializedQueryTokenIsPaginated(queryToken);
        const hasResultReady = isPaginatedQuery ? !!this.paginatedClient.localQueryResultByToken(queryToken) : this.client.hasLocalQueryResultByToken(queryToken);
        if (updatedQueries.includes(queryToken) || callNewListeners && !hasEverRun && hasResultReady) {
          queryInfo.hasEverRun = true;
          let newValue;
          try {
            if (isPaginatedQuery) {
              newValue = this.paginatedClient.localQueryResultByToken(queryToken);
            } else {
              newValue = this.client.localQueryResultByToken(queryToken);
            }
          } catch (error) {
            if (!(error instanceof Error)) throw error;
            if (onError) {
              onError(
                error,
                "Second argument to onUpdate onError is reserved for later use"
              );
            } else {
              void Promise.reject(error);
            }
            continue;
          }
          callback(
            newValue,
            "Second argument to onUpdate callback is reserved for later use"
          );
        }
      }
    }
    /**
     * Execute a mutation function.
     *
     * @param mutation - A {@link server.FunctionReference} for the public mutation
     * to run.
     * @param args - An arguments object for the mutation.
     * @param options - A {@link MutationOptions} options object for the mutation.
     * @returns A promise of the mutation's result.
     */
    async mutation(mutation, args, options) {
      if (this.disabled) throw new Error("ConvexClient is disabled");
      return await this.client.mutation(getFunctionName(mutation), args, options);
    }
    /**
     * Execute an action function.
     *
     * @param action - A {@link server.FunctionReference} for the public action
     * to run.
     * @param args - An arguments object for the action.
     * @returns A promise of the action's result.
     */
    async action(action, args) {
      if (this.disabled) throw new Error("ConvexClient is disabled");
      return await this.client.action(getFunctionName(action), args);
    }
    /**
     * Fetch a query result once.
     *
     * @param query - A {@link server.FunctionReference} for the public query
     * to run.
     * @param args - An arguments object for the query.
     * @returns A promise of the query's result.
     */
    async query(query, args) {
      if (this.disabled) throw new Error("ConvexClient is disabled");
      const value = this.client.localQueryResult(getFunctionName(query), args);
      if (value !== void 0) return Promise.resolve(value);
      return new Promise((resolve, reject) => {
        const { unsubscribe } = this.onUpdate(
          query,
          args,
          (value2) => {
            unsubscribe();
            resolve(value2);
          },
          (e) => {
            unsubscribe();
            reject(e);
          }
        );
      });
    }
    /**
     * Get the current {@link ConnectionState} between the client and the Convex
     * backend.
     *
     * @returns The {@link ConnectionState} with the Convex backend.
     */
    connectionState() {
      if (this.disabled) throw new Error("ConvexClient is disabled");
      return this.client.connectionState();
    }
    /**
     * Subscribe to the {@link ConnectionState} between the client and the Convex
     * backend, calling a callback each time it changes.
     *
     * Subscribed callbacks will be called when any part of ConnectionState changes.
     * ConnectionState may grow in future versions (e.g. to provide a array of
     * inflight requests) in which case callbacks would be called more frequently.
     *
     * @returns An unsubscribe function to stop listening.
     */
    subscribeToConnectionState(cb) {
      if (this.disabled) return () => {
      };
      return this.client.subscribeToConnectionState(cb);
    }
  };

  // node_modules/@convex-dev/auth/dist/browser/storage.js
  var JWT_STORAGE_KEY = "__convexAuthJWT";
  var REFRESH_TOKEN_STORAGE_KEY = "__convexAuthRefreshToken";
  var InMemoryStorage = class {
    constructor() {
      __publicField(this, "store", {});
    }
    getItem(key) {
      return this.store[key] ?? null;
    }
    setItem(key, value) {
      this.store[key] = value;
    }
    removeItem(key) {
      delete this.store[key];
    }
  };
  var warnedAboutInMemoryFallback = false;
  function defaultStorage() {
    if (typeof window !== "undefined") {
      if (window.localStorage)
        return window.localStorage;
      if (!warnedAboutInMemoryFallback) {
        warnedAboutInMemoryFallback = true;
        console.warn("[convex-auth] This runtime has no `localStorage`, so the session is being kept in memory and will not survive an app restart. Pass a `storage` implementation to your auth provider to persist it. For React Native, that would be one backed by something like `expo-secure-store`.");
      }
    }
    return new InMemoryStorage();
  }
  var NamespacedStorage = class {
    constructor(storage, namespace) {
      /** The wrapped storage. Exposed so callers can compare a `StorageEvent`'s
       * `storageArea` against it for cross-tab sync. */
      __publicField(this, "storage");
      __publicField(this, "suffix");
      this.storage = storage;
      this.suffix = namespace.replace(/[^a-zA-Z0-9]/g, "");
    }
    /** The fully-qualified (namespaced) key for a logical key. */
    key(key) {
      return `${key}_${this.suffix}`;
    }
    get(key) {
      return this.storage.getItem(this.key(key));
    }
    set(key, value) {
      return this.storage.setItem(this.key(key), value);
    }
    remove(key) {
      return this.storage.removeItem(this.key(key));
    }
    /**
     * A {@link SignInStorage} for the ambient sign-in registered under `id`,
     * mapping `key` to `__convexAuthProvider_<id>_<key>` before the namespace
     * suffix. A sign-in's keys can then never collide with the core token keys
     * or another sign-in's.
     */
    forSignIn(id) {
      const prefix = `__convexAuthProvider_${id}_`;
      return {
        get: (key) => this.get(`${prefix}${key}`),
        set: (key, value) => this.set(`${prefix}${key}`, value),
        remove: (key) => this.remove(`${prefix}${key}`)
      };
    }
  };

  // node_modules/@convex-dev/auth/dist/browser/mutex.js
  async function runWithMutex(key, callback) {
    const locks = typeof navigator !== "undefined" ? navigator.locks : void 0;
    return locks !== void 0 ? await locks.request(key, callback) : await manualMutex(key, callback);
  }
  var mutexes = /* @__PURE__ */ new Map();
  function manualMutex(key, callback) {
    return new Promise((resolve, reject) => {
      enqueue(key, () => callback().then(resolve, reject));
    });
  }
  function enqueue(key, callback) {
    const mutex = getMutex(key);
    if (mutex.currentlyRunning === null) {
      mutex.currentlyRunning = callback().finally(() => {
        mutex.currentlyRunning = null;
        const next = mutex.waiting.shift();
        if (next !== void 0) {
          enqueue(key, next);
        }
      });
    } else {
      mutex.waiting.push(callback);
    }
  }
  function getMutex(key) {
    let mutex = mutexes.get(key);
    if (mutex === void 0) {
      mutex = { currentlyRunning: null, waiting: [] };
      mutexes.set(key, mutex);
    }
    return mutex;
  }

  // node_modules/@convex-dev/auth/dist/browser/keyedStore.js
  function scopedKey(prefix, key) {
    return `${prefix}/${key}`;
  }
  var _values, _listeners;
  var KeyedStore = class {
    constructor() {
      __privateAdd(this, _values, /* @__PURE__ */ new Map());
      __privateAdd(this, _listeners, /* @__PURE__ */ new Map());
    }
    /** Read the value at `key`, or `undefined` when nothing is registered. */
    get(key) {
      return __privateGet(this, _values).get(key);
    }
    /** Replace the value at `key` and notify that key's subscribers. */
    set(key, value) {
      __privateGet(this, _values).set(key, value);
      for (const listener of __privateGet(this, _listeners).get(key) ?? []) {
        listener();
      }
    }
    /**
     * A {@link SignInValues} over this store, mapping `key` to
     * `${prefix}/${key}`.
     */
    forSignIn(prefix) {
      return {
        get: (key) => this.get(scopedKey(prefix, key)),
        set: (key, value) => {
          this.set(scopedKey(prefix, key), value);
        }
      };
    }
    /**
     * A {@link SignInValuesReader} over this store, mapping `key` to
     * `${prefix}/${key}`.
     */
    forSignInReader(prefix) {
      return {
        get: (key) => this.get(scopedKey(prefix, key)),
        subscribe: (key, listener) => this.subscribe(scopedKey(prefix, key), listener)
      };
    }
    /**
     * Subscribe to changes of the value at `key`. Returns an unsubscribe
     * function. Subscribers should read the new value via {@link get} when
     * notified.
     */
    subscribe(key, listener) {
      const listeners = __privateGet(this, _listeners).get(key) ?? /* @__PURE__ */ new Set();
      __privateGet(this, _listeners).set(key, listeners);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
  _values = new WeakMap();
  _listeners = new WeakMap();

  // node_modules/@convex-dev/auth/dist/browser/retry.js
  var RETRY_BACKOFF = [500, 2e3];
  var RETRY_JITTER = 100;
  function isNetworkError(error) {
    return error instanceof TypeError && /network|failed to fetch|load failed/i.test(error.message);
  }
  async function retryOnNetworkError(fn, log2) {
    for (const [retry, backoff] of RETRY_BACKOFF.entries()) {
      try {
        return await fn();
      } catch (error) {
        if (!isNetworkError(error)) {
          throw error;
        }
        const wait = backoff + RETRY_JITTER * Math.random();
        log2?.(`network error, retry ${retry + 1} in ${wait}ms`);
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
    }
    return await fn();
  }

  // node_modules/@convex-dev/auth/dist/browser/sessionManager.js
  var INITIAL_AUTH_STATE = Object.freeze({
    isLoading: true,
    isAuthenticated: false,
    token: null
  });
  function hasRefreshToken(session) {
    return "refreshToken" in session;
  }
  function domEventTarget() {
    if (typeof window === "undefined")
      return null;
    if (typeof window.addEventListener !== "function" || typeof window.removeEventListener !== "function") {
      return null;
    }
    return window;
  }
  function replaceUrlKeepingState(url) {
    window.history.replaceState(window.history.state, "", url);
  }
  var _refresh, _signOutInternal, _storage, _verbose, _lockKey, _initialAccessToken, _mode, _accessToken, _refreshToken, _isLoading, _pendingSignIns, _initialized, _snapshot, _listeners2, _storageListener, _ambientValues, _initCallbacks, _AuthClient_instances, registerAmbientSignIns_fn, currentRefreshToken_fn, handleRefresh_fn, storeFullTokenResult_fn, storeTokens_fn, storeAccessOnly_fn, attachStorageListener_fn, notify_fn, log_fn;
  var AuthClient = class {
    constructor(config) {
      __privateAdd(this, _AuthClient_instances);
      /** Refresh the session, resolving to one of the {@link RefreshOutcome} arms. */
      __privateAdd(this, _refresh);
      /** Revoke the session on the server. */
      __privateAdd(this, _signOutInternal);
      __privateAdd(this, _storage);
      __privateAdd(this, _verbose);
      __privateAdd(this, _lockKey);
      __privateAdd(this, _initialAccessToken);
      /**
       * Which side owns the refresh token: this client (SPA) or an httpOnly cookie
       * (SSR). Enforced in {@link AuthClient.#storeFullTokenResult}.
       */
      __privateAdd(this, _mode);
      __privateAdd(this, _accessToken, null);
      /**
       * If the client code is running in SSR mode, this value will always be
       * `null`.
       */
      __privateAdd(this, _refreshToken, null);
      __privateAdd(this, _isLoading, true);
      __privateAdd(this, _pendingSignIns, 0);
      __privateAdd(this, _initialized, false);
      __privateAdd(this, _snapshot, INITIAL_AUTH_STATE);
      __privateAdd(this, _listeners2, /* @__PURE__ */ new Set());
      __privateAdd(this, _storageListener, null);
      // --- Observable store API ------------------------------------------------
      // A minimal subscribe/snapshot store any UI framework can consume (React via
      // useSyncExternalStore, others via their own reactivity).
      /**
       * Subscribe to be notified when the {@link AuthState} changes.
       *
       * Subscribers should call {@link getSnapshot} when notified of a change.
       */
      __publicField(this, "subscribe", (listener) => {
        __privateGet(this, _listeners2).add(listener);
        return () => __privateGet(this, _listeners2).delete(listener);
      });
      /**
       * Returns the latest {@link AuthState} snapshot.
       */
      __publicField(this, "getSnapshot", () => __privateGet(this, _snapshot));
      // --- Ambient sign-in surface ----------------------------------------------
      /**
       * What ambient sign-ins publish, keyed by sign-in id. A setup writes
       * through the scoped view it is handed, and hooks read it back through
       * {@link ambientSignInValues}.
       */
      __privateAdd(this, _ambientValues, new KeyedStore());
      /** Ambient sign-in onInit callbacks, run once inside {@link init}. */
      __privateAdd(this, _initCallbacks, []);
      // --- Public actions ------------------------------------------------------
      /**
       * Adopt the session a method just established. Methods call this after
       * their own sign-in flow returns a session: a full {@link TokenBundle} when
       * the client holds the refresh token (SPA), or an access-only {@link
       * SlimTokenBundle} when the refresh token is in a cookie (SSR).
       */
      __publicField(this, "setSession", async (session) => {
        await __privateMethod(this, _AuthClient_instances, storeFullTokenResult_fn).call(this, session);
      });
      /**
       * Run a sign-in completion while reporting `isLoading`. Use it for work
       * that establishes a session without a user action in the current page,
       * like redeeming an OAuth callback code after a redirect, so the UI shows
       * a loading state instead of flashing unauthenticated. The wrapped
       * function should include its {@link setSession} call, so the loading
       * state holds until the client is authenticated.
       */
      __publicField(this, "withSignInPending", async (fn) => {
        __privateWrapper(this, _pendingSignIns)._++;
        __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
        try {
          return await fn();
        } finally {
          __privateWrapper(this, _pendingSignIns)._--;
          __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
        }
      });
      /**
       * Revoke the current session on the server and clear it locally.
       */
      __publicField(this, "signOut", async () => {
        try {
          await __privateGet(this, _signOutInternal).call(this);
        } catch {
        }
        __privateMethod(this, _AuthClient_instances, log_fn).call(this, "signed out, erasing tokens");
        await __privateMethod(this, _AuthClient_instances, storeTokens_fn).call(this, null);
      });
      /**
       * The function handed to Convex's `ConvexProviderWithAuth`.
       *
       * Returns a cached access token, or fetches a new token if
       * `forceRefreshToken` is `true`.
       */
      __publicField(this, "fetchAccessToken", async ({ forceRefreshToken }) => {
        if (!forceRefreshToken) {
          return __privateGet(this, _accessToken);
        }
        const tokenBeforeLock = __privateGet(this, _accessToken);
        return await runWithMutex(__privateGet(this, _lockKey), async () => {
          if (__privateGet(this, _accessToken) !== tokenBeforeLock) {
            __privateMethod(this, _AuthClient_instances, log_fn).call(this, `using token refreshed by another tab`);
            return __privateGet(this, _accessToken);
          }
          const result = await retryOnNetworkError(() => __privateGet(this, _refresh).call(this), (message) => __privateMethod(this, _AuthClient_instances, log_fn).call(this, `refresh: ${message}`));
          await __privateMethod(this, _AuthClient_instances, handleRefresh_fn).call(this, result);
          return __privateGet(this, _accessToken);
        });
      });
      __privateSet(this, _storage, new NamespacedStorage(config.storage, config.storageNamespace));
      __privateSet(this, _verbose, config.verbose ?? false);
      __privateSet(this, _lockKey, __privateGet(this, _storage).key(REFRESH_TOKEN_STORAGE_KEY));
      __privateSet(this, _initialAccessToken, config.initialAccessToken ?? null);
      __privateSet(this, _mode, config.mode);
      if (config.mode === "spa") {
        const { authApi } = config;
        __privateSet(this, _refresh, async () => {
          const refreshToken = await __privateMethod(this, _AuthClient_instances, currentRefreshToken_fn).call(this);
          if (refreshToken === null)
            return { kind: "noSession" };
          const result = await authApi.refreshSession(refreshToken);
          switch (result.kind) {
            case "rotated":
              return { kind: "rotated", session: result.tokens };
            case "noSession":
              return { kind: "noSession" };
          }
        });
        __privateSet(this, _signOutInternal, async () => {
          const refreshToken = await __privateMethod(this, _AuthClient_instances, currentRefreshToken_fn).call(this);
          if (refreshToken !== null)
            await authApi.signOut(refreshToken);
        });
      } else {
        const { authApi } = config;
        __privateSet(this, _refresh, async () => {
          const session = await authApi.refreshSession();
          return session === null ? { kind: "noSession" } : { kind: "rotated", session };
        });
        __privateSet(this, _signOutInternal, () => authApi.signOut());
      }
      __privateMethod(this, _AuthClient_instances, registerAmbientSignIns_fn).call(this, config.ambientSignIns);
    }
    /** The current access token, or null. */
    getAccessToken() {
      return __privateGet(this, _accessToken);
    }
    /** @internal */
    get storage() {
      return __privateGet(this, _storage);
    }
    /**
     * A read-only view of the values published under an ambient sign-in's id,
     * for hooks and other bindings to read and subscribe to. Only the sign-in
     * itself can write.
     */
    ambientSignInValues(id) {
      return __privateGet(this, _ambientValues).forSignInReader(id);
    }
    // --- Lifecycle -----------------------------------------------------------
    /**
     * Run ambient sign-in onInit callbacks, load any persisted session from
     * storage, and start listening for cross-tab changes (if applicable).
     * Until this resolves, the client reports `isLoading`.
     *
     * Symmetric and repeatable with {@link dispose}. The callbacks and session
     * load happen once, but the cross-tab listener is (re)attached on every
     * call, so an `init` after a `dispose` fully restores the client.
     */
    async init() {
      __privateMethod(this, _AuthClient_instances, attachStorageListener_fn).call(this);
      if (__privateGet(this, _initialized))
        return;
      __privateSet(this, _initialized, true);
      for (const { id, callback } of __privateGet(this, _initCallbacks)) {
        try {
          callback();
        } catch (error) {
          console.error(`[convex-auth] onInit for ambient sign-in "${id}" threw:`, error);
        }
      }
      if (__privateGet(this, _initialAccessToken) !== null) {
        await __privateGet(this, _storage).set(JWT_STORAGE_KEY, __privateGet(this, _initialAccessToken));
      }
      const [accessToken, refreshToken] = await Promise.all([
        __privateGet(this, _storage).get(JWT_STORAGE_KEY),
        __privateGet(this, _storage).get(REFRESH_TOKEN_STORAGE_KEY)
      ]);
      __privateSet(this, _accessToken, accessToken ?? null);
      __privateSet(this, _refreshToken, refreshToken ?? null);
      __privateMethod(this, _AuthClient_instances, log_fn).call(this, `init: token is null: ${__privateGet(this, _accessToken) === null}`);
      __privateSet(this, _isLoading, false);
      __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
    }
    /**
     * Detach a registered cross-tab storage listener, if applicable.
     *
     * Call on teardown. Store subscribers are intentionally left in place — each
     * is removed via the unsubscribe returned by {@link subscribe} — so a later
     * {@link init} restores the client without losing its subscribers.
     */
    dispose() {
      const target = domEventTarget();
      if (__privateGet(this, _storageListener) !== null && target !== null) {
        target.removeEventListener("storage", __privateGet(this, _storageListener));
      }
      __privateSet(this, _storageListener, null);
    }
  };
  _refresh = new WeakMap();
  _signOutInternal = new WeakMap();
  _storage = new WeakMap();
  _verbose = new WeakMap();
  _lockKey = new WeakMap();
  _initialAccessToken = new WeakMap();
  _mode = new WeakMap();
  _accessToken = new WeakMap();
  _refreshToken = new WeakMap();
  _isLoading = new WeakMap();
  _pendingSignIns = new WeakMap();
  _initialized = new WeakMap();
  _snapshot = new WeakMap();
  _listeners2 = new WeakMap();
  _storageListener = new WeakMap();
  _ambientValues = new WeakMap();
  _initCallbacks = new WeakMap();
  _AuthClient_instances = new WeakSet();
  /**
   * Run the configured ambient sign-in setups, handing each its scoped
   * views, and collect their onInit callbacks for {@link init} to run.
   * Throws when a sign-in id is invalid or registered twice.
   */
  registerAmbientSignIns_fn = function(ambientSignIns) {
    if (ambientSignIns === void 0)
      return;
    const seen = /* @__PURE__ */ new Set();
    for (const { id, setup } of ambientSignIns.signIns) {
      if (!/^[a-zA-Z0-9]+$/.test(id)) {
        throw new Error(`Ambient sign-in id "${id}" is invalid; ids must be alphanumeric`);
      }
      if (seen.has(id)) {
        throw new Error(`Ambient sign-in id "${id}" is registered twice; each auth method registers once per ConvexAuthProvider`);
      }
      seen.add(id);
      const registration = setup({
        client: this,
        values: __privateGet(this, _ambientValues).forSignIn(id),
        storage: __privateGet(this, _storage).forSignIn(id),
        signInApi: ambientSignIns.signInApi,
        convex: ambientSignIns.convex,
        replaceUrl: ambientSignIns.replaceUrl ?? replaceUrlKeepingState
      });
      if (registration?.onInit !== void 0) {
        __privateGet(this, _initCallbacks).push({ id, callback: registration.onInit });
      }
    }
  };
  currentRefreshToken_fn = async function() {
    return await __privateGet(this, _storage).get(REFRESH_TOKEN_STORAGE_KEY) ?? __privateGet(this, _refreshToken);
  };
  handleRefresh_fn = async function(result) {
    switch (result.kind) {
      case "noSession":
        await __privateMethod(this, _AuthClient_instances, storeTokens_fn).call(this, null);
        return;
      case "rotated":
        await __privateMethod(this, _AuthClient_instances, storeFullTokenResult_fn).call(this, result.session);
        return;
    }
  };
  storeFullTokenResult_fn = async function(result) {
    if (result === null) {
      await __privateMethod(this, _AuthClient_instances, storeTokens_fn).call(this, null);
      return;
    }
    if (hasRefreshToken(result)) {
      if (__privateGet(this, _mode) === "ssr") {
        throw new Error("[convex-auth] Received a refresh token in an SSR response. The auth proxy did not move it into the httpOnly cookie; refusing to persist it in browser storage.");
      }
      await __privateMethod(this, _AuthClient_instances, storeTokens_fn).call(this, result);
    } else {
      if (__privateGet(this, _mode) === "spa") {
        throw new Error("[convex-auth] Received a session with no refresh token in SPA mode. Without one the session cannot be rotated and would expire silently.");
      }
      await __privateMethod(this, _AuthClient_instances, storeAccessOnly_fn).call(this, result);
    }
  };
  storeTokens_fn = async function(bundle) {
    if (bundle === null) {
      __privateSet(this, _accessToken, null);
      __privateSet(this, _refreshToken, null);
      await __privateGet(this, _storage).remove(JWT_STORAGE_KEY);
      await __privateGet(this, _storage).remove(REFRESH_TOKEN_STORAGE_KEY);
    } else {
      __privateSet(this, _accessToken, bundle.accessToken);
      __privateSet(this, _refreshToken, bundle.refreshToken);
      await __privateGet(this, _storage).set(JWT_STORAGE_KEY, bundle.accessToken);
      await __privateGet(this, _storage).set(REFRESH_TOKEN_STORAGE_KEY, bundle.refreshToken);
    }
    __privateSet(this, _isLoading, false);
    __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
  };
  storeAccessOnly_fn = async function(session) {
    __privateSet(this, _refreshToken, null);
    await __privateGet(this, _storage).remove(REFRESH_TOKEN_STORAGE_KEY);
    __privateSet(this, _accessToken, session.accessToken);
    await __privateGet(this, _storage).set(JWT_STORAGE_KEY, session.accessToken);
    __privateSet(this, _isLoading, false);
    __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
  };
  attachStorageListener_fn = function() {
    const target = domEventTarget();
    if (target === null)
      return;
    if (__privateGet(this, _storageListener) !== null)
      return;
    const jwtKey = __privateGet(this, _storage).key(JWT_STORAGE_KEY);
    const refreshKey = __privateGet(this, _storage).key(REFRESH_TOKEN_STORAGE_KEY);
    const listener = (event) => {
      if (event.storageArea !== __privateGet(this, _storage).storage)
        return;
      if (event.key === jwtKey) {
        __privateSet(this, _accessToken, event.newValue);
        __privateMethod(this, _AuthClient_instances, log_fn).call(this, `synced access token, is null: ${event.newValue === null}`);
        __privateSet(this, _isLoading, false);
        __privateMethod(this, _AuthClient_instances, notify_fn).call(this);
      } else if (event.key === refreshKey) {
        __privateSet(this, _refreshToken, event.newValue);
      }
    };
    target.addEventListener("storage", listener);
    __privateSet(this, _storageListener, listener);
  };
  notify_fn = function() {
    __privateSet(this, _snapshot, {
      // Loading until the persisted session has been read, and again while a
      // sign-in completion is pending (see withSignInPending).
      isLoading: __privateGet(this, _isLoading) || __privateGet(this, _pendingSignIns) > 0,
      isAuthenticated: __privateGet(this, _accessToken) !== null,
      token: __privateGet(this, _accessToken)
    });
    for (const listener of __privateGet(this, _listeners2))
      listener();
  };
  log_fn = function(message) {
    if (__privateGet(this, _verbose)) {
      console.debug(`${(/* @__PURE__ */ new Date()).toISOString()} [convex-auth] ${message}`);
    }
  };

  // node_modules/convex/dist/esm/server/pagination.js
  var paginationOptsValidator = v.object({
    numItems: v.number(),
    cursor: v.union(v.string(), v.null()),
    endCursor: v.optional(v.union(v.string(), v.null())),
    id: v.optional(v.number()),
    maximumRowsRead: v.optional(v.number()),
    maximumBytesRead: v.optional(v.number())
  });

  // node_modules/convex/dist/esm/server/components/index.js
  function createChildComponents(root, pathParts) {
    const handler = {
      get(_, prop) {
        if (typeof prop === "string") {
          const newParts = [...pathParts, prop];
          return createChildComponents(root, newParts);
        } else if (prop === toReferencePath) {
          if (pathParts.length < 1) {
            const found = [root, ...pathParts].join(".");
            throw new Error(
              `API path is expected to be of the form \`${root}.childComponent.functionName\`. Found: \`${found}\``
            );
          }
          return `_reference/childComponent/` + pathParts.join("/");
        } else {
          return void 0;
        }
      }
    };
    return new Proxy({}, handler);
  }
  var componentsGeneric = () => createChildComponents("components", []);

  // node_modules/convex/dist/esm/server/logVars.js
  var REQUEST_ID = Symbol("var.requestId");
  var IP = Symbol("var.ip");
  var USER_AGENT = Symbol("var.userAgent");
  var NOW = Symbol("var.now");
  var CONVEX_ACTOR = Symbol("var.convexActor");
  var varNames = {
    [REQUEST_ID]: "requestId",
    [IP]: "ip",
    [USER_AGENT]: "userAgent",
    [NOW]: "now",
    [CONVEX_ACTOR]: "convexActor"
  };

  // node_modules/convex/dist/esm/server/schema.js
  var __defProp15 = Object.defineProperty;
  var __defNormalProp15 = (obj, key, value) => key in obj ? __defProp15(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField15 = (obj, key, value) => __defNormalProp15(obj, typeof key !== "symbol" ? key + "" : key, value);
  var TableDefinition = class {
    /**
     * @internal
     */
    constructor(documentType) {
      __publicField15(this, "indexes");
      __publicField15(this, "stagedDbIndexes");
      __publicField15(this, "searchIndexes");
      __publicField15(this, "stagedSearchIndexes");
      __publicField15(this, "vectorIndexes");
      __publicField15(this, "stagedVectorIndexes");
      __publicField15(this, "validator");
      __publicField15(this, "stagedValidator");
      this.indexes = [];
      this.stagedDbIndexes = [];
      this.searchIndexes = [];
      this.stagedSearchIndexes = [];
      this.vectorIndexes = [];
      this.stagedVectorIndexes = [];
      this.validator = documentType;
    }
    /**
     * This API is experimental: it may change or disappear.
     *
     * Returns indexes defined on this table.
     * Intended for the advanced use cases of dynamically deciding which index to use for a query.
     */
    " indexes"() {
      return this.indexes;
    }
    index(name, indexConfig) {
      if (Array.isArray(indexConfig)) {
        this.indexes.push({
          indexDescriptor: name,
          fields: indexConfig
        });
      } else if (indexConfig.staged) {
        this.stagedDbIndexes.push({
          indexDescriptor: name,
          fields: indexConfig.fields
        });
      } else {
        this.indexes.push({
          indexDescriptor: name,
          fields: indexConfig.fields
        });
      }
      return this;
    }
    searchIndex(name, indexConfig) {
      if (indexConfig.staged) {
        this.stagedSearchIndexes.push({
          indexDescriptor: name,
          searchField: indexConfig.searchField,
          filterFields: indexConfig.filterFields || []
        });
      } else {
        this.searchIndexes.push({
          indexDescriptor: name,
          searchField: indexConfig.searchField,
          filterFields: indexConfig.filterFields || []
        });
      }
      return this;
    }
    vectorIndex(name, indexConfig) {
      if (indexConfig.staged) {
        this.stagedVectorIndexes.push({
          indexDescriptor: name,
          vectorField: indexConfig.vectorField,
          dimensions: indexConfig.dimensions,
          filterFields: indexConfig.filterFields || []
        });
      } else {
        this.vectorIndexes.push({
          indexDescriptor: name,
          vectorField: indexConfig.vectorField,
          dimensions: indexConfig.dimensions,
          filterFields: indexConfig.filterFields || []
        });
      }
      return this;
    }
    /**
     * Stage changes to this table's document validator.
     *
     * Convex validates the staged validator against the table's existing
     * documents in the background, while the validator passed to
     * {@link defineTable} remains the one enforced on writes. Once
     * the background validation succeeds, apply the staged changes
     * and remove `.staged()`.
     *
     * For an object validator, pass only the fields to add or replace. Fields
     * omitted from the changes keep their enforced validators.
     * Set a field to `undefined` to remove it from the staged validator.
     * For nested objects, you must specify the full object validator.
     *
     * ```ts
     * defineTable({
     *   apple: v.string(),
     *   banana: v.number(),
     *   legacy: v.optional(v.string()),
     * }).staged({
     *   banana: v.union(v.string(), v.number()),
     *   legacy: undefined,
     * })
     * ```
     *
     * See [Staged validators](https://docs.convex.dev/database/schemas#staged-validators).
     *
     * @param documentSchema - Field changes for a table defined as an object or
     * `v.any()`, or a full schema validator specifying the proposed next document
     * type. Use a full schema validator for a table defined as a union.
     * @returns A {@link TableDefinition} with the staged validator attached.
     */
    staged(documentSchema) {
      if (this.stagedValidator !== void 0) {
        throw new Error("Table cannot have more than one staged validator.");
      }
      if (isValidator(documentSchema)) {
        this.stagedValidator = documentSchema;
      } else {
        if (this.validator.kind !== "object" && this.validator.kind !== "any") {
          throw new Error(
            "Specifying top-level field changes is only supported for simple table definitions. For a table defined with a union or record validator, you must stage a fully defined object or union validator."
          );
        }
        const enforcedFields = this.validator.kind === "object" ? this.validator.fields : {};
        const fields = Object.fromEntries(
          Object.entries({ ...enforcedFields, ...documentSchema }).filter(
            (entry) => entry[1] !== void 0
          )
        );
        this.stagedValidator = v.object(fields);
      }
      return this.self();
    }
    /**
     * Work around for https://github.com/microsoft/TypeScript/issues/57035
     */
    self() {
      return this;
    }
    /**
     * Export the contents of this definition.
     *
     * This is called internally by the Convex framework.
     * @internal
     */
    export() {
      const documentType = this.validator.json;
      if (typeof documentType !== "object") {
        throw new Error(
          "Invalid validator: please make sure that the parameter of `defineTable` is valid (see https://docs.convex.dev/database/schemas)"
        );
      }
      let stagedDocumentType = void 0;
      if (this.stagedValidator !== void 0) {
        stagedDocumentType = this.stagedValidator.json;
        if (typeof stagedDocumentType !== "object") {
          throw new Error(
            "Invalid staged validator: please make sure that the parameter of `.staged()` is valid (see https://docs.convex.dev/database/schemas)"
          );
        }
      }
      return {
        indexes: this.indexes,
        stagedDbIndexes: this.stagedDbIndexes,
        searchIndexes: this.searchIndexes,
        stagedSearchIndexes: this.stagedSearchIndexes,
        vectorIndexes: this.vectorIndexes,
        stagedVectorIndexes: this.stagedVectorIndexes,
        documentType,
        stagedDocumentType
      };
    }
  };
  function defineTable(documentSchema) {
    if (isValidator(documentSchema)) {
      return new TableDefinition(documentSchema);
    } else {
      return new TableDefinition(v.object(documentSchema));
    }
  }
  function addSystemFields(tableName, validator) {
    switch (validator.kind) {
      case "object":
        return validator.extend({
          _id: v.id(tableName),
          _creationTime: v.number()
        });
      case "union":
        return v.union(
          ...validator.members.map(
            (member) => addSystemFields(tableName, member)
          )
        );
      // `v.any()` already permits the system fields.
      case "any":
        return validator;
      default:
        throw new Error(
          `Invalid validator for table "${tableName}": a table's documents must be objects, or a union of objects (see https://docs.convex.dev/database/schemas)`
        );
    }
  }
  function docValidator(tableName, table) {
    return addSystemFields(tableName, table.validator);
  }
  function tableInSchema(schema, tableName) {
    const table = schema.tables[tableName];
    if (table === void 0) {
      throw new Error(
        `Table "${tableName}" is not in this schema. Tables in this schema: ${Object.keys(
          schema.tables
        ).join(", ")}`
      );
    }
    return table;
  }
  var SchemaDefinition = class {
    /**
     * @internal
     */
    constructor(tables, options) {
      __publicField15(this, "tables");
      __publicField15(this, "strictTableNameTypes");
      __publicField15(this, "schemaValidation");
      this.tables = tables;
      this.schemaValidation = options?.schemaValidation === void 0 ? true : options.schemaValidation;
    }
    /**
     * The validator for whole documents of a table in this schema: the table's
     * own validator with the `_id` and `_creationTime` system fields added.
     *
     * @example
     * ```ts
     * export const get = query({
     *   args: { id: schema.id("messages") },
     *   returns: v.union(schema.doc("messages"), v.null()),
     *   handler: (ctx, args) => ctx.db.get(args.id),
     * });
     * ```
     *
     * @param tableName - The name of a table in this schema.
     * @returns A validator matching documents of that table.
     */
    doc(tableName) {
      return docValidator(tableName, tableInSchema(this, tableName));
    }
    /**
     * The validator for IDs of a table in this schema.
     *
     * Same as `v.id(tableName)`, but only accepts tables in this schema.
     *
     * @param tableName - The name of a table in this schema.
     * @returns A validator matching IDs of that table.
     */
    id(tableName) {
      tableInSchema(this, tableName);
      return v.id(tableName);
    }
    /**
     * Export the contents of this definition.
     *
     * This is called internally by the Convex framework.
     * @internal
     */
    export() {
      return JSON.stringify({
        tables: Object.entries(this.tables).map(([tableName, definition]) => {
          const {
            indexes,
            stagedDbIndexes,
            searchIndexes,
            stagedSearchIndexes,
            vectorIndexes,
            stagedVectorIndexes,
            documentType,
            stagedDocumentType
          } = definition.export();
          return {
            tableName,
            indexes,
            stagedDbIndexes,
            searchIndexes,
            stagedSearchIndexes,
            vectorIndexes,
            stagedVectorIndexes,
            documentType,
            stagedDocumentType
          };
        }),
        schemaValidation: this.schemaValidation
      });
    }
  };
  function defineSchema(schema, options) {
    return new SchemaDefinition(schema, options);
  }
  var _systemSchema = defineSchema({
    _scheduled_functions: defineTable({
      name: v.string(),
      args: v.array(v.any()),
      scheduledTime: v.float64(),
      completedTime: v.optional(v.float64()),
      state: v.union(
        v.object({ kind: v.literal("pending") }),
        v.object({ kind: v.literal("inProgress") }),
        v.object({ kind: v.literal("success") }),
        v.object({ kind: v.literal("failed"), error: v.string() }),
        v.object({ kind: v.literal("canceled") })
      )
    }),
    _storage: defineTable({
      sha256: v.string(),
      size: v.float64(),
      contentType: v.optional(v.string())
    })
  });

  // convex/_generated/api.js
  var api = anyApi;
  var components = componentsGeneric();

  // frontend/cloud-runtime.js
  var STATE_PAGE_SIZE = 200;
  var ARCHIVE_PAGE_SIZE = 200;
  var MAX_PAGES = 100;
  var AUTH_CONFIRM_TIMEOUT_MS = 15e3;
  function storageNamespaceFor(url) {
    return `aprovado${String(url).replace(/[^a-zA-Z0-9]/g, "")}`;
  }
  function withTimeout(promise, timeoutMs, label) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Tempo esgotado: ${label}`)), timeoutMs);
      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        }
      );
    });
  }
  function createCloudRuntime(config) {
    if (!config || typeof config.convexUrl !== "string" || !config.convexUrl.trim()) {
      throw new Error("convexUrl n\xE3o configurada");
    }
    const convex = new ConvexClient(config.convexUrl);
    const authClient = new AuthClient({
      mode: "spa",
      storage: defaultStorage(),
      storageNamespace: storageNamespaceFor(config.convexUrl),
      authApi: {
        refreshSession: (refreshToken) => convex.mutation(api.auth.refreshSession, { refreshToken }),
        signOut: (refreshToken) => convex.mutation(api.auth.signOut, { refreshToken })
      }
    });
    const authListeners = /* @__PURE__ */ new Set();
    let authApplied = false;
    let lastAuthenticated = false;
    let authSignature = "";
    function notifyAuth() {
      const snapshot = authClient.getSnapshot();
      const signature = JSON.stringify([snapshot.isLoading, snapshot.isAuthenticated]);
      if (signature === authSignature) return;
      authSignature = signature;
      for (const listener of authListeners) {
        try {
          listener(snapshot);
        } catch (error) {
          console.warn("[APROVADO] Falha ao notificar sess\xE3o:", error);
        }
      }
    }
    function applyAuthToConvex() {
      const snapshot = authClient.getSnapshot();
      if (authApplied && snapshot.isAuthenticated === lastAuthenticated) return;
      authApplied = true;
      lastAuthenticated = snapshot.isAuthenticated;
      convex.setAuth(authClient.fetchAccessToken);
    }
    const unsubscribeAuthClient = authClient.subscribe(() => {
      applyAuthToConvex();
      notifyAuth();
    });
    async function confirmAuthentication(expected, timeoutMs = AUTH_CONFIRM_TIMEOUT_MS) {
      return await new Promise((resolve) => {
        let settled = false;
        let unsubscribe = () => {
        };
        const finish = (value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          try {
            unsubscribe();
          } catch (error) {
            console.warn("[APROVADO] Falha ao cancelar assinatura de auth:", error);
          }
          resolve(value);
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
        try {
          unsubscribe = convex.onUpdate(
            api.auth.isAuthenticated,
            {},
            (isAuthenticated) => {
              if (Boolean(isAuthenticated) === expected) finish(Boolean(isAuthenticated));
            },
            () => finish(false)
          );
        } catch (error) {
          finish(false);
        }
      });
    }
    async function init() {
      await authClient.init();
      applyAuthToConvex();
      notifyAuth();
      return authClient.getSnapshot();
    }
    function subscribeAuth(listener) {
      authListeners.add(listener);
      return () => authListeners.delete(listener);
    }
    function getAuthState() {
      return authClient.getSnapshot();
    }
    async function signIn(username, password) {
      const result = await convex.mutation(api.auth.signInWithUsernamePassword, {
        username,
        password
      });
      if (result.status === "complete") {
        await authClient.setSession(result.tokens);
        applyAuthToConvex();
        await confirmAuthentication(true);
        notifyAuth();
      }
      return result;
    }
    async function signUp(username, password) {
      const result = await convex.mutation(api.auth.signUpWithUsernamePassword, {
        username,
        password
      });
      if (result.status === "complete") {
        await authClient.setSession(result.tokens);
        applyAuthToConvex();
        await confirmAuthentication(true);
        notifyAuth();
      }
      return result;
    }
    async function signOut() {
      await authClient.signOut();
      applyAuthToConvex();
      notifyAuth();
    }
    async function waitForAuthentication(timeoutMs = AUTH_CONFIRM_TIMEOUT_MS) {
      if (!authClient.getSnapshot().isAuthenticated) return false;
      applyAuthToConvex();
      return await confirmAuthentication(true, timeoutMs);
    }
    async function me() {
      return await convex.query(api.users.me, {});
    }
    async function listArchivedIds() {
      const ids = [];
      let cursor = null;
      for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
        const result = await convex.query(api.questions.listArchived, {
          paginationOpts: { numItems: ARCHIVE_PAGE_SIZE, cursor }
        });
        ids.push(...result.page);
        if (result.isDone || !result.continueCursor) break;
        cursor = result.continueCursor;
      }
      return ids;
    }
    async function getMyState() {
      const answers = [];
      let preferences = null;
      let studyState = null;
      let cursor = null;
      for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex += 1) {
        const result = await convex.query(api.progress.getMyState, {
          paginationOpts: { numItems: STATE_PAGE_SIZE, cursor }
        });
        answers.push(...result.answers.page);
        if (result.preferences) preferences = result.preferences;
        if (result.studyState) studyState = result.studyState;
        if (result.answers.isDone || !result.answers.continueCursor) break;
        cursor = result.answers.continueCursor;
      }
      return { answers, preferences, studyState };
    }
    async function syncProgress(payload) {
      return await convex.mutation(api.progress.syncProgress, payload);
    }
    async function getMyHistory(limit = 20) {
      return await convex.query(api.progress.getMyHistory, { limit });
    }
    async function startSimulation(payload) {
      return await convex.mutation(api.simulations.start, payload);
    }
    async function submitSimulationAnswer(payload) {
      return await convex.mutation(api.simulations.submitAnswer, payload);
    }
    async function finishSimulation(simulationId) {
      return await convex.mutation(api.simulations.finish, { simulationId });
    }
    async function listMySimulations(limit = 20) {
      return await convex.query(api.simulations.listMine, { limit });
    }
    async function getMySimulation(simulationId) {
      return await convex.query(api.simulations.getMine, { simulationId });
    }
    function connectionState() {
      return convex.connectionState();
    }
    function subscribeConnectionState(listener) {
      return convex.subscribeToConnectionState(listener);
    }
    async function close() {
      unsubscribeAuthClient();
      authListeners.clear();
      await convex.close();
    }
    return {
      init,
      subscribeAuth,
      getAuthState,
      signIn,
      signUp,
      signOut,
      waitForAuthentication,
      me,
      listArchivedIds,
      getMyState,
      syncProgress,
      getMyHistory,
      startSimulation,
      submitSimulationAnswer,
      finishSimulation,
      listMySimulations,
      getMySimulation,
      connectionState,
      subscribeConnectionState,
      close
    };
  }

  // frontend/simulations-ui.js
  var $ = (tag, attrs = {}, text = "") => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === "className") node.className = value;
      else if (key === "onClick") node.addEventListener("click", value);
      else if (key === "disabled") node.disabled = Boolean(value);
      else node.setAttribute(key, value);
    }
    if (text !== "") node.textContent = text;
    return node;
  };
  var fmtDate = (value) => new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
  function injectStyles() {
    if (document.getElementById("aprovado-sim-style")) return;
    const style = $("style", { id: "aprovado-sim-style" });
    style.textContent = `
    .sim-wrap{max-width:900px;margin:0 auto;padding:12px 0 36px}
    .sim-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .sim-panel{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;margin:14px 0;box-shadow:var(--shadow)}
    .sim-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
    .sim-field{display:grid;gap:6px}.sim-field label{font-weight:650;font-size:.9rem}
    .sim-field select,.sim-field input{width:100%;min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:8px 10px}
    .sim-muted{color:var(--muted);font-size:.9rem}.sim-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
    .sim-question{font-size:1.12rem;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;margin:14px 0}
    .sim-option{width:100%;display:flex;gap:10px;text-align:left;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);margin:8px 0;min-height:48px}
    .sim-option:disabled{cursor:default;opacity:1}.sim-option.is-right{border-color:var(--good);background:var(--good-soft)}.sim-option.is-wrong{border-color:var(--bad);background:var(--bad-soft)}
    .sim-option b{flex:0 0 24px}.sim-progress{height:8px;background:var(--bg-accent);border-radius:9px;overflow:hidden}.sim-progress i{display:block;height:100%;background:var(--farm)}
    .sim-kpis{display:flex;gap:12px;flex-wrap:wrap}.sim-kpis span{padding:8px 12px;border-radius:10px;background:var(--bg-accent)}
    .sim-error{color:var(--bad);font-weight:650}.sim-list{display:grid;gap:8px}.sim-history{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px}
    .sim-note{padding:10px 12px;border-left:3px solid var(--info);background:var(--bg-accent);border-radius:8px}
    @media(max-width:480px){.sim-panel{padding:14px}.sim-history{align-items:flex-start;flex-direction:column}}
  `;
    document.head.append(style);
  }
  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function mountSimulationCenter({ runtime: runtime2, getArchivedIds = () => [] }) {
    if (!runtime2 || document.getElementById("aprovado-sim-button")) return;
    injectStyles();
    const top = document.querySelector(".top");
    const main = document.querySelector("#conteudo");
    if (!top || !main) return;
    const button = $("button", {
      id: "aprovado-sim-button",
      type: "button",
      className: "icon-btn",
      title: "Simulados",
      "aria-label": "Abrir simulados"
    }, "Prova");
    button.style.width = "auto";
    button.style.padding = "0 12px";
    const accountButton = document.getElementById("cloud-account-button");
    if (accountButton?.parentNode) accountButton.parentNode.insertBefore(button, accountButton);
    else top.append(button);
    let report = null;
    let catalog = [];
    let active = null;
    let timerId = null;
    let deadline = null;
    let currentIndex = 0;
    let answers = /* @__PURE__ */ new Map();
    let busy = false;
    let previousHash = "";
    const setMain = (node) => {
      main.replaceChildren(node);
      window.scrollTo(0, 0);
    };
    const shell = (title, subtitle = "") => {
      const wrap = $("section", { className: "sim-wrap", "aria-labelledby": "sim-title" });
      const head = $("div", { className: "sim-head" });
      const titleNode = $("h1", { id: "sim-title" }, title);
      head.append(titleNode, $("button", { type: "button", className: "ghost", onClick: close }, "Voltar ao in\xEDcio"));
      wrap.append(head);
      if (subtitle) wrap.append($("p", { className: "sim-muted" }, subtitle));
      return wrap;
    };
    const showError = (parent, message) => parent.append($("p", { className: "sim-error", role: "alert" }, message));
    const loadReport = async () => {
      if (report) return report;
      const response = await fetch("data/relatorio.json", { cache: "force-cache" });
      if (!response.ok) throw new Error("N\xE3o foi poss\xEDvel carregar o cat\xE1logo de disciplinas.");
      report = await response.json();
      return report;
    };
    const loadTopic = async (subject, aulaNumber) => {
      const slug = String(aulaNumber).padStart(2, "0");
      const key = subject + ":" + slug;
      if (catalog.some((q) => q.topicKey === key)) return;
      const response = await fetch(`data/${encodeURIComponent(subject)}/aula-${slug}.json`, { cache: "force-cache" });
      if (!response.ok) throw new Error("N\xE3o foi poss\xEDvel carregar o assunto selecionado.");
      const pack = await response.json();
      const entry = (report || []).find((item) => item.subject === subject);
      const topic = entry?.aulas?.find((item) => item.n === aulaNumber);
      for (const question of pack.questions || []) {
        if (!question.scorable || !Array.isArray(question.alternatives) || question.alternatives.length < 2) continue;
        catalog.push({
          ...question,
          subject,
          subjectName: pack.name || subject,
          aula: pack.slug || slug,
          aulaNumber,
          topicTitle: pack.title || topic?.title || `Aula ${slug}`,
          topicKey: key
        });
      }
    };
    const loadSelectedTopics = async (subjectFilter, topicFilter) => {
      const data = await loadReport();
      const tasks = [];
      for (const subject of data.filter((item) => subjectFilter === "all" || item.subject === subjectFilter)) {
        for (const topic of subject.aulas || []) {
          const key = subject.subject + ":" + String(topic.n).padStart(2, "0");
          if (topicFilter !== "all" && key !== topicFilter) continue;
          tasks.push(loadTopic(subject.subject, topic.n));
        }
      }
      await Promise.all(tasks);
    };
    const close = () => {
      if (timerId) clearInterval(timerId);
      timerId = null;
      active = null;
      answers = /* @__PURE__ */ new Map();
      deadline = null;
      if (previousHash && location.hash !== previousHash) location.hash = previousHash;
      else if (window.AprovadoApp?.render) window.AprovadoApp.render();
    };
    const selectField = (label, options, value, id) => {
      const field = $("div", { className: "sim-field" });
      field.append($("label", { for: id }, label));
      const select = $("select", { id });
      for (const option of options) {
        const opt = $("option", { value: String(option.value) }, option.label);
        if (String(option.value) === String(value)) opt.selected = true;
        select.append(opt);
      }
      field.append(select);
      return { field, select };
    };
    const showHome = async () => {
      if (!runtime2.getAuthState().isAuthenticated) {
        const wrap2 = shell("Simulados", "Entre na sua conta para iniciar e salvar simulados.");
        wrap2.append($("p", { className: "sim-note" }, "O hist\xF3rico e os resultados s\xE3o individuais e ficam vinculados \xE0 sua conta."));
        setMain(wrap2);
        return;
      }
      const wrap = shell("Central de simulados", "Monte uma prova com quest\xF5es ativas do cat\xE1logo APROVADO.");
      const form = $("div", { className: "sim-panel" });
      const grid = $("div", { className: "sim-grid" });
      form.append($("h2", {}, "Configurar prova"));
      form.append($("p", { className: "sim-muted" }, "As quest\xF5es s\xE3o selecionadas aleatoriamente dentro dos filtros escolhidos."));
      try {
        const data = await loadReport();
        const subjectOptions = [{ value: "all", label: "Todas as disciplinas" }, ...data.map((item) => ({ value: item.subject, label: item.name }))];
        const subject = selectField("Disciplina", subjectOptions, "all", "sim-subject");
        const topic = selectField("Assunto", [{ value: "all", label: "Todos os assuntos" }], "all", "sim-topic");
        const quantity = selectField("Quantidade", [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200].map((n) => ({ value: n, label: `${n} quest\xF5es` })), 20, "sim-quantity");
        const duration = selectField("Tempo de prova", [0, 30, 45, 60, 90, 120, 180].map((n) => ({ value: n, label: n ? `${n} minutos` : "Sem limite de tempo" })), 60, "sim-duration");
        const refreshTopics = () => {
          const selected = subject.select.value;
          topic.select.replaceChildren($("option", { value: "all" }, "Todos os assuntos"));
          for (const item of data.filter((row) => selected === "all" || row.subject === selected)) {
            for (const aula of item.aulas || []) {
              const opt = $("option", { value: item.subject + ":" + String(aula.n).padStart(2, "0") }, `${item.name} \xB7 ${aula.title}`);
              topic.select.append(opt);
            }
          }
        };
        subject.select.addEventListener("change", refreshTopics);
        refreshTopics();
        grid.append(subject.field, topic.field, quantity.field, duration.field);
        form.append(grid);
        form.append($("p", { className: "sim-note" }, "Classifica\xE7\xE3o de dificuldade (f\xE1cil/m\xE9dia/dif\xEDcil) ainda n\xE3o existe nos metadados do banco de quest\xF5es. Por isso, esta vers\xE3o n\xE3o inventa n\xEDveis nem afirma cumprir a distribui\xE7\xE3o editorial 30/40/30."));
        const error = $("div");
        const startButton = $("button", { type: "button", className: "primary", onClick: async () => {
          if (busy) return;
          busy = true;
          startButton.disabled = true;
          startButton.textContent = "Preparando quest\xF5es\u2026";
          error.replaceChildren();
          try {
            await loadSelectedTopics(subject.select.value, topic.select.value);
            const archived = new Set(getArchivedIds());
            let pool = catalog.filter((q) => !archived.has(q.id));
            if (subject.select.value !== "all") pool = pool.filter((q) => q.subject === subject.select.value);
            if (topic.select.value !== "all") pool = pool.filter((q) => q.topicKey === topic.select.value);
            const count = Number(quantity.select.value);
            if (pool.length < count) throw new Error(`H\xE1 apenas ${pool.length} quest\xF5es ativas neste filtro; reduza a quantidade.`);
            const picked = shuffle(pool).slice(0, count);
            const durationMinutes = Number(duration.select.value);
            const started = await runtime2.startSimulation({
              title: "Simulado personalizado",
              questionIds: picked.map((q) => q.id),
              durationMinutes
            });
            active = {
              id: started.simulationId,
              questions: picked,
              startedAt: started.startedAt,
              duration: durationMinutes
            };
            answers = /* @__PURE__ */ new Map();
            currentIndex = 0;
            deadline = started.deadlineAt ?? null;
            showQuestion();
          } catch (error2) {
            showError(form, error2.message || "N\xE3o foi poss\xEDvel iniciar o simulado.");
          } finally {
            busy = false;
            startButton.disabled = false;
            startButton.textContent = "Iniciar simulado";
          }
        } }, "Iniciar simulado");
        form.append(error, $("div", { className: "sim-actions" }, ""), startButton);
        wrap.append(form);
        const historyPanel = $("section", { className: "sim-panel" });
        historyPanel.append($("h2", {}, "Meu hist\xF3rico"));
        const historyList = $("div", { className: "sim-list", "aria-live": "polite" });
        historyPanel.append(historyList);
        const history = await runtime2.listMySimulations(20);
        if (!history.length) historyList.append($("p", { className: "sim-muted" }, "Voc\xEA ainda n\xE3o realizou simulados."));
        for (const item of history) {
          const row = $("div", { className: "sim-history" });
          const info = $("div");
          info.append($("strong", {}, item.title || "Simulado"), $("div", { className: "sim-muted" }, `${fmtDate(item.startedAt)} \xB7 ${item.answeredCount}/${item.questionCount} respondidas`));
          const result = item.status === "completed" ? `${item.correctCount} acertos \xB7 ${Math.round(item.correctCount / Math.max(1, item.questionCount) * 100)}%` : item.status === "in_progress" ? "Em andamento" : "Abandonado";
          row.append(info, $("strong", {}, result));
          if (item.status === "in_progress") {
            row.append($("button", { type: "button", className: "ghost", onClick: () => {
              void resumeSimulation(item);
            } }, "Retomar"));
          }
          historyList.append(row);
        }
        wrap.append(historyPanel);
      } catch (error) {
        showError(wrap, error.message || "Falha ao carregar os simulados.");
      }
      setMain(wrap);
    };
    const showQuestion = () => {
      if (!active) return;
      const question = active.questions[currentIndex];
      const wrap = shell("Simulado em andamento", `${question.subjectName} \xB7 ${question.topicTitle}`);
      const panel = $("article", { className: "sim-panel" });
      const answered = answers.size;
      const header2 = $("div", { className: "sim-kpis" });
      header2.append($("span", {}, `Quest\xE3o ${currentIndex + 1} de ${active.questions.length}`), $("span", { id: "sim-clock" }, ""));
      panel.append(header2);
      const progress = $("div", { className: "sim-progress" });
      const bar = $("i");
      bar.style.width = answered / active.questions.length * 100 + "%";
      progress.append(bar);
      panel.append(progress);
      panel.append($("p", { className: "sim-muted" }, question.source || question.subjectName));
      panel.append($("div", { className: "sim-question" }, question.statement || question.imageNote || "Enunciado indispon\xEDvel."));
      const options = $("div", { role: "group", "aria-label": "Alternativas" });
      const saved = answers.get(question.id);
      for (const alt of question.alternatives) {
        const option = $("button", { type: "button", className: "sim-option", disabled: Boolean(saved), onClick: async () => {
          if (busy || answers.has(question.id)) return;
          busy = true;
          for (const node of options.querySelectorAll("button")) node.disabled = true;
          try {
            const result = await runtime2.submitSimulationAnswer({
              simulationId: active.id,
              questionId: question.id,
              choice: alt.id,
              attemptKey: "sim:" + active.id + ":" + question.id + ":" + Date.now().toString(36),
              answeredAt: Date.now()
            });
            answers.set(question.id, { choice: alt.id, correct: result.correct });
            for (const node of options.querySelectorAll("button")) {
              if (node.dataset.choice === question.gabarito) node.classList.add("is-right");
              else if (node.dataset.choice === alt.id && !result.correct) node.classList.add("is-wrong");
            }
            const feedback = $("p", { className: "sim-note", role: "status" }, result.correct ? "Resposta correta." : "Resposta incorreta. A corre\xE7\xE3o foi confirmada pelo servidor.");
            panel.append(feedback);
            updateProgress();
            if (answers.size === active.questions.length) setTimeout(() => {
              void finishSimulation();
            }, 0);
          } catch (error) {
            showError(panel, error.message || "N\xE3o foi poss\xEDvel registrar a resposta. Tente novamente.");
            for (const node of options.querySelectorAll("button")) node.disabled = false;
          } finally {
            busy = false;
          }
        } });
        option.dataset.choice = alt.id;
        option.append($("b", {}, alt.id), $("span", {}, alt.text || ""));
        if (saved) {
          option.disabled = true;
          if (alt.id === question.gabarito) option.classList.add("is-right");
          else if (alt.id === saved.choice && !saved.correct) option.classList.add("is-wrong");
        }
        options.append(option);
      }
      panel.append(options);
      const nav = $("div", { className: "sim-actions" });
      nav.append(
        $("button", { type: "button", className: "ghost", disabled: currentIndex === 0, onClick: () => {
          currentIndex -= 1;
          showQuestion();
        } }, "Anterior"),
        $("button", { type: "button", className: "ghost", disabled: currentIndex >= active.questions.length - 1, onClick: () => {
          currentIndex += 1;
          showQuestion();
        } }, "Pr\xF3xima"),
        $("button", { type: "button", className: "primary", onClick: finishSimulation }, "Finalizar prova")
      );
      wrap.append(panel, nav);
      setMain(wrap);
      updateClock();
      if (deadline && !timerId) timerId = setInterval(updateClock, 1e3);
    };
    const resumeSimulation = async (summary) => {
      if (busy) return;
      busy = true;
      try {
        const detail = await runtime2.getMySimulation(summary.simulationId);
        if (!detail) throw new Error("Este simulado n\xE3o est\xE1 dispon\xEDvel nesta conta.");
        const topicKeys = [...new Set(detail.questionIds.map((id) => {
          const parts = id.split(":");
          return parts.length >= 3 ? parts[0] + ":" + parts[1] : "";
        }).filter(Boolean))];
        await Promise.all(topicKeys.map((key) => {
          const [subject, aula] = key.split(":");
          return loadTopic(subject, Number(aula));
        }));
        const questions = detail.questionIds.map((id) => catalog.find((question) => question.id === id));
        if (questions.some((question) => !question)) throw new Error("N\xE3o foi poss\xEDvel reconstruir todas as quest\xF5es deste simulado.");
        active = {
          id: summary.simulationId,
          questions,
          startedAt: summary.startedAt,
          duration: detail.simulation.durationMinutes ?? 0
        };
        answers = new Map(detail.answers.map((answer) => [answer.questionId, {
          choice: answer.choice,
          correct: answer.correct
        }]));
        currentIndex = Math.max(0, questions.findIndex((question) => !answers.has(question.id)));
        deadline = detail.simulation.deadlineAt ?? null;
        showQuestion();
        updateClock();
      } catch (error) {
        showError(document.querySelector(".sim-wrap") || main, error.message || "N\xE3o foi poss\xEDvel retomar o simulado.");
      } finally {
        busy = false;
      }
    };
    const updateProgress = () => {
      const node = document.querySelector(".sim-progress i");
      if (node) node.style.width = answers.size / active.questions.length * 100 + "%";
    };
    const updateClock = () => {
      if (!active) return;
      const node = document.getElementById("sim-clock");
      if (!deadline) {
        if (node) node.textContent = "Sem limite de tempo";
        return;
      }
      const left = Math.max(0, deadline - Date.now());
      if (node) node.textContent = "Tempo: " + String(Math.floor(left / 6e4)).padStart(2, "0") + ":" + String(Math.floor(left % 6e4 / 1e3)).padStart(2, "0");
      if (left === 0) void finishSimulation();
    };
    const finishSimulation = async () => {
      if (!active || busy) return;
      busy = true;
      try {
        const result = await runtime2.finishSimulation(active.id);
        if (timerId) clearInterval(timerId);
        timerId = null;
        const wrap = shell("Resultado do simulado", "Resultado calculado e persistido pelo servidor.");
        const panel = $("section", { className: "sim-panel" });
        const accuracy = Math.round(result.correctCount / Math.max(1, result.questionCount) * 100);
        const kpis = $("div", { className: "sim-kpis" });
        kpis.append(
          $("span", {}, `${result.correctCount} acertos`),
          $("span", {}, `${result.wrongCount} erros`),
          $("span", {}, `${result.answeredCount}/${result.questionCount} respondidas`),
          $("span", {}, `${accuracy}% de aproveitamento`)
        );
        panel.append(kpis);
        panel.append($("p", { className: "sim-muted" }, "As tentativas e o hist\xF3rico foram preservados na sua conta."));
        wrap.append(panel, $("button", { type: "button", className: "primary", onClick: () => {
          active = null;
          showHome();
        } }, "Voltar \xE0 central"));
        active = null;
        answers = /* @__PURE__ */ new Map();
        deadline = null;
        setMain(wrap);
      } catch (error) {
        showError(document.querySelector(".sim-wrap"), error.message || "N\xE3o foi poss\xEDvel finalizar.");
      } finally {
        busy = false;
      }
    };
    const open = async () => {
      previousHash = location.hash;
      if (!runtime2.getAuthState().isAuthenticated) {
        const wrap = shell("Simulados", "Entre na sua conta pelo bot\xE3o de conta para iniciar provas e salvar seu hist\xF3rico.");
        setMain(wrap);
        return;
      }
      await showHome();
    };
    button.addEventListener("click", () => {
      void open();
    });
  }

  // frontend/sync-core.js
  var OUTBOX_VERSION = 1;
  var MAX_OPS_PER_REQUEST = 100;
  var GUEST_STORAGE_KEY = "porfarrev-progress-v1";
  var MIN_ANSWERED_AT = Date.UTC(2020, 0, 1);
  var FALLBACK_ANSWERED_AT = Date.UTC(2024, 0, 1);
  var MAX_FUTURE_SKEW_MS = 5 * 60 * 1e3;
  var GUEST_CLAIM_KEY = "aprovado-guest-claim-v1";
  var LAST_ACCOUNT_KEY = "aprovado-cloud-last-account-v1";
  var ACCOUNT_STORAGE_PREFIX = "aprovado-account-v1:";
  var OUTBOX_STORAGE_PREFIX = "aprovado-cloud-outbox-v1:";
  function accountStorageKey(userId) {
    return `${ACCOUNT_STORAGE_PREFIX}${userId}`;
  }
  function outboxStorageKey(userId) {
    return `${OUTBOX_STORAGE_PREFIX}${userId}`;
  }
  function legacyAttemptKey(questionId, at) {
    return `legacy:${questionId}:${at}`;
  }
  function attemptKeyFor(questionId, record) {
    if (record && typeof record.attemptId === "string" && record.attemptId.length >= 6) {
      return record.attemptId;
    }
    const at = record && Number.isFinite(record.at) ? record.at : 0;
    return legacyAttemptKey(questionId, at);
  }
  function createOutbox() {
    return {
      v: OUTBOX_VERSION,
      ops: [],
      preferences: null,
      studyState: null,
      preferencesDirty: false,
      studyDirty: false,
      lastSyncedAt: null,
      syncedPreferences: null,
      syncedStudyState: null
    };
  }
  function normalizeOutbox(value) {
    if (!value || typeof value !== "object" || !Array.isArray(value.ops)) {
      return createOutbox();
    }
    return {
      v: OUTBOX_VERSION,
      ops: value.ops.filter(
        (op) => op && typeof op === "object" && typeof op.key === "string"
      ),
      preferences: value.preferences && typeof value.preferences === "object" ? value.preferences : null,
      studyState: value.studyState && typeof value.studyState === "object" ? value.studyState : null,
      preferencesDirty: Boolean(value.preferencesDirty),
      studyDirty: Boolean(value.studyDirty),
      lastSyncedAt: Number.isFinite(value.lastSyncedAt) ? value.lastSyncedAt : null,
      syncedPreferences: value.syncedPreferences && typeof value.syncedPreferences === "object" ? value.syncedPreferences : null,
      syncedStudyState: value.syncedStudyState && typeof value.syncedStudyState === "object" ? value.syncedStudyState : null
    };
  }
  function safeAnsweredAt(value, hadAttemptId) {
    const now = Date.now();
    if (Number.isFinite(value) && value >= MIN_ANSWERED_AT && value <= now + MAX_FUTURE_SKEW_MS) {
      return value;
    }
    return hadAttemptId ? now : FALLBACK_ANSWERED_AT;
  }
  function queueOp(outbox, op) {
    if (!op || typeof op.key !== "string" || !op.key) return outbox;
    if (outbox.ops.some((existing) => existing.key === op.key)) return outbox;
    return { ...outbox, ops: [...outbox.ops, op] };
  }
  function queueAttempt(outbox, questionId, record, source = "web") {
    if (!record || !record.choice && !record.revealed) return outbox;
    const hadAttemptId = typeof record.attemptId === "string" && record.attemptId.length >= 6;
    const answeredAt = safeAnsweredAt(record.at, hadAttemptId);
    const attemptKey = attemptKeyFor(questionId, {
      ...record,
      at: answeredAt
    });
    return queueOp(outbox, {
      kind: "attempt",
      key: `attempt:${attemptKey}`,
      attemptKey,
      questionId,
      choice: record.choice ?? null,
      revealed: Boolean(record.revealed),
      answeredAt,
      source
    });
  }
  function queueClearQuestion(outbox, questionId, at) {
    const stamp = Number.isFinite(at) ? at : Date.now();
    return queueOp(outbox, {
      kind: "clearQuestion",
      key: `clearq:${questionId}:${stamp}`,
      questionId,
      at: stamp
    });
  }
  function queueClearLesson(outbox, subject, aula, at) {
    const stamp = Number.isFinite(at) ? at : Date.now();
    return queueOp(outbox, {
      kind: "clearLesson",
      key: `clearl:${subject}:${aula}:${stamp}`,
      subject,
      aula,
      at: stamp
    });
  }
  function outboxOpCount(outbox) {
    if (!outbox) return 0;
    return outbox.ops.length + (outbox.preferencesDirty ? 1 : 0) + (outbox.studyDirty ? 1 : 0);
  }
  function acknowledgeOps(outbox, ackedKeys) {
    const acked = new Set(ackedKeys || []);
    if (acked.size === 0) return outbox;
    return { ...outbox, ops: outbox.ops.filter((op) => !acked.has(op.key)) };
  }
  function segmentOps(ops, size = MAX_OPS_PER_REQUEST) {
    const chunks = [];
    const step = Math.max(1, size);
    for (let index = 0; index < ops.length; index += step) {
      chunks.push(ops.slice(index, index + step));
    }
    return chunks;
  }
  function migrationOps(answers) {
    const ops = [];
    if (!answers || typeof answers !== "object") return ops;
    for (const [questionId, record] of Object.entries(answers)) {
      if (!record || !record.choice && !record.revealed) continue;
      const next = queueAttempt(createOutbox(), questionId, record, "migration");
      if (next.ops[0]) ops.push(next.ops[0]);
    }
    return ops;
  }
  function countLocalAnswers(answers) {
    if (!answers || typeof answers !== "object") return 0;
    let total = 0;
    for (const record of Object.values(answers)) {
      if (record && (record.choice || record.revealed)) total += 1;
    }
    return total;
  }
  function validLocation(value) {
    if (!value || typeof value !== "object") return null;
    if (typeof value.subject !== "string" || value.subject.length < 1 || value.subject.length > 40 || typeof value.aula !== "string" || value.aula.length < 1 || value.aula.length > 40 || !Number.isInteger(value.n) || value.n < 1 || value.n > 1e4) {
      return null;
    }
    return { subject: value.subject, aula: value.aula, n: value.n };
  }
  function studyStateFromLocal(state) {
    const resume = state && state.resume && typeof state.resume === "object" ? state.resume : {};
    const rawByAula = resume.byAula && typeof resume.byAula === "object" ? resume.byAula : {};
    const rawBySubject = resume.bySubject && typeof resume.bySubject === "object" ? resume.bySubject : {};
    const rawLast = state && state.last && typeof state.last === "object" ? state.last : {};
    const byAula = {};
    for (const [key, value] of Object.entries(rawByAula).slice(0, 300)) {
      if (typeof key === "string" && key.length >= 1 && key.length <= 81 && Number.isInteger(value) && value >= 1 && value <= 1e4) {
        byAula[key] = value;
      }
    }
    const bySubject = {};
    for (const [key, value] of Object.entries(rawBySubject).slice(0, 20)) {
      if (typeof key !== "string" || key.length < 1 || key.length > 40) continue;
      const location2 = validLocation({
        subject: value && value.subject ? value.subject : key,
        aula: value && value.aula,
        n: value && value.n
      });
      if (location2) bySubject[key] = location2;
    }
    const last = {};
    for (const [key, value] of Object.entries(rawLast).slice(0, 20)) {
      if (typeof key !== "string" || key.length < 1 || key.length > 40) continue;
      if (value && typeof value.aula === "string" && value.aula.length >= 1 && value.aula.length <= 40 && Number.isInteger(value.n) && value.n >= 1 && value.n <= 1e4) {
        last[key] = { aula: value.aula, n: value.n };
      }
    }
    return {
      current: validLocation(resume.current),
      byAula,
      bySubject,
      last
    };
  }
  function preferencesFromLocal(state) {
    const theme = state && state.theme === "dark" ? "dark" : "light";
    const palette = ["blue", "graphite", "emerald"].includes(state && state.palette) ? state.palette : "blue";
    return { theme, palette };
  }
  function applyRemoteState(baseState, remote) {
    const base = baseState && typeof baseState === "object" ? baseState : {};
    const answers = {};
    for (const record of remote?.answers || []) {
      if (!record || typeof record.questionId !== "string") continue;
      answers[record.questionId] = {
        choice: record.choice ?? null,
        correct: record.correct ?? null,
        scorable: Boolean(record.scorable),
        revealed: Boolean(record.revealed),
        at: Number.isFinite(record.answeredAt) ? record.answeredAt : 0,
        ...record.latestAttemptKey ? { attemptId: record.latestAttemptKey } : {}
      };
    }
    const study = remote?.studyState || {
      current: null,
      byAula: {},
      bySubject: {},
      last: {}
    };
    const preferences = remote?.preferences;
    return {
      ...base,
      v: 1,
      answers,
      last: study.last || {},
      resume: {
        current: study.current || null,
        byAula: study.byAula || {},
        bySubject: study.bySubject || {}
      },
      ...preferences ? { theme: preferences.theme, palette: preferences.palette } : {}
    };
  }
  function hasDirtyOutbox(outbox) {
    return Boolean(
      outbox && (outbox.ops.length > 0 || outbox.preferencesDirty || outbox.studyDirty)
    );
  }

  // frontend/cloud-main.js
  var App = window.AprovadoApp;
  var cloudConfig = window.APROVADO_CLOUD_CONFIG;
  var PROMPT_DISMISS_KEY = "aprovado-guest-migration-prompt-v1";
  var AUTH_TIMEOUT_MS = 15e3;
  var REQUEST_TIMEOUT_MS = 2e4;
  var MAX_RETRY_DELAY_MS = 3e4;
  var runtime = null;
  var account = null;
  var accountKey = null;
  var activeOutbox = createOutbox();
  var generation = 0;
  var switching = false;
  var syncInFlight = false;
  var syncAgain = false;
  var pendingPull = false;
  var syncTimer = null;
  var retryTimer = null;
  var retryDelay = 1e3;
  var lastStamp = 0;
  var connection = null;
  var wasConnected = false;
  var syncError = null;
  var header = null;
  var dialogMode = null;
  var migration = null;
  var promptShownThisPage = false;
  var authTask = Promise.resolve();
  var establishing = false;
  var establishingAgain = false;
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  function readJson(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }
  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn("[APROVADO] N\xE3o foi poss\xEDvel gravar dados locais:", error);
    }
  }
  function removeKey(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
    }
  }
  function stableStringify(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  function sameJson(a, b) {
    return stableStringify(a) === stableStringify(b);
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }
  function nextStamp() {
    lastStamp = Math.max(lastStamp + 1, Date.now());
    return lastStamp;
  }
  function isReadyForSync() {
    return Boolean(account && accountKey && !switching && App.getStorageKey() === accountKey);
  }
  function isConnected() {
    if (runtime) {
      try {
        return Boolean(runtime.connectionState().isWebSocketConnected);
      } catch (error) {
      }
    }
    return Boolean(connection && connection.isWebSocketConnected);
  }
  function emptyResume() {
    return { current: null, byAula: {}, bySubject: {} };
  }
  function emptyState(theme, palette) {
    return {
      v: 1,
      theme: theme === "dark" ? "dark" : "light",
      palette: ["blue", "graphite", "emerald"].includes(palette) ? palette : "blue",
      answers: {},
      last: {},
      resume: emptyResume()
    };
  }
  function guestState() {
    return App.loadStoredState(App.guestStorageKey) || emptyState("light", "blue");
  }
  function guestAnswerCount() {
    return countLocalAnswers(guestState().answers);
  }
  function claimMarker() {
    const marker = readJson(GUEST_CLAIM_KEY, null);
    return marker && typeof marker === "object" && typeof marker.userId === "string" ? marker : null;
  }
  function promptDismissals() {
    const value = readJson(PROMPT_DISMISS_KEY, {});
    return value && typeof value === "object" ? value : {};
  }
  function rememberPromptDismissed() {
    if (!account) return;
    const dismissed = promptDismissals();
    dismissed[account.userId] = guestAnswerCount();
    writeJson(PROMPT_DISMISS_KEY, dismissed);
  }
  function migrationEligibility() {
    const count = guestAnswerCount();
    const marker = claimMarker();
    const sameUser = marker && account && marker.userId === account.userId;
    const otherUser = marker && account && marker.userId !== account.userId;
    const alreadyCount = sameUser && Number.isFinite(marker.count) ? marker.count : 0;
    return {
      count,
      marker,
      otherUser: Boolean(otherUser),
      eligible: Boolean(account && count > 0 && !otherUser && (!sameUser || count > alreadyCount)),
      alreadyMigrated: Boolean(sameUser && count > 0 && count <= alreadyCount)
    };
  }
  function formatLastSync(value) {
    if (!Number.isFinite(value)) return "Ainda n\xE3o sincronizado";
    try {
      return new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short"
      }).format(new Date(value));
    } catch (error) {
      return "Ainda n\xE3o sincronizado";
    }
  }
  function injectStyles2() {
    if (document.querySelector("link[data-aprovado-cloud]")) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "css/auth.css";
    link.dataset.aprovadoCloud = "true";
    document.head.appendChild(link);
  }
  function ensureDialog() {
    if (header && header.dialog) return;
    const top = document.querySelector(".top");
    if (!top) return;
    const button = document.createElement("button");
    button.type = "button";
    button.id = "cloud-account-button";
    button.className = "icon-btn cloud-account-button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "cloud-dialog");
    button.setAttribute("aria-label", "Entrar na sua conta");
    button.title = "Entrar";
    button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path></svg><span class="cloud-status-dot" aria-hidden="true"></span>`;
    const live = document.createElement("span");
    live.id = "cloud-sync-live";
    live.className = "sr-only";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    const wrap = document.createElement("div");
    wrap.className = "cloud-auth-area";
    wrap.append(button, live);
    const appearance = document.getElementById("appearance");
    if (appearance && appearance.parentNode) {
      appearance.parentNode.insertBefore(wrap, appearance);
    } else {
      top.appendChild(wrap);
    }
    const dialog = document.createElement("dialog");
    dialog.id = "cloud-dialog";
    dialog.className = "cloud-dialog";
    dialog.setAttribute("aria-labelledby", "cloud-dialog-title");
    dialog.innerHTML = `<div class="cloud-dialog-head"><h2 id="cloud-dialog-title"></h2><button type="button" class="icon-btn cloud-dialog-close" aria-label="Fechar">\xD7</button></div><div id="cloud-dialog-body"></div>`;
    document.body.appendChild(dialog);
    const closeButton = dialog.querySelector(".cloud-dialog-close");
    closeButton.addEventListener("click", () => {
      if (dialogMode === "migration" && migration && migration.started && !migration.completed) {
        return;
      }
      dialog.close();
    });
    dialog.addEventListener("cancel", (event) => {
      if (dialogMode === "migration" && migration && migration.started && !migration.completed) {
        event.preventDefault();
      }
    });
    dialog.addEventListener("close", onDialogClosed);
    button.addEventListener("click", openAccountOrSignIn);
    header = { button, live, dialog, title: dialog.querySelector("#cloud-dialog-title"), body: dialog.querySelector("#cloud-dialog-body") };
  }
  function authErrorMessage(userError) {
    if (!userError) return "N\xE3o foi poss\xEDvel concluir a opera\xE7\xE3o.";
    switch (userError.error) {
      case "USER_NOT_FOUND":
        return "N\xE3o encontramos uma conta com esse nome de usu\xE1rio.";
      case "INVALID_CREDENTIALS":
        return "Nome de usu\xE1rio ou senha incorretos.";
      case "RATE_LIMITED":
        return `Muitas tentativas. Tente novamente em ${Math.ceil((userError.retryAfterMs || 1e3) / 1e3)} segundos.`;
      case "PASSWORD_TOO_SHORT":
        return `A senha precisa ter pelo menos ${userError.minimumLength || DEFAULT_MIN_PASSWORD_LENGTH} caracteres.`;
      case "PASSWORD_TOO_LONG":
        return `A senha pode ter no m\xE1ximo ${userError.maximumLength || 100} caracteres.`;
      case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
        return "A senha n\xE3o pode come\xE7ar nem terminar com espa\xE7o.";
      case "PASSWORD_TOO_COMMON":
        return "Essa senha \xE9 muito comum. Escolha uma senha diferente.";
      case "USERNAME_TAKEN":
        return "Esse nome de usu\xE1rio j\xE1 est\xE1 em uso.";
      case "USERNAME_TOO_SHORT":
        return "O nome de usu\xE1rio est\xE1 muito curto.";
      case "USERNAME_TOO_LONG":
        return "O nome de usu\xE1rio \xE9 muito longo.";
      case "USERNAME_HAS_SURROUNDING_WHITESPACE":
        return "O nome de usu\xE1rio n\xE3o pode come\xE7ar nem terminar com espa\xE7o.";
      case "USERNAME_HAS_INVALID_CHARACTERS":
        return "O nome de usu\xE1rio cont\xE9m caracteres inv\xE1lidos.";
      case "NETWORK_ERROR":
        return "N\xE3o foi poss\xEDvel conectar ao servidor. Verifique sua conex\xE3o e tente novamente.";
      case "OTHER_ERROR":
      default:
        return "N\xE3o foi poss\xEDvel concluir agora. Tente novamente.";
    }
  }
  function syncErrorMessage(error) {
    const code2 = error && error.data && typeof error.data === "object" ? error.data.code : null;
    if (code2 === "QUESTION_NOT_FOUND") {
      return "O cat\xE1logo de quest\xF5es do servidor ainda n\xE3o foi preparado ou est\xE1 desatualizado. Avise o respons\xE1vel pelo APROVADO.";
    }
    if (code2 === "INVALID_TIMESTAMP" || code2 === "INVALID_KEY") {
      return "H\xE1 uma atividade local com formato inv\xE1lido que n\xE3o p\xF4de ser enviada. O progresso local foi mantido.";
    }
    if (code2 === "UNAUTHENTICATED" || code2 === "FORBIDDEN") {
      return "Sua sess\xE3o n\xE3o p\xF4de ser validada. Entre novamente na conta.";
    }
    return "N\xE3o foi poss\xEDvel sincronizar agora. Suas altera\xE7\xF5es continuam neste aparelho e ser\xE3o reenviadas.";
  }
  function statusSentence() {
    if (!account) return "Voc\xEA n\xE3o est\xE1 autenticado.";
    if (syncError) return syncError;
    if (!isConnected()) {
      if (connection && connection.hasEverConnected) {
        const pending = outboxOpCount(activeOutbox);
        return pending > 0 ? `Sem conex\xE3o. ${pending} altera\xE7\xE3o(\xF5es) aguardando envio.` : "Sem conex\xE3o. O progresso local continua salvo neste aparelho.";
      }
      return "Conectando ao servidor\u2026";
    }
    if (hasDirtyOutbox(activeOutbox)) {
      if (syncInFlight) return "Sincronizando\u2026";
      const pending = outboxOpCount(activeOutbox);
      return `${pending} altera\xE7\xE3o(\xF5es) aguardando envio.`;
    }
    return "Sincronizado.";
  }
  function syncStateKind() {
    if (!account) return "signed-out";
    if (syncError) return "error";
    if (!isConnected()) return "offline";
    if (hasDirtyOutbox(activeOutbox) || syncInFlight) return "pending";
    return "synced";
  }
  function updateHeader() {
    if (!header) return;
    const status = statusSentence();
    const kind = syncStateKind();
    const label = account ? `Conta de ${account.username}. ${status}` : "Entrar na sua conta";
    header.button.setAttribute("aria-label", label);
    header.button.title = account ? label : "Entrar";
    header.button.dataset.state = kind;
    header.button.classList.toggle("is-signed-in", Boolean(account));
    if (header.live.textContent !== status) {
      header.live.textContent = status;
    }
    updateAccountDialog();
  }
  function closeDialog() {
    if (header && header.dialog.open) header.dialog.close();
  }
  function setDialogContent(mode, title, bodyHtml) {
    if (!header) return;
    dialogMode = mode;
    header.title.textContent = title;
    header.body.innerHTML = bodyHtml;
    if (!header.dialog.open) header.dialog.showModal();
  }
  function openNoticeDialog(title, message) {
    setDialogContent(
      "notice",
      title,
      `<p class="cloud-dialog-lede">${escapeHtml(message)}</p><div class="actions cloud-actions"><button type="button" class="primary" id="cloud-notice-close">Entendi</button></div>`
    );
    header.body.querySelector("#cloud-notice-close")?.addEventListener("click", closeDialog);
    header.body.querySelector("#cloud-notice-close")?.focus();
  }
  function openAccountOrSignIn() {
    if (!runtime) return;
    if (account) openAccountDialog();
    else openAuthDialog("signin");
  }
  function openAuthDialog(mode) {
    const isSignup = mode === "signup";
    const title = isSignup ? "Criar conta" : "Entrar na sua conta";
    const submitLabel = isSignup ? "Criar conta" : "Entrar";
    const hint = isSignup ? `<p class="cloud-hint">Use um nome de usu\xE1rio e uma senha de pelo menos ${DEFAULT_MIN_PASSWORD_LENGTH} caracteres.</p>` : `<p class="cloud-dialog-lede">Entre para sincronizar seu progresso entre aparelhos. O progresso local continua salvo neste dispositivo.</p>`;
    setDialogContent(
      mode,
      title,
      `${hint}
      <form id="cloud-auth-form" class="cloud-form" novalidate>
        <label for="cloud-username">Nome de usu\xE1rio</label>
        <input id="cloud-username" name="username" class="cloud-input" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="100" required>
        <label for="cloud-password">Senha</label>
        <input id="cloud-password" name="password" class="cloud-input" type="password" autocomplete="${isSignup ? "new-password" : "current-password"}" maxlength="100" ${isSignup ? `minlength="${DEFAULT_MIN_PASSWORD_LENGTH}"` : ""} required>
        <p id="cloud-auth-error" class="cloud-error" role="alert" hidden></p>
        <div class="actions cloud-actions">
          <button type="button" class="ghost" id="cloud-auth-cancel">Cancelar</button>
          <button type="submit" class="primary" id="cloud-auth-submit">${submitLabel}</button>
        </div>
      </form>
      <p class="cloud-auth-switch">${isSignup ? "J\xE1 tem uma conta?" : "Ainda n\xE3o tem conta?"} <button type="button" class="text-btn" id="cloud-auth-switch">${isSignup ? "Entrar" : "Criar conta"}</button></p>`
    );
    const form = header.body.querySelector("#cloud-auth-form");
    const usernameInput = header.body.querySelector("#cloud-username");
    const passwordInput = header.body.querySelector("#cloud-password");
    const errorNode = header.body.querySelector("#cloud-auth-error");
    const submit = header.body.querySelector("#cloud-auth-submit");
    let busy = false;
    const showError = (message) => {
      errorNode.textContent = message;
      errorNode.hidden = false;
      errorNode.focus?.();
    };
    header.body.querySelector("#cloud-auth-cancel")?.addEventListener("click", closeDialog);
    header.body.querySelector("#cloud-auth-switch")?.addEventListener("click", () => {
      if (busy) return;
      openAuthDialog(isSignup ? "signin" : "signup");
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy) return;
      const username = usernameInput.value.trim();
      const password = passwordInput.value;
      if (!username || !password) {
        showError("Preencha nome de usu\xE1rio e senha.");
        return;
      }
      busy = true;
      form.querySelectorAll("input, button").forEach((control) => {
        control.disabled = true;
      });
      submit.textContent = isSignup ? "Criando conta\u2026" : "Entrando\u2026";
      errorNode.hidden = true;
      let result;
      try {
        result = isSignup ? await runtime.signUp(username, password) : await runtime.signIn(username, password);
      } catch (error) {
        console.warn("[APROVADO] Falha na autentica\xE7\xE3o:", error);
        showError(authErrorMessage({ error: "NETWORK_ERROR" }));
        busy = false;
        form.querySelectorAll("input, button").forEach((control) => {
          control.disabled = false;
        });
        submit.textContent = submitLabel;
        return;
      }
      if (result.status === "complete") {
        const active = await waitForAccount(AUTH_TIMEOUT_MS);
        busy = false;
        form.querySelectorAll("input, button").forEach((control) => {
          control.disabled = false;
        });
        submit.textContent = submitLabel;
        if (active) {
          closeDialog();
          setTimeout(maybeAutoPromptMigration, 350);
        } else {
          showError(
            "A autentica\xE7\xE3o foi conclu\xEDda, mas a conta ainda n\xE3o foi carregada. Feche e abra a conta novamente."
          );
        }
        return;
      }
      showError(authErrorMessage(result.userError));
      busy = false;
      form.querySelectorAll("input, button").forEach((control) => {
        control.disabled = false;
      });
      submit.textContent = submitLabel;
    });
    usernameInput.focus();
  }
  async function waitForAccount(timeoutMs = AUTH_TIMEOUT_MS) {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      if (account) return true;
      await delay(120);
    }
    return Boolean(account);
  }
  function openAccountDialog() {
    if (!account) {
      openAuthDialog("signin");
      return;
    }
    const info = migrationEligibility();
    const migrationBlock = info.otherUser ? `<p class="cloud-hint">O progresso local deste aparelho est\xE1 associado a outra conta e n\xE3o ser\xE1 importado automaticamente para esta.</p>` : info.eligible ? `<div class="cloud-migrate-box"><p><strong>Progresso local encontrado.</strong> Existem ${info.count} respostas neste aparelho. Voc\xEA pode envi\xE1-las para esta conta.</p><button type="button" class="ghost" id="cloud-migrate-local">Migrar progresso local</button></div>` : info.alreadyMigrated ? `<p class="cloud-hint">O progresso local deste aparelho j\xE1 foi migrado para esta conta. Ele continua preservado localmente.</p>` : "";
    setDialogContent(
      "account",
      "Sua conta",
      `<p class="cloud-dialog-lede">Seu progresso \xE9 sincronizado pela conta. O progresso local tamb\xE9m fica guardado neste aparelho.</p>
      <dl class="cloud-facts">
        <div><dt>Conta</dt><dd>${escapeHtml(account.username)}</dd></div>
        <div><dt>Progresso neste aparelho</dt><dd id="cloud-local-count">${countLocalAnswers(App.getState().answers)} respostas</dd></div>
        <div><dt>Altera\xE7\xF5es pendentes</dt><dd id="cloud-pending-count">${outboxOpCount(activeOutbox)}</dd></div>
        <div><dt>Situa\xE7\xE3o</dt><dd id="cloud-account-status">${escapeHtml(statusSentence())}</dd></div>
        <div><dt>\xDAltima sincroniza\xE7\xE3o</dt><dd id="cloud-last-sync">${escapeHtml(formatLastSync(activeOutbox.lastSyncedAt))}</dd></div>
      </dl>
      <p class="cloud-error" id="cloud-account-error" role="alert" hidden></p>
      <div class="actions cloud-actions">
        <button type="button" class="primary" id="cloud-sync-now">Sincronizar agora</button>
        <button type="button" class="ghost" id="cloud-close-account">Fechar</button>
        <button type="button" class="danger" id="cloud-sign-out">Sair da conta</button>
      </div>
      ${migrationBlock}`
    );
    const errorNode = header.body.querySelector("#cloud-account-error");
    const showAccountError = (message) => {
      errorNode.textContent = message;
      errorNode.hidden = false;
    };
    header.body.querySelector("#cloud-close-account")?.addEventListener("click", closeDialog);
    header.body.querySelector("#cloud-sync-now")?.addEventListener("click", async () => {
      const syncButton = header.body.querySelector("#cloud-sync-now");
      if (!isConnected()) {
        showAccountError("Sem conex\xE3o. Tente novamente quando o servidor estiver acess\xEDvel.");
        return;
      }
      syncButton.disabled = true;
      syncButton.textContent = "Sincronizando\u2026";
      errorNode.hidden = true;
      try {
        await syncNow({ pull: true });
        if (syncError) showAccountError(syncError);
      } finally {
        if (syncButton.isConnected) {
          syncButton.disabled = false;
          syncButton.textContent = "Sincronizar agora";
        }
        updateAccountDialog();
      }
    });
    header.body.querySelector("#cloud-sign-out")?.addEventListener("click", async () => {
      const pending = outboxOpCount(activeOutbox);
      if (pending > 0) {
        const confirmed = window.confirm(
          `H\xE1 ${pending} altera\xE7\xE3o(\xF5es) pendente(s). Elas ser\xE3o mantidas e enviadas na pr\xF3xima vez que voc\xEA entrar nesta conta. Deseja sair agora?`
        );
        if (!confirmed) return;
      }
      try {
        await runtime.signOut();
      } catch (error) {
        console.warn("[APROVADO] Falha ao sair:", error);
        showAccountError("N\xE3o foi poss\xEDvel encerrar a sess\xE3o agora. Tente novamente.");
        return;
      }
      closeDialog();
    });
    header.body.querySelector("#cloud-migrate-local")?.addEventListener("click", () => {
      openMigrationDialog();
    });
    header.body.querySelector("#cloud-sync-now")?.focus();
    updateAccountDialog();
  }
  function updateAccountDialog() {
    if (!header || dialogMode !== "account") return;
    const statusNode = header.body.querySelector("#cloud-account-status");
    if (!statusNode) return;
    statusNode.textContent = statusSentence();
    const localNode = header.body.querySelector("#cloud-local-count");
    if (localNode) localNode.textContent = `${countLocalAnswers(App.getState().answers)} respostas`;
    const pendingNode = header.body.querySelector("#cloud-pending-count");
    if (pendingNode) pendingNode.textContent = String(outboxOpCount(activeOutbox));
    const lastNode = header.body.querySelector("#cloud-last-sync");
    if (lastNode) lastNode.textContent = formatLastSync(activeOutbox.lastSyncedAt);
    const syncButton = header.body.querySelector("#cloud-sync-now");
    if (syncButton && !syncInFlight) {
      syncButton.disabled = !isConnected();
    }
  }
  function onDialogClosed() {
    const closedMode = dialogMode;
    if (closedMode === "migration" && migration && !migration.completed) {
      rememberPromptDismissed();
    }
    if (closedMode === "migration") {
      migration = null;
    }
    dialogMode = null;
    if (header && header.button) header.button.focus({ preventScroll: true });
  }
  function openMigrationDialog() {
    const info = migrationEligibility();
    if (!info.eligible) {
      if (info.otherUser) {
        openNoticeDialog(
          "Progresso local",
          "O progresso local deste aparelho pertence a outra conta e n\xE3o ser\xE1 importado automaticamente para esta."
        );
      } else if (info.alreadyMigrated) {
        openNoticeDialog(
          "Progresso local",
          "O progresso local deste aparelho j\xE1 foi migrado para esta conta. Ele continua preservado localmente."
        );
      } else {
        openNoticeDialog("Progresso local", "N\xE3o h\xE1 progresso local para migrar.");
      }
      return;
    }
    if (!isConnected()) {
      openNoticeDialog(
        "Sem conex\xE3o",
        "A migra\xE7\xE3o precisa que o servidor esteja acess\xEDvel. Seu progresso local continua salvo; tente novamente quando a conex\xE3o voltar."
      );
      return;
    }
    migration = {
      completed: false,
      count: info.count,
      started: false,
      userId: account.userId
    };
    setDialogContent(
      "migration",
      "Migrar progresso local",
      `<p class="cloud-dialog-lede">Existem <strong>${info.count}</strong> respostas salvas neste aparelho. A migra\xE7\xE3o vai envi\xE1-las para a sua conta.</p>
      <p>O progresso local ser\xE1 <strong>mantido</strong>. A migra\xE7\xE3o s\xF3 ser\xE1 marcada como conclu\xEDda depois que o servidor confirmar o recebimento. Reenviar \xE9 seguro: tentativas j\xE1 confirmadas n\xE3o s\xE3o duplicadas.</p>
      <p class="cloud-hint">Respostas j\xE1 existentes na conta com data mais recente prevalecem; as demais ficam preservadas no hist\xF3rico.</p>
      <p id="cloud-migration-progress" class="cloud-progress" role="status" aria-live="polite"></p>
      <p id="cloud-migration-error" class="cloud-error" role="alert" hidden></p>
      <div class="actions cloud-actions">
        <button type="button" class="ghost" id="cloud-migration-cancel">Agora n\xE3o</button>
        <button type="button" class="primary" id="cloud-migration-confirm">Migrar ${info.count} respostas</button>
      </div>`
    );
    const confirmButton = header.body.querySelector("#cloud-migration-confirm");
    const cancelButton = header.body.querySelector("#cloud-migration-cancel");
    const progressNode = header.body.querySelector("#cloud-migration-progress");
    const errorNode = header.body.querySelector("#cloud-migration-error");
    cancelButton?.addEventListener("click", () => {
      if (migration && migration.started) return;
      closeDialog();
    });
    confirmButton?.addEventListener("click", async () => {
      if (!migration || migration.started) return;
      migration.started = true;
      if (confirmButton) confirmButton.disabled = true;
      if (cancelButton) cancelButton.disabled = true;
      errorNode.hidden = true;
      progressNode.textContent = "Preparando o envio\u2026";
      try {
        await runMigration(progressNode);
        if (!migration || !account || account.userId !== migration.userId) return;
        migration.completed = true;
        const marker = claimMarker();
        if (!marker || marker.userId !== account.userId) {
          writeJson(GUEST_CLAIM_KEY, {
            userId: account.userId,
            count: info.count,
            at: Date.now()
          });
        } else {
          writeJson(GUEST_CLAIM_KEY, {
            userId: account.userId,
            count: Math.max(info.count, Number(marker.count) || 0),
            at: Date.now()
          });
        }
        if (typeof runtime !== "undefined") {
          await syncNow({ pull: true }).catch(() => {
          });
        }
        setDialogContent(
          "migration",
          "Progresso migrado",
          `<p class="cloud-dialog-lede"><strong>${info.count}</strong> respostas foram confirmadas pelo servidor e agora fazem parte da sua conta.</p>
          <p>O progresso local continua salvo neste aparelho.</p>
          <div class="actions cloud-actions">
            <button type="button" class="ghost" id="cloud-migration-close">Fechar</button>
            <button type="button" class="primary" id="cloud-migration-account">Ver minha conta</button>
          </div>`
        );
        header.body.querySelector("#cloud-migration-close")?.addEventListener("click", closeDialog);
        header.body.querySelector("#cloud-migration-account")?.addEventListener("click", () => {
          migration = null;
          openAccountDialog();
        });
        header.body.querySelector("#cloud-migration-account")?.focus();
        updateHeader();
        refreshArchivedIds();
      } catch (error) {
        console.warn("[APROVADO] Falha na migra\xE7\xE3o:", error);
        if (!migration) return;
        migration.started = false;
        if (confirmButton) confirmButton.disabled = false;
        if (cancelButton) cancelButton.disabled = false;
        progressNode.textContent = "";
        errorNode.textContent = syncErrorMessage(error);
        errorNode.hidden = false;
        if (header && dialogMode === "migration") {
          migration.completed = false;
        }
      }
    });
    confirmButton?.focus();
  }
  async function runMigration(progressNode) {
    if (!isConnected()) throw new Error("offline");
    const guest = guestState();
    const info = migrationEligibility();
    const currentAccount = account;
    const runGeneration = generation;
    if (!currentAccount || !info.eligible) throw new Error("not-eligible");
    const ops = migrationOps(guest.answers);
    if (ops.length === 0) throw new Error("empty");
    progressNode.textContent = "Aguardando a sincroniza\xE7\xE3o da conta antes da migra\xE7\xE3o\u2026";
    const settled = await settlePendingOutbox(REQUEST_TIMEOUT_MS);
    if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
      throw new Error("account-changed");
    }
    if (!settled) {
      throw new Error("pending-account");
    }
    const remote = await withTimeout(runtime.getMyState(), REQUEST_TIMEOUT_MS);
    if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
      throw new Error("account-changed");
    }
    const chunks = segmentOps(ops, MAX_OPS_PER_REQUEST);
    let sent = 0;
    for (let index = 0; index < chunks.length; index += 1) {
      if (!isConnected()) throw new Error("offline");
      progressNode.textContent = `Enviando respostas: lote ${index + 1} de ${chunks.length}\u2026`;
      const result = await withTimeout(
        runtime.syncProgress({ ops: chunks[index] }),
        REQUEST_TIMEOUT_MS
      );
      if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
        throw new Error("account-changed");
      }
      sent += result.processedAttempts + result.duplicateAttempts;
      progressNode.textContent = `${sent} de ${ops.length} respostas confirmadas pelo servidor\u2026`;
    }
    const guestStudy = studyStateFromLocal(guest);
    const hasGuestStudy = Boolean(guestStudy.current) || Object.keys(guestStudy.byAula).length > 0 || Object.keys(guestStudy.bySubject).length > 0 || Object.keys(guestStudy.last).length > 0;
    const payload = { ops: [] };
    if (!remote.preferences) payload.preferences = preferencesFromLocal(guest);
    if (!remote.studyState && hasGuestStudy) payload.studyState = guestStudy;
    if (payload.preferences || payload.studyState) {
      progressNode.textContent = "Confirmando prefer\xEAncias e ponto de retomada\u2026";
      await withTimeout(runtime.syncProgress(payload), REQUEST_TIMEOUT_MS);
    }
    progressNode.textContent = "Servidor confirmou o envio.";
  }
  function showSyncError(error) {
    syncError = syncErrorMessage(error);
    if (dialogMode === "account") {
      const errorNode = header.body.querySelector("#cloud-account-error");
      if (errorNode) {
        errorNode.textContent = syncError;
        errorNode.hidden = false;
      }
    }
    updateHeader();
  }
  function scheduleRetry() {
    if (retryTimer) clearTimeout(retryTimer);
    if (!account || !isConnected()) return;
    const wait = retryDelay;
    retryDelay = Math.min(MAX_RETRY_DELAY_MS, Math.max(1e3, retryDelay * 2));
    retryTimer = setTimeout(() => {
      retryTimer = null;
      if (account && isConnected()) void syncNow({ pull: pendingPull });
    }, wait);
  }
  async function settlePendingOutbox(timeoutMs = REQUEST_TIMEOUT_MS) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (!account) return false;
      if (syncInFlight) {
        await delay(100);
        continue;
      }
      if (!hasDirtyOutbox(activeOutbox)) return true;
      if (!isConnected()) return false;
      await syncNow({ pull: false });
      if (syncError) return false;
      await delay(100);
    }
    return !hasDirtyOutbox(activeOutbox);
  }
  function scheduleSync(waitMs = 650) {
    if (!account) return;
    if (syncTimer) clearTimeout(syncTimer);
    if (!isConnected()) {
      updateHeader();
      return;
    }
    syncTimer = setTimeout(() => {
      syncTimer = null;
      void syncNow({ pull: false });
    }, waitMs);
    updateHeader();
  }
  function persistOutbox() {
    if (!account) return;
    writeJson(outboxStorageKey(account.userId), activeOutbox);
  }
  function loadOutboxFor(userId) {
    const value = normalizeOutbox(readJson(outboxStorageKey(userId), null));
    let maxTimestamp = Date.now();
    for (const op of value.ops) {
      const stamp = op.kind === "attempt" ? op.answeredAt : op.at;
      if (Number.isFinite(stamp) && stamp > maxTimestamp) maxTimestamp = stamp;
    }
    if (Number.isFinite(value.lastSyncedAt) && value.lastSyncedAt > maxTimestamp) {
      maxTimestamp = value.lastSyncedAt;
    }
    lastStamp = maxTimestamp;
    return value;
  }
  function installHooks() {
    window.AprovadoCloudHooks = {
      attempt(questionId, record) {
        if (!isReadyForSync() || !record) return;
        const at = Math.max(Number.isFinite(record.at) ? record.at : 0, nextStamp());
        activeOutbox = queueAttempt(activeOutbox, questionId, { ...record, at }, "web");
        persistOutbox();
        scheduleSync();
      },
      clearQuestion(questionId) {
        if (!isReadyForSync()) return;
        activeOutbox = queueClearQuestion(activeOutbox, questionId, nextStamp());
        persistOutbox();
        scheduleSync();
      },
      clearLesson(subject, aula) {
        if (!isReadyForSync()) return;
        activeOutbox = queueClearLesson(activeOutbox, subject, aula, nextStamp());
        persistOutbox();
        scheduleSync();
      },
      preferencesChanged() {
        if (!isReadyForSync()) return;
        const preferences = preferencesFromLocal(App.getState());
        if (!activeOutbox.preferencesDirty && sameJson(preferences, activeOutbox.syncedPreferences)) {
          return;
        }
        if (activeOutbox.preferencesDirty && sameJson(preferences, activeOutbox.preferences)) {
          return;
        }
        activeOutbox = { ...activeOutbox, preferences, preferencesDirty: true };
        persistOutbox();
        scheduleSync();
      },
      studyStateChanged() {
        if (!isReadyForSync()) return;
        const studyState = studyStateFromLocal(App.getState());
        if (!activeOutbox.studyDirty && sameJson(studyState, activeOutbox.syncedStudyState)) {
          return;
        }
        if (activeOutbox.studyDirty && sameJson(studyState, activeOutbox.studyState)) {
          return;
        }
        activeOutbox = { ...activeOutbox, studyState, studyDirty: true };
        persistOutbox();
        scheduleSync();
      },
      beforeImport() {
        if (!isReadyForSync()) return true;
        openNoticeDialog(
          "Importar progresso",
          "A importa\xE7\xE3o de arquivo JSON est\xE1 dispon\xEDvel no modo local. Para substituir o progresso da conta por um arquivo, saia da conta e importe; seu progresso local ser\xE1 preservado e poder\xE1 ser migrado depois."
        );
        return false;
      }
    };
  }
  function applyRemoteToAccount(remote) {
    const basePreferences = preferencesFromLocal(App.getState());
    const base = emptyState(basePreferences.theme, basePreferences.palette);
    const next = applyRemoteState(base, remote);
    switching = true;
    try {
      App.switchState(accountKey, next);
    } finally {
      switching = false;
    }
    let nextOutbox = {
      ...activeOutbox,
      syncedPreferences: remote.preferences || null,
      syncedStudyState: remote.studyState || null
    };
    if (!remote.preferences) {
      const preferences = preferencesFromLocal(App.getState());
      if (!sameJson(preferences, nextOutbox.syncedPreferences)) {
        nextOutbox = {
          ...nextOutbox,
          preferences,
          preferencesDirty: true
        };
      }
    }
    activeOutbox = nextOutbox;
    persistOutbox();
    updateHeader();
  }
  async function pullRemote(accountGeneration) {
    if (!account || accountGeneration !== generation) return;
    if (hasDirtyOutbox(activeOutbox) || !isConnected()) return;
    const remote = await withTimeout(runtime.getMyState(), REQUEST_TIMEOUT_MS);
    if (!account || accountGeneration !== generation) return;
    if (hasDirtyOutbox(activeOutbox)) {
      pendingPull = true;
      scheduleSync(250);
      return;
    }
    applyRemoteToAccount(remote);
    if (remote.preferences === null && activeOutbox.preferencesDirty) {
      scheduleSync(250);
    }
  }
  async function syncNow({ pull = false } = {}) {
    if (!account) return;
    if (syncInFlight) {
      syncAgain = true;
      if (pull) pendingPull = true;
      return;
    }
    if (!isConnected()) {
      updateHeader();
      return;
    }
    const runGeneration = generation;
    const currentAccount = account;
    syncInFlight = true;
    syncError = null;
    let failed = false;
    try {
      let guard = 0;
      while (guard < 1e3) {
        guard += 1;
        if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
          return;
        }
        const outbox = activeOutbox;
        if (outbox.ops.length > 0) {
          if (!isConnected()) throw new Error("offline");
          const chunk = segmentOps(outbox.ops, MAX_OPS_PER_REQUEST)[0];
          const result = await withTimeout(
            runtime.syncProgress({ ops: chunk }),
            REQUEST_TIMEOUT_MS
          );
          if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
            return;
          }
          activeOutbox = acknowledgeOps(activeOutbox, result.ackedOpKeys);
          activeOutbox = {
            ...activeOutbox,
            lastSyncedAt: result.serverTime || activeOutbox.lastSyncedAt
          };
          persistOutbox();
          retryDelay = 1e3;
          updateHeader();
          continue;
        }
        if (outbox.preferencesDirty || outbox.studyDirty) {
          if (!isConnected()) throw new Error("offline");
          const sentPreferences = outbox.preferencesDirty ? outbox.preferences || preferencesFromLocal(App.getState()) : null;
          const sentStudyState = outbox.studyDirty ? outbox.studyState || studyStateFromLocal(App.getState()) : null;
          const payload = { ops: [] };
          if (sentPreferences) payload.preferences = sentPreferences;
          if (sentStudyState) payload.studyState = sentStudyState;
          const result = await withTimeout(
            runtime.syncProgress(payload),
            REQUEST_TIMEOUT_MS
          );
          if (generation !== runGeneration || !account || account.userId !== currentAccount.userId) {
            return;
          }
          let next = { ...activeOutbox, lastSyncedAt: result.serverTime || activeOutbox.lastSyncedAt };
          if (sentPreferences) {
            if (!activeOutbox.preferences) next = { ...next, preferences: sentPreferences };
            next = { ...next, syncedPreferences: sentPreferences };
            if (activeOutbox.preferencesDirty && (!activeOutbox.preferences || sameJson(activeOutbox.preferences, sentPreferences))) {
              next = { ...next, preferencesDirty: false };
            }
          }
          if (sentStudyState) {
            if (!activeOutbox.studyState) next = { ...next, studyState: sentStudyState };
            next = { ...next, syncedStudyState: sentStudyState };
            if (activeOutbox.studyDirty && (!activeOutbox.studyState || sameJson(activeOutbox.studyState, sentStudyState))) {
              next = { ...next, studyDirty: false };
            }
          }
          activeOutbox = next;
          persistOutbox();
          retryDelay = 1e3;
          updateHeader();
          continue;
        }
        break;
      }
      if (guard >= 1e3) {
        throw new Error("sync-loop");
      }
      if (generation === runGeneration && account && account.userId === currentAccount.userId) {
        if (pull || pendingPull) {
          pendingPull = false;
          try {
            await pullRemote(runGeneration);
          } catch (error) {
            console.warn("[APROVADO] Falha ao atualizar dados da nuvem:", error);
          }
        }
        updateHeader();
      }
    } catch (error) {
      failed = true;
      if (generation === runGeneration && account && account.userId === currentAccount.userId) {
        showSyncError(error);
      }
    } finally {
      syncInFlight = false;
      if (account && generation === runGeneration) {
        if (failed && isConnected()) {
          scheduleRetry();
        } else if (hasDirtyOutbox(activeOutbox) && isConnected()) {
          scheduleSync(250);
        } else if (syncAgain && isConnected()) {
          scheduleSync(250);
        }
        if (syncAgain) {
          syncAgain = false;
          if (isConnected() && !hasDirtyOutbox(activeOutbox) && !pendingPull) {
            scheduleSync(250);
          }
        } else if (pendingPull && isConnected() && !hasDirtyOutbox(activeOutbox)) {
          scheduleSync(250);
        }
      } else if (account && isConnected()) {
        scheduleSync(250);
      }
    }
  }
  function activateAccount(identity) {
    if (!identity || typeof identity.userId !== "string") return;
    if (account && account.userId === identity.userId) {
      const changed = account.username !== identity.username || account.role !== identity.role;
      account = { ...account, username: identity.username, role: identity.role };
      if (changed) {
        writeJson(LAST_ACCOUNT_KEY, { ...account, at: Date.now() });
        updateHeader();
      }
      return;
    }
    if (account) {
      teardownAccount({ switchToGuest: false, clearLast: false });
    }
    account = { ...identity };
    accountKey = accountStorageKey(account.userId);
    generation += 1;
    const runGeneration = generation;
    syncError = null;
    pendingPull = false;
    syncAgain = false;
    writeJson(LAST_ACCOUNT_KEY, { ...account, at: Date.now() });
    activeOutbox = loadOutboxFor(account.userId);
    const cached = App.loadStoredState(accountKey);
    const guestPreferences = preferencesFromLocal(App.getState());
    const initial = cached || emptyState(guestPreferences.theme, guestPreferences.palette);
    switching = true;
    try {
      App.switchState(accountKey, initial);
    } finally {
      switching = false;
    }
    updateHeader();
    void (async () => {
      await syncNow({ pull: true });
      if (generation !== runGeneration) return;
      updateHeader();
      setTimeout(maybeAutoPromptMigration, 500);
    })();
  }
  function teardownAccount({ switchToGuest, clearLast }) {
    generation += 1;
    account = null;
    accountKey = null;
    activeOutbox = createOutbox();
    syncError = null;
    syncInFlight = false;
    syncAgain = false;
    pendingPull = false;
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (clearLast) removeKey(LAST_ACCOUNT_KEY);
    if (switchToGuest) {
      switching = true;
      try {
        const guest = App.loadStoredState(App.guestStorageKey);
        App.switchState(GUEST_STORAGE_KEY, guest || emptyState("light", "blue"));
      } finally {
        switching = false;
      }
    }
    if (dialogMode === "account" || dialogMode === "migration") closeDialog();
    updateHeader();
  }
  async function fetchIdentity() {
    if (!isConnected()) return null;
    try {
      await runtime.waitForAuthentication(8e3);
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const identity = await withTimeout(runtime.me(), 8e3);
          if (identity) return identity;
        } catch (error) {
          if (attempt === 1) throw error;
        }
        if (!isConnected()) break;
        await delay(250);
      }
    } catch (error) {
      console.warn("[APROVADO] N\xE3o foi poss\xEDvel obter a identidade:", error);
    }
    return null;
  }
  async function establishAccount() {
    if (establishing) {
      establishingAgain = true;
      return;
    }
    establishing = true;
    try {
      let identity = await fetchIdentity();
      if (!identity) {
        if (runtime.getAuthState().isAuthenticated) {
          const cached = readJson(LAST_ACCOUNT_KEY, null);
          if (cached && typeof cached.userId === "string" && !account) {
            activateAccount(cached);
          }
        }
        return;
      }
      if (account && account.userId !== identity.userId) {
        teardownAccount({ switchToGuest: false, clearLast: false });
      }
      activateAccount(identity);
    } finally {
      establishing = false;
      if (establishingAgain) {
        establishingAgain = false;
        await establishAccount();
      }
    }
  }
  function queueAuthTask(task) {
    authTask = authTask.then(task, task);
    return authTask;
  }
  async function onAuthSnapshot(snapshot, initial = false) {
    if (!snapshot || snapshot.isLoading) return;
    await queueAuthTask(async () => {
      try {
        if (!snapshot.isAuthenticated) {
          if (account) {
            teardownAccount({ switchToGuest: true, clearLast: true });
          } else if (initial) {
            removeKey(LAST_ACCOUNT_KEY);
          }
          updateHeader();
          return;
        }
        if (account) {
          updateHeader();
          return;
        }
        if (initial) {
          const cached = readJson(LAST_ACCOUNT_KEY, null);
          if (cached && typeof cached.userId === "string" && typeof cached.username === "string") {
            activateAccount(cached);
            void verifyCachedIdentity().then(() => {
              if (account && isConnected()) void syncNow({ pull: true });
            });
            return;
          }
        }
        await establishAccount();
        updateHeader();
      } catch (error) {
        console.error("[APROVADO] Erro ao processar a sess\xE3o:", error);
      }
    });
  }
  async function verifyCachedIdentity() {
    const identity = await fetchIdentity();
    if (!identity) return;
    if (!account) {
      activateAccount(identity);
      return;
    }
    if (account.userId === identity.userId) {
      activateAccount(identity);
    } else {
      teardownAccount({ switchToGuest: false, clearLast: false });
      activateAccount(identity);
    }
  }
  function refreshArchivedIds() {
    if (!runtime) return;
    void (async () => {
      if (!isConnected()) return;
      try {
        const ids = await runtime.listArchivedIds();
        App.setArchivedQuestionIds(ids);
      } catch (error) {
        console.warn("[APROVADO] N\xE3o foi poss\xEDvel atualizar quest\xF5es arquivadas:", error);
      }
    })();
  }
  function onConnectionState(state) {
    connection = state || null;
    const connected = Boolean(state && state.isWebSocketConnected);
    if (connected && !wasConnected) {
      refreshArchivedIds();
      if (account) {
        if (!syncInFlight) scheduleSync(250);
      } else if (runtime && runtime.getAuthState().isAuthenticated) {
        void establishAccount();
      }
    }
    wasConnected = connected;
    updateHeader();
  }
  function maybeAutoPromptMigration() {
    if (!account || promptShownThisPage || dialogMode || !isConnected()) return;
    const info = migrationEligibility();
    if (!info.eligible) return;
    const dismissed = promptDismissals()[account.userId] || 0;
    if (info.count <= dismissed) return;
    promptShownThisPage = true;
    openMigrationDialog();
  }
  async function bootstrap() {
    if (!App || !cloudConfig || typeof cloudConfig.convexUrl !== "string" || !cloudConfig.convexUrl.trim()) {
      return;
    }
    if (window.__APROVADO_CLOUD_STARTED__) return;
    window.__APROVADO_CLOUD_STARTED__ = true;
    injectStyles2();
    try {
      runtime = createCloudRuntime({ convexUrl: cloudConfig.convexUrl.trim() });
      mountSimulationCenter({ runtime, getArchivedIds: () => App.getArchivedQuestionIds() });
      installHooks();
      ensureDialog();
      updateHeader();
      await runtime.init();
      connection = runtime.connectionState();
      wasConnected = Boolean(connection && connection.isWebSocketConnected);
      runtime.subscribeConnectionState(onConnectionState);
      runtime.subscribeAuth((snapshot) => {
        if (!snapshot.isLoading) void onAuthSnapshot(snapshot, false);
      });
      const initialSnapshot = runtime.getAuthState();
      await onAuthSnapshot(initialSnapshot, true);
      updateHeader();
      if (!initialSnapshot.isAuthenticated) {
        refreshArchivedIds();
      } else if (account) {
        refreshArchivedIds();
      }
      window.addEventListener("online", () => {
        if (account) scheduleSync(200);
        else refreshArchivedIds();
      });
      window.addEventListener("offline", () => updateHeader());
    } catch (error) {
      console.error("[APROVADO] Falha ao iniciar a nuvem:", error);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void bootstrap();
    });
  } else {
    void bootstrap();
  }
})();
