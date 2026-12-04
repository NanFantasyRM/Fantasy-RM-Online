import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewChange} from './resource-review.mjs';
const change={field:'gold',before:100,after:1000};
test('missing credit evidence remains unverified',()=>assert.equal(reviewChange(change).status,'unverified_change'));
test('verified credits cover increase',()=>assert.equal(reviewChange(change,900).status,'covered_by_verified_credits'));
test('unexplained difference requires review',()=>assert.deepEqual(reviewChange(change,200),{status:'review_required',unexplained:700}));
test('negative balance is invalid',()=>assert.equal(reviewChange({...change,after:-1}).status,'invalid_value'));
test('spending is recorded without alert',()=>assert.equal(reviewChange({...change,after:50}).status,'record_only'));
