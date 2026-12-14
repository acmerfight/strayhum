import test from 'node:test';
import assert from 'node:assert/strict';
import { stationLabel } from '../src/station-label.js';

test('remove stream specifications from the caption and only omit a matching city and dial pair', () => {
  for (const [name, city, expected] of [
    ['95bFM - 256Kbps MP3', 'Auckland', '95bFM'],
    ['95bFM - 64kbps AAC+', 'Auckland', '95bFM'],
    ['95bFM - FLAC', 'Auckland', '95bFM'],
    ['FBi Radio - Sydney - 94.5 FM (MP3)', 'Sydney', 'FBi Radio'],
    ['PBS FM - Melbourne - 106.7 FM (AAC+)', 'Melbourne', 'PBS FM'],
    ['2MBS Fine Music Sydney AAC 256', 'Sydney', '2MBS Fine Music Sydney'],
    ['Radio - South - 98.5 FM (AAC)', 'North', 'Radio - South - 98.5 FM'],
    ['Radio Paradise 2050 - 32k AAC', '', 'Radio Paradise 2050'],
    ['SomaFM - Deep Space One (128 kb/s AAC)', '', 'SomaFM - Deep Space One'],
  ]) assert.equal(stationLabel({ name, city }), expected);
});

test('retain branded frequencies, editions and channel numbers', () => {
  for (const name of ['BBC Radio 3', 'NTS Channel 2', '94.5 Opus 94 (CDMX)', 'KUTX 98.9',
    '上海流行音乐广播 动感101 FM101.7', 'SomaFM · Groove Salad', '1st Greek Folk FLAC Radio', 'MP3', 'Radio Mix 360 |']) {
    assert.equal(stationLabel({ name }), name);
  }
});
