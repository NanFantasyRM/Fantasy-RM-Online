import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html = await readFile(new URL('../../index.html', import.meta.url),'utf8');
test('game entry document exists',()=>assert.match(html,/<!doctype html>/i));
test('game title exists',()=>assert.match(html,/<title>[^<]*Fantasy RM Online/i));
test('mobile viewport exists',()=>assert.match(html,/<meta\s+name=["']viewport["']/i));
test('document has body',()=>assert.match(html,/<body(?:\s|>)/i));
test('document closes',()=>assert.match(html,/<\/html>(?:\s|<!--[\s\S]*?-->)*$/i));
