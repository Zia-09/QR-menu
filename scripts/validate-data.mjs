import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function readJson(relPath) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required file: ${relPath}`);
  }
  const raw = fs.readFileSync(fullPath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`Invalid JSON syntax in ${relPath}: ${err.message}`);
  }
}

function assertNonEmptyString(value, field, errors) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${field} must be a non-empty string.`);
  }
}

function assertLocalized(value, field, errors) {
  if (!value || typeof value !== 'object') {
    errors.push(`${field} must be an object with "en" and "ur" text.`);
    return;
  }
  assertNonEmptyString(value.en, `${field}.en`, errors);
  assertNonEmptyString(value.ur, `${field}.ur`, errors);
}

function assertNonNegativeNumber(value, field, errors) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    errors.push(`${field} must be a number >= 0.`);
  }
}

export function validateDataFiles() {
  const errors = [];
  const config = readJson('src/data/config.json');
  const menu = readJson('src/data/menu.json');

  // Validate config.json
  assertLocalized(config.restaurantName, 'config.restaurantName', errors);
  assertLocalized(config.tagline, 'config.tagline', errors);
  assertLocalized(config.openingHours, 'config.openingHours', errors);
  assertLocalized(config.closedMessage, 'config.closedMessage', errors);
  assertNonEmptyString(config.logo, 'config.logo', errors);
  assertNonEmptyString(config.currency, 'config.currency', errors);

  if (typeof config.whatsappNumber !== 'string' || !/^\d{10,15}$/.test(config.whatsappNumber)) {
    errors.push(
      'config.whatsappNumber must contain 10 to 15 digits only (example: "923469794657", no + or spaces).'
    );
  }

  if (
    !Array.isArray(config.tables) ||
    config.tables.length === 0 ||
    !config.tables.every((n) => Number.isInteger(n) && n > 0)
  ) {
    errors.push('config.tables must be a non-empty array of positive whole numbers (e.g., [1, 2, 3]).');
  } else if (new Set(config.tables).size !== config.tables.length) {
    errors.push('config.tables must not contain duplicate table numbers.');
  }

  if (typeof config.isOpen !== 'boolean') {
    errors.push('config.isOpen must be true or false.');
  }

  assertNonNegativeNumber(config.serviceChargePercent, 'config.serviceChargePercent', errors);
  if (typeof config.serviceChargePercent === 'number' && config.serviceChargePercent > 50) {
    errors.push('config.serviceChargePercent should not exceed 50%.');
  }

  if (typeof config.themeColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(config.themeColor)) {
    errors.push('config.themeColor must be a 6-digit hex color (example: "#C2410C").');
  }

  if (config.defaultLanguage !== 'en' && config.defaultLanguage !== 'ur') {
    errors.push('config.defaultLanguage must be "en" or "ur".');
  }

  if (typeof config.liveUrl !== 'string') {
    errors.push('config.liveUrl must be a string (empty "" or full https:// URL).');
  } else if (config.liveUrl.trim() !== '') {
    try {
      const parsed = new URL(config.liveUrl);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.push('config.liveUrl must start with https://');
      }
    } catch {
      errors.push('config.liveUrl is not a valid URL.');
    }
  }

  if (!config.limits || typeof config.limits !== 'object') {
    errors.push('config.limits object is required.');
  } else {
    for (const key of ['maxItemQuantity', 'maxCartItems', 'maxNoteLength']) {
      if (!Number.isInteger(config.limits[key]) || config.limits[key] <= 0) {
        errors.push(`config.limits.${key} must be a positive whole number.`);
      }
    }
  }

  // Validate menu.json
  if (!Array.isArray(menu.categories) || menu.categories.length === 0) {
    errors.push('menu.categories must be a non-empty array.');
  }

  const categoryIds = new Set();
  if (Array.isArray(menu.categories)) {
    menu.categories.forEach((cat, idx) => {
      const prefix = `menu.categories[${idx}]`;
      assertNonEmptyString(cat.id, `${prefix}.id`, errors);
      assertLocalized(cat.name, `${prefix}.name`, errors);
      if (categoryIds.has(cat.id)) {
        errors.push(`Duplicate category id: "${cat.id}".`);
      }
      categoryIds.add(cat.id);
    });
  }

  if (!Array.isArray(menu.items) || menu.items.length === 0) {
    errors.push('menu.items must be a non-empty array.');
  }

  const itemIds = new Set();
  if (Array.isArray(menu.items)) {
    menu.items.forEach((item, idx) => {
      const prefix = `menu.items[${idx}]`;
      assertNonEmptyString(item.id, `${prefix}.id`, errors);
      if (itemIds.has(item.id)) {
        errors.push(`Duplicate menu item id: "${item.id}".`);
      }
      itemIds.add(item.id);

      if (!categoryIds.has(item.categoryId)) {
        errors.push(`${prefix}.categoryId ("${item.categoryId}") does not match any category id.`);
      }
      assertLocalized(item.name, `${prefix}.name`, errors);
      assertLocalized(item.description, `${prefix}.description`, errors);
      assertNonNegativeNumber(item.price, `${prefix}.price`, errors);

      if (typeof item.image !== 'string') {
        errors.push(`${prefix}.image must be a string path.`);
      }
      for (const boolField of ['popular', 'spicy', 'soldOut']) {
        if (typeof item[boolField] !== 'boolean') {
          errors.push(`${prefix}.${boolField} must be true or false.`);
        }
      }

      if (Array.isArray(item.sizes)) {
        const sizeIds = new Set();
        item.sizes.forEach((sz, sIdx) => {
          const sp = `${prefix}.sizes[${sIdx}]`;
          assertNonEmptyString(sz.id, `${sp}.id`, errors);
          if (sizeIds.has(sz.id)) errors.push(`Duplicate size id "${sz.id}" in item "${item.id}".`);
          sizeIds.add(sz.id);
          assertLocalized(sz.name, `${sp}.name`, errors);
          assertNonNegativeNumber(sz.price, `${sp}.price`, errors);
        });
      }

      if (Array.isArray(item.addOns)) {
        const addOnIds = new Set();
        item.addOns.forEach((ao, aIdx) => {
          const ap = `${prefix}.addOns[${aIdx}]`;
          assertNonEmptyString(ao.id, `${ap}.id`, errors);
          if (addOnIds.has(ao.id)) errors.push(`Duplicate add-on id "${ao.id}" in item "${item.id}".`);
          addOnIds.add(ao.id);
          assertLocalized(ao.name, `${ap}.name`, errors);
          assertNonNegativeNumber(ao.price, `${ap}.price`, errors);
        });
      }
    });
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const errors = validateDataFiles();
  if (errors.length > 0) {
    console.error('\n❌ Data validation failed. Please fix these issues in src/data/:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    console.error('');
    process.exit(1);
  }
  console.log('✅ config.json and menu.json are valid.');
}
