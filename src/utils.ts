import { createMiddleware } from 'hono/factory';
import moment from 'moment';

import type { OpeningHoursOverride, Restaurant } from '../data/data.ts';

export function formatIds(idString: string) {
  return (
    idString ? idString.split(',').map((id) => +id).filter((id) => !isNaN(id)) : []
  );
}

function formatHour(hour: number) {
  return String(hour).replace(/([0-9]{1,2})([0-9]{2})/, '$1:$2');
}

export function formatHours(hours: [number, number] | undefined | null) {
  if (!hours) {
    return null;
  }

  return `${formatHour(hours[0])} - ${formatHour(hours[1])}`;
}

// Clients show today and the next six days, so each weekday stands for its next date.
export function resolveOpeningHours(
  openingHours: Restaurant['openingHours'],
  overrides: OpeningHoursOverride[] = [],
  today = moment(new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Helsinki' })),
) {
  return openingHours.map((hours, i) => {
    const date = moment(today).add((i + 8 - today.isoWeekday()) % 7, 'days').format('YYYY-MM-DD');
    const override = overrides.find((o) => o.from <= date && date <= o.to);
    return override ? override.hours : hours;
  });
}

export function formatFields(node: unknown, lang: 'fi' | 'en'): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => formatFields(item, lang));
  }

  if (typeof node !== 'object' || node === null) {
    return node;
  }

  const obj = node as { [key: string]: unknown };
  const output: { [key: string]: unknown } = {};
  for (const key of Object.keys(obj)) {
    const value = obj[key];

    const isI18nObj = key.endsWith('_i18n') &&
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value);

    if (isI18nObj) {
      const map = value as { [key: string]: unknown };
      const normalizedKey = key.slice(0, -'_i18n'.length);
      const fallbackKey = Object.keys(map)[0];
      const picked = lang in map ? map[lang] : (fallbackKey !== undefined ? map[fallbackKey] : null);
      output[normalizedKey] = formatFields(picked, lang);
    } else if (key === 'openingHours') {
      output[key] = resolveOpeningHours(value as any, obj.openingHoursOverrides as any).map(formatHours);
    } else if (key === 'openingHoursOverrides') {
      continue;
    } else {
      output[key] = formatFields(value, lang);
    }
  }
  return output;
}

export const parseLanguage = createMiddleware<{ Variables: { lang: 'fi' | 'en' } }>(async (c, next) => {
  const lang = c.req.query('lang') ?? 'fi';
  if (lang === 'fi' || lang === 'en') {
    c.set('lang', lang);
  } else {
    c.set('lang', 'fi');
  }
  await next();
});
