import assert from 'node:assert/strict';
import test from 'node:test';
import { duplicateScriptKeys } from './duplicate-scripts.mjs';

test('reads only the top-level scripts object, not a textual preamble occurrence', () => {
  const input = `README mentions "scripts": {"wrong": "value"}`;
  assert.deepEqual(duplicateScriptKeys(input), []);
  assert.deepEqual(duplicateScriptKeys('{"name":"demo","scripts":{"build":"node build.js"}}'), []);
});

test('ignores nested scripts properties before the top-level scripts object', () => {
  const input = '{"config":{"scripts":{"wrong":"x","wrong":"y"}},"scripts":{"build":"a","build":"b"}}';
  assert.deepEqual(duplicateScriptKeys(input), ['build']);
  assert.deepEqual(duplicateScriptKeys('{"scripts":{"test":"a","test":"b"}}'), ['test']);
});

test('rejects an unclosed top-level scripts object', () => {
  assert.throws(() => duplicateScriptKeys('{"scripts":{"build":"node build.js"'), /Unclosed scripts object/);
});
