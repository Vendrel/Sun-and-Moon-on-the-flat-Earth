import {test} from 'node:test';
import assert from 'node:assert/strict';
import {languages,resolveLanguage,setLanguage,t} from '../src/i18n.mjs';
import {dictionary as en} from '../locales/en.js';
test('all 37 dictionaries contain every English key',async()=>{assert.equal(languages.length,37);for(const code of languages){const d=(await import(`../locales/${code}.js`)).dictionary;for(const key of Object.keys(en))assert.ok(typeof d[key]==='string'&&d[key].length,`${code}: ${key}`)}});
test('browser language preferences and English fallback',async()=>{assert.equal(resolveLanguage(['xx-YY','hu-HU']),'hu');assert.equal(resolveLanguage(['xx']),'en');await setLanguage('de',[]);assert.notEqual(t('Sun'),en.Sun);await setLanguage('auto',['xx']);assert.equal(t('Sun'),'Sun')});
