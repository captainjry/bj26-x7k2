// Run: node site/test_logic.mjs
import assert from 'node:assert/strict';
import { localNow, todayState, parseTime, nowAndNext, hotelTonight, mapUrl, nextStopPlace, checklistVisible, watchList, bookingBadge, fillPhrase } from './logic.js';

const days = ['07', '08', '09', '10', '11', '12', '13', '14'].map((d) => ({ date: `2026-12-${d}` }));

// 2026-12-06 17:30 UTC is already 01:30 on the 7th in Beijing.
assert.deepEqual(localNow(new Date('2026-12-06T17:30:00Z'), 'Asia/Shanghai'), { ymd: '2026-12-07', minutes: 90 });

assert.deepEqual(todayState(days, '2026-11-11'), { phase: 'before', dayIndex: 0, daysUntil: 26 });
assert.deepEqual(todayState(days, '2026-12-10'), { phase: 'during', dayIndex: 3, daysUntil: 0 });
assert.deepEqual(todayState(days, '2026-12-14'), { phase: 'during', dayIndex: 7, daysUntil: 0 });
assert.deepEqual(todayState(days, '2026-12-20'), { phase: 'after', dayIndex: 7, daysUntil: 0 });

assert.equal(parseTime('09:00'), 540);
assert.equal(parseTime('13.30 - 15:00'), 810);
assert.equal(parseTime(''), null);
assert.equal(parseTime(undefined), null);

const items = [{ time: '09:00' }, { text: 'Ski Day' }, { time: '12:00' }, { time: '18:00' }];
assert.deepEqual(nowAndNext(items, 8 * 60), { current: -1, next: 0 });
assert.deepEqual(nowAndNext(items, 13 * 60), { current: 2, next: 3 });
assert.deepEqual(nowAndNext(items, 23 * 60), { current: 3, next: -1 });

const hotels = [
  { place: 'crystal-orange', from: '2026-12-07', to: '2026-12-09' },
  { place: 'thaiwoo', from: '2026-12-09', to: '2026-12-11' },
  { place: 'crystal-orange', from: '2026-12-11', to: '2026-12-14' },
];
assert.equal(hotelTonight(hotels, '2026-12-08').place, 'crystal-orange');
assert.equal(hotelTonight(hotels, '2026-12-09').place, 'thaiwoo');
assert.equal(hotelTonight(hotels, '2026-12-14').place, 'crystal-orange');
assert.equal(hotelTonight(hotels, '2026-12-20'), null);

const place = { name_zh: '雍和宫', city_zh: '北京', amap: { lat: 39.947, lon: 116.417 } };
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15';
const ipad = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15';
const samsung = 'Mozilla/5.0 (Linux; Android 16; SM-S926B) AppleWebKit/537.36 SamsungBrowser/29.0 Chrome/136 Mobile Safari/537.36';
assert.equal(mapUrl(iphone, place), 'iosamap://viewMap?sourceApplication=bj26&poiname=%E9%9B%8D%E5%92%8C%E5%AE%AB&lat=39.947&lon=116.417&dev=0');
assert.equal(mapUrl(ipad, place), 'iosamap://viewMap?sourceApplication=bj26&poiname=%E9%9B%8D%E5%92%8C%E5%AE%AB&lat=39.947&lon=116.417&dev=0');
assert.equal(mapUrl(samsung, place), 'intent://viewMap?sourceApplication=bj26&poiname=%E9%9B%8D%E5%92%8C%E5%AE%AB&lat=39.947&lon=116.417&dev=0#Intent;scheme=androidamap;package=com.autonavi.minimap;S.browser_fallback_url=https%3A%2F%2Furi.amap.com%2Fmarker%3Fposition%3D116.417%2C39.947%26name%3D%25E9%259B%258D%25E5%2592%258C%25E5%25AE%25AB%26src%3Dbj26;end');
const pc = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142 Safari/537.36';
assert.equal(mapUrl(pc, place), 'https://uri.amap.com/marker?position=116.417,39.947&name=%E9%9B%8D%E5%92%8C%E5%AE%AB&src=bj26');

// Next stop: the Next item's place; null when it has none or the day is over.
const stops = [{ time: '09:00', place: 'a' }, { time: '11:00', text: 'Ski Day' }, { time: '13:00', place: 'b' }];
assert.equal(nextStopPlace(stops, 8 * 60), 'a');
assert.equal(nextStopPlace(stops, 10 * 60), null);
assert.equal(nextStopPlace(stops, 12 * 60), 'b');
assert.equal(nextStopPlace(stops, 14 * 60), null);

assert.equal(checklistVisible('2026-12-06', '2026-12-07'), true);
assert.equal(checklistVisible('2026-12-07', '2026-12-07'), false);

const sunset = { places: {
  beijing: { days: [{ date: '2026-12-07', sunset: '16:49' }, { date: '2026-12-10', sunset: '16:49' }] },
  chongli: { days: [{ date: '2026-12-10', sunset: '16:50' }] },
} };
const kinds = (w) => w.map((x) => x.kind);
// Monday 7 Dec, passport in a note, Beijing sunset
const mon = { date: '2026-12-07', label: 'Day 1 - Beijing', items: [{ text: 'Tian an men', note: 'ID type Passport' }] };
assert.deepEqual(kinds(watchList(mon, {}, sunset)), ['passport', 'monday', 'sunset']);
assert.equal(watchList(mon, {}, sunset)[2].text, 'Sunset 16:49');
// a train needs passports even without the word; Chongli days use Chongli's sunset
const ski = { date: '2026-12-10', label: 'Day 4 - Chongli', items: [{ text: 'Train -> Chongli' }] };
assert.deepEqual(watchList(ski, {}, sunset).map((x) => x.text), ['Passports', 'Sunset 16:50']);
// last entry, named by its place
const fc = { date: '2026-12-13', label: 'Day 7 - Beijing', items: [{ text: 'FC', place: 'fc', note: 'Opens 08:30, last entry 15:30, closed Mondays.' }] };
assert.deepEqual(watchList(fc, { fc: { name: 'Forbidden City' } }, sunset).map((x) => x.text), ['Last entry 15:30 · Forbidden City']);

assert.equal(bookingBadge({ tag: 'book', booked: true }), 'booked');
assert.equal(bookingBadge({ tag: 'food', booked: true }), 'booked');
assert.equal(bookingBadge({ tag: 'book' }), 'to-book');
assert.equal(bookingBadge({ tag: 'food' }), null);
assert.equal(bookingBadge({}), null);

// Lost card: tonight's hotel, the first hotel before the trip.
const hp = { a: { name_zh: '甲酒店', phone: '+86-1' }, b: { name_zh: '乙酒店', phone: '+86-2' } };
const hh = [{ place: 'a', from: '2026-12-07', to: '2026-12-09' }, { place: 'b', from: '2026-12-09', to: '2026-12-11' }];
assert.equal(fillPhrase('call {hotel}', '', hh, hp, '2026-12-10'), 'call 乙酒店 +86-2');
assert.equal(fillPhrase('call {hotel}', '', hh, hp, '2026-12-01'), 'call 甲酒店 +86-1');
assert.equal(fillPhrase('size {size}', '42', hh, hp, '2026-12-01'), 'size 42');

console.log('test_logic: all passed');
