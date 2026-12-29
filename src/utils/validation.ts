import { z } from 'zod';
import type { MenuData, RestaurantConfig } from '../types/menu';

const localizedTextSchema = z.object({
  en: z.string().trim().min(1, 'English text is required'),
  ur: z.string().trim().min(1, 'Urdu text is required'),
});

export const configSchema = z.object({
  restaurantName: localizedTextSchema,
  tagline: localizedTextSchema,
  logo: z.string().trim().min(1),
  whatsappNumber: z
    .string()
    .regex(/^\d{10,15}$/, 'WhatsApp number must be 10–15 digits only (e.g., 923469794657).'),
  currency: z.string().trim().min(1),
  tables: z
    .array(z.number().int().positive())
    .min(1, 'At least one table number is required.')
    .refine((arr) => new Set(arr).size === arr.length, 'Table numbers must be unique.'),
  openingHours: localizedTextSchema,
  isOpen: z.boolean(),
  closedMessage: localizedTextSchema,
  serviceChargePercent: z.number().finite().min(0).max(50),
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Theme color must be a 6-digit hex code.'),
  defaultLanguage: z.enum(['en', 'ur']),
  liveUrl: z.string().refine(
    (val) => {
      if (val.trim() === '') return true;
      try {
        const u = new URL(val);
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'liveUrl must be empty or a valid https:// URL.' }
  ),
  isSampleMenu: z.boolean(),
  limits: z.object({
    maxItemQuantity: z.number().int().positive().max(200),
    maxCartItems: z.number().int().positive().max(200),
    maxNoteLength: z.number().int().positive().max(500),
  }),
});

const sizeSchema = z.object({
  id: z.string().trim().min(1),
  name: localizedTextSchema,
  price: z.number().finite().min(0),
});

const addOnSchema = z.object({
  id: z.string().trim().min(1),
  name: localizedTextSchema,
  price: z.number().finite().min(0),
});

const menuItemSchema = z.object({
  id: z.string().trim().min(1),
  categoryId: z.string().trim().min(1),
  name: localizedTextSchema,
  description: localizedTextSchema,
  price: z.number().finite().min(0),
  image: z.string(),
  popular: z.boolean(),
  spicy: z.boolean(),
  soldOut: z.boolean(),
  sizes: z.array(sizeSchema),
  addOns: z.array(addOnSchema),
});

export const menuSchema = z
  .object({
    _note: z.string().optional(),
    categories: z
      .array(
        z.object({
          id: z.string().trim().min(1),
          name: localizedTextSchema,
        })
      )
      .min(1, 'At least one category is required.'),
    items: z.array(menuItemSchema).min(1, 'At least one menu item is required.'),
  })
  .superRefine((data, ctx) => {
    const catIds = new Set<string>();
    for (const cat of data.categories) {
      if (catIds.has(cat.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate category id: ${cat.id}`,
        });
      }
      catIds.add(cat.id);
    }

    const itemIds = new Set<string>();
    for (const item of data.items) {
      if (itemIds.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate item id: ${item.id}`,
        });
      }
      itemIds.add(item.id);

      if (!catIds.has(item.categoryId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Item "${item.id}" references unknown category "${item.categoryId}".`,
        });
      }
    }
  });

export function validateAppData(
  rawConfig: unknown,
  rawMenu: unknown
): { config: RestaurantConfig; menu: MenuData } | { errors: string[] } {
  const errors: string[] = [];

  const parsedConfig = configSchema.safeParse(rawConfig);
  if (!parsedConfig.success) {
    for (const issue of parsedConfig.error.issues) {
      errors.push(`config.json → ${issue.path.join('.') || 'root'}: ${issue.message}`);
    }
  }

  const parsedMenu = menuSchema.safeParse(rawMenu);
  if (!parsedMenu.success) {
    for (const issue of parsedMenu.error.issues) {
      errors.push(`menu.json → ${issue.path.join('.') || 'root'}: ${issue.message}`);
    }
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    config: parsedConfig.data as RestaurantConfig,
    menu: parsedMenu.data as MenuData,
  };
}
