// validates data schemas
import '../data/data.ts';
import { deepStrictEqual } from 'node:assert';
import moment from 'moment';
import { resolveOpeningHours } from '../src/utils.ts';

Deno.test('special opening hours apply only to the dates they cover', () => {
  const open: [number, number] = [1100, 1500];
  const short: [number, number] = [1100, 1300];
  const week = [open, open, open, open, open, null, null];
  const specialHours = [
    { from: '2027-01-01', to: '2027-01-05', hours: null },
    { from: '2027-01-07', to: '2027-01-07', hours: short },
  ];
  const on = (day: string) => resolveOpeningHours(week, specialHours, moment(day));

  deepStrictEqual(on('2027-01-01'), [null, null, open, short, null, null, null]);
  deepStrictEqual(on('2027-01-05'), [open, null, open, short, open, null, null]);
  deepStrictEqual(on('2027-01-08'), week);
});
