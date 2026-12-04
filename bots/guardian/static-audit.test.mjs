import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const login=readFileSync(new URL('../../bot-login.html',import.meta.url),'utf8');
test('game points to test database',()=>assert.match(game,/ONLINE_CONFIG\s*=\s*\{url:\s*['"]https:\/\/syowzuezyhpowklpyntl\.supabase\.co/));
test('bot login points to test database only',()=>{assert.match(login,/https:\/\/syowzuezyhpowklpyntl\.supabase\.co/);assert.doesNotMatch(login,/cjweyiqnujufxqtqhmpw/)});
test('bot login requires second factor',()=>{assert.match(login,/challengeAndVerify/);assert.match(login,/currentLevel\s*!==\s*['"]aal2/);});
test('bot login does not persist session',()=>assert.match(login,/persistSession:\s*false/));
