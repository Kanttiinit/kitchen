import { parse } from '@std/yaml';
import z from 'zod';
import moment from 'moment';

const i18nString = z.object({
  fi: z.string(),
  en: z.string().optional(),
}).strict();

export const areaSchema = z.object({
  id: z.number().int(),
  name_i18n: i18nString,
}).strict();

export type Area = z.infer<typeof areaSchema>;

export const openingHoursSchema = z.array(z.union([z.tuple([z.number(), z.number()]), z.null()]));

// Dated exceptions to the weekly openingHours, e.g. holidays. Both dates are inclusive, null hours means closed.
export const openingHoursOverrideSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  hours: openingHoursSchema.element,
}).strict().refine((o) => o.from <= o.to, { error: '"to" must not be before "from".' });

export type OpeningHoursOverride = z.infer<typeof openingHoursOverrideSchema>;

export const restaurantSchema = z.object({
  id: z.number().int(),
  name_i18n: i18nString,
  areaId: z.number().int(),
  priceCategory: z.enum(['student', 'studentPremium', 'regular']),
  latitude: z.number(),
  longitude: z.number(),
  url: z.url(),
  menuUrl: z.url(),
  address: z.string(),
  openingHours: openingHoursSchema,
  openingHoursOverrides: z.array(openingHoursOverrideSchema).optional(),
}).strict();

export type Restaurant = z.infer<typeof restaurantSchema>;

export const favoriteSchema = z.object({
  id: z.number().int(),
  regexp: z.string(),
  name_i18n: i18nString,
}).strict();

export type Favorite = z.infer<typeof favoriteSchema>;

export const updatesSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string(),
  createdAt: z.string(),
}).strict();

export const restaurants = z.array(restaurantSchema).parse(parse(Deno.readTextFileSync('data/restaurants.yml')));
export const areas = z.array(areaSchema).parse(parse(Deno.readTextFileSync('data/areas.yml')));
export const favorites = z.array(favoriteSchema).parse(parse(Deno.readTextFileSync('data/favorites.yml')));
export const updates = z.array(updatesSchema).parse(parse(Deno.readTextFileSync('data/updates.yml'))).sort((a, b) =>
  moment(a.createdAt).isBefore(b.createdAt) ? 1 : -1
);
export const areasWithRestaurants = areas.map((area) => {
  return {
    ...area,
    restaurants: restaurants.filter((r) => r.areaId === area.id),
  };
});
export const areasWithRestaurantIds = areas.map((area) => {
  return {
    ...area,
    restaurants: restaurants.filter((r) => r.areaId === area.id).map((r) => r.id),
  };
});
