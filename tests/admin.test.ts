import { describe, expect, it } from 'vitest';
import {
  buildConfigExport,
  buildMenuExport,
  createDealPresetItem,
  findDuplicateNestedIds,
  parseTablesInput,
  slugifyId,
} from '../src/utils/admin';
import { validateAppData } from '../src/utils/validation';
import rawConfig from '../src/data/config.json';
import rawMenu from '../src/data/menu.json';
import type { MenuData, RestaurantConfig } from '../src/types/menu';

describe('admin helpers', () => {
  it('slugifies IDs and resolves collisions', () => {
    expect(slugifyId('Zinger + Fries + Chai Deal')).toBe('zinger-fries-chai-deal');
    expect(slugifyId('Deals', ['deals'])).toBe('deals-2');
    expect(slugifyId('Deals', ['deals', 'deals-2'])).toBe('deals-3');
    expect(slugifyId('اردو', [], 'item')).toBe('item');
  });

  it('parses table lists cleanly and rejects invalid input', () => {
    expect(parseTablesInput('1, 2, 3, 2, 5')).toEqual([1, 2, 3, 5]);
    expect(parseTablesInput('10 2 1')).toEqual([1, 2, 10]);
    expect(parseTablesInput('')).toBeNull();
    expect(parseTablesInput('1, 0, 2')).toBeNull();
    expect(parseTablesInput('1, abc')).toBeNull();
  });

  it('creates a valid deal preset item accepted by validateAppData', () => {
    const config = buildConfigExport(rawConfig as RestaurantConfig);
    const menu = buildMenuExport(rawMenu as MenuData);
    const deal = createDealPresetItem(menu.categories[0].id, menu.items.map((i) => i.id));
    const nextMenu: MenuData = {
      ...menu,
      items: [...menu.items, deal],
    };
    const result = validateAppData(config, nextMenu);
    expect('errors' in result).toBe(false);
    expect(findDuplicateNestedIds(nextMenu)).toEqual([]);
  });

  it('detects duplicate size and add-on IDs inside an item', () => {
    const menu = buildMenuExport(rawMenu as MenuData);
    const first = {
      ...menu.items[0],
      sizes: [
        { id: 'half', name: { en: 'Half', ur: 'ہاف' }, price: 100 },
        { id: 'half', name: { en: 'Half 2', ur: 'ہاف 2' }, price: 200 },
      ],
    };
    const errs = findDuplicateNestedIds({ ...menu, items: [first] });
    expect(errs.length).toBe(1);
    expect(errs[0]).toContain('duplicate size id');
  });
});
