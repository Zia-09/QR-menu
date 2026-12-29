import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Ban,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  CopyPlus,
  Download,
  Eye,
  Flame,
  FolderPlus,
  Info,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, saveRemoteMenuState, supabase } from '../lib/supabase';
import type {
  Language,
  MenuAddOn,
  MenuCategory,
  MenuData,
  MenuItem,
  MenuSize,
  RestaurantConfig,
} from '../types/menu';
import { validateAppData } from '../utils/validation';
import {
  AVAILABLE_IMAGES,
  CATEGORY_PRESETS,
  buildConfigExport,
  buildMenuExport,
  cloneValue,
  createDealPresetItem,
  createEmptyCategory,
  createEmptyItem,
  downloadJsonFile,
  findDuplicateNestedIds,
  parseTablesInput,
  slugifyId,
} from '../utils/admin';

type AdminTab = 'items' | 'categories' | 'settings' | 'export';

interface AdminPageProps {
  bundledConfig: RestaurantConfig;
  bundledMenu: MenuData;
  activeConfig: RestaurantConfig;
  activeMenu: MenuData;
  isPreviewActive: boolean;
  lang: Language;
  onSavePreview: (config: RestaurantConfig, menu: MenuData) => void;
  onResetPreview: () => void;
  onBackToMenu: () => void;
  onOpenQrPrint: () => void;
}

export function AdminPage({
  bundledConfig,
  bundledMenu,
  activeConfig,
  activeMenu,
  isPreviewActive,
  onSavePreview,
  onResetPreview,
  onBackToMenu,
  onOpenQrPrint,
}: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('items');
  const [draftConfig, setDraftConfig] = useState<RestaurantConfig>(() => cloneValue(activeConfig));
  const [draftMenu, setDraftMenu] = useState<MenuData>(() => cloneValue(activeMenu));
  const [tablesText, setTablesText] = useState(() => activeConfig.tables.join(', '));
  const [tablesError, setTablesError] = useState<string | null>(null);

  const [itemSearch, setItemSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editingItem, setEditingItem] = useState<{ item: MenuItem; isNew: boolean } | null>(null);
  const [editingCategory, setEditingCategory] = useState<{
    category: MenuCategory;
    isNew: boolean;
  } | null>(null);

  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'menu' | 'config' | null>(null);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [savingLive, setSavingLive] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setAuthEmail(data.session?.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSupabaseSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: adminEmail.trim(),
      password: adminPassword,
    });
    setAuthBusy(false);
    if (error) {
      showNotice('error', `Sign in failed: ${error.message}`);
      return;
    }
    setAdminPassword('');
    showNotice('success', 'Signed in to Supabase — you can now click "Save Live".');
  };

  const handleSupabaseSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    showNotice('success', 'Signed out.');
  };

  const handleSaveLiveToSupabase = async () => {
    if (!isValid) {
      setTab('export');
      showNotice('error', 'Fix validation errors before saving live.');
      return;
    }
    if (!authEmail) {
      showNotice('error', 'Please sign in below first to save live to Supabase.');
      return;
    }
    setSavingLive(true);
    const cleanConfig = buildConfigExport(draftConfig);
    const cleanMenu = buildMenuExport(draftMenu);
    const { error } = await saveRemoteMenuState(cleanConfig, cleanMenu);
    setSavingLive(false);
    if (error) {
      showNotice('error', `Save failed: ${error}`);
      return;
    }
    onSavePreview(cleanConfig, cleanMenu);
    setHasUnsavedEdits(false);
    showNotice('success', 'Saved LIVE to Supabase! All customers will see the updates immediately.');
  };

  const menuFileRef = useRef<HTMLInputElement>(null);
  const configFileRef = useRef<HTMLInputElement>(null);

  const showNotice = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const validationErrors = useMemo(() => {
    const exportedConfig = buildConfigExport(draftConfig);
    const exportedMenu = buildMenuExport(draftMenu);
    const result = validateAppData(exportedConfig, exportedMenu);
    const errors = 'errors' in result ? [...result.errors] : [];
    errors.push(...findDuplicateNestedIds(exportedMenu));
    if (tablesError) errors.push(`config.json → tables: ${tablesError}`);
    return errors;
  }, [draftConfig, draftMenu, tablesError]);

  const isValid = validationErrors.length === 0;

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, MenuCategory>();
    for (const c of draftMenu.categories) map.set(c.id, c);
    return map;
  }, [draftMenu.categories]);

  const itemCountByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of draftMenu.items) {
      map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1);
    }
    return map;
  }, [draftMenu.items]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return draftMenu.items.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.ur.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, draftMenu.items, itemSearch]);

  const mutateMenu = (updater: (prev: MenuData) => MenuData) => {
    setDraftMenu((prev) => updater(prev));
    setHasUnsavedEdits(true);
  };

  const mutateConfig = (updater: (prev: RestaurantConfig) => RestaurantConfig) => {
    setDraftConfig((prev) => updater(prev));
    setHasUnsavedEdits(true);
  };

  const handleAddNewItem = () => {
    const fallbackCatId =
      categoryFilter !== 'all' ? categoryFilter : draftMenu.categories[0]?.id ?? '';
    const item = createEmptyItem(
      fallbackCatId,
      draftMenu.items.map((i) => i.id)
    );
    setEditingItem({ item, isNew: true });
  };

  const handleAddDealPreset = () => {
    let nextMenu = draftMenu;
    let dealsCat = draftMenu.categories.find(
      (c) => c.id === 'deals' || c.name.en.toLowerCase().includes('deal')
    );

    if (!dealsCat) {
      dealsCat = {
        id: slugifyId(
          'deals',
          draftMenu.categories.map((c) => c.id),
          'deals'
        ),
        name: { en: 'Deals & Combos', ur: 'ڈیلز اور کومبوز' },
      };
      nextMenu = {
        ...draftMenu,
        categories: [dealsCat, ...draftMenu.categories],
      };
      setDraftMenu(nextMenu);
      setHasUnsavedEdits(true);
      showNotice('success', 'Added "Deals & Combos" category — customize your deal below.');
    }

    const dealItem = createDealPresetItem(
      dealsCat.id,
      nextMenu.items.map((i) => i.id)
    );
    setCategoryFilter('all');
    setItemSearch('');
    setEditingItem({ item: dealItem, isNew: true });
  };

  const handleSaveItemEditor = (updated: MenuItem, isNew: boolean) => {
    const existingOtherIds = draftMenu.items
      .filter((i) => (isNew ? true : i.id !== editingItem?.item.id))
      .map((i) => i.id);

    const trimmedId = updated.id.trim();
    if (!trimmedId) {
      showNotice('error', 'Item ID is required.');
      return;
    }
    if (existingOtherIds.includes(trimmedId)) {
      showNotice('error', `Item ID "${trimmedId}" is already used. Pick a unique ID.`);
      return;
    }

    mutateMenu((prev) => {
      if (isNew) {
        return { ...prev, items: [...prev.items, updated] };
      }
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === editingItem?.item.id ? updated : i)),
      };
    });
    if (isNew) {
      setCategoryFilter('all');
      setItemSearch('');
    }
    setEditingItem(null);
    showNotice(
      'success',
      isNew
        ? `Added "${updated.name.en || updated.id}"! Click "Preview Locally" to view on menu, or "Export JSON" to download.`
        : `Updated "${updated.name.en || updated.id}".`
    );
  };

  const handleDuplicateItem = (item: MenuItem) => {
    const copy = cloneValue(item);
    copy.id = slugifyId(
      `${item.id}-copy`,
      draftMenu.items.map((i) => i.id),
      'item-copy'
    );
    copy.name.en = `${item.name.en} (Copy)`;
    mutateMenu((prev) => ({ ...prev, items: [...prev.items, copy] }));
    showNotice('success', `Duplicated "${item.name.en}".`);
  };

  const handleDeleteItem = (item: MenuItem) => {
    if (draftMenu.items.length <= 1) {
      showNotice('error', 'Menu must keep at least 1 item.');
      return;
    }
    if (!window.confirm(`Delete "${item.name.en}"?`)) return;
    mutateMenu((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== item.id),
    }));
    showNotice('success', `Deleted "${item.name.en}".`);
  };

  const handleToggleItemFlag = (itemId: string, flag: 'soldOut' | 'popular' | 'spicy') => {
    mutateMenu((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, [flag]: !item[flag] } : item
      ),
    }));
  };

  const handleSaveCategoryEditor = (updated: MenuCategory, isNew: boolean) => {
    const oldId = editingCategory?.category.id ?? '';
    const trimmedId = updated.id.trim();
    if (!trimmedId) {
      showNotice('error', 'Category ID is required.');
      return;
    }
    const existingOtherIds = draftMenu.categories
      .filter((c) => (isNew ? true : c.id !== oldId))
      .map((c) => c.id);
    if (existingOtherIds.includes(trimmedId)) {
      showNotice('error', `Category ID "${trimmedId}" already exists.`);
      return;
    }

    mutateMenu((prev) => {
      if (isNew) {
        return { ...prev, categories: [...prev.categories, updated] };
      }
      return {
        ...prev,
        categories: prev.categories.map((c) => (c.id === oldId ? updated : c)),
        items:
          oldId !== trimmedId
            ? prev.items.map((i) => (i.categoryId === oldId ? { ...i, categoryId: trimmedId } : i))
            : prev.items,
      };
    });
    setEditingCategory(null);
    showNotice('success', isNew ? 'Category added.' : 'Category updated.');
  };

  const handleQuickAddCategoryPreset = (preset: { id: string; en: string; ur: string }) => {
    const id = slugifyId(
      preset.id,
      draftMenu.categories.map((c) => c.id),
      'category'
    );
    mutateMenu((prev) => ({
      ...prev,
      categories: [...prev.categories, { id, name: { en: preset.en, ur: preset.ur } }],
    }));
    showNotice('success', `Added category "${preset.en}".`);
  };

  const handleMoveCategory = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draftMenu.categories.length) return;
    mutateMenu((prev) => {
      const next = [...prev.categories];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, categories: next };
    });
  };

  const handleDeleteCategory = (cat: MenuCategory) => {
    if (draftMenu.categories.length <= 1) {
      showNotice('error', 'Menu must keep at least 1 category.');
      return;
    }
    const count = itemCountByCat.get(cat.id) ?? 0;
    if (count > 0) {
      showNotice(
        'error',
        `Move or delete the ${count} item(s) inside "${cat.name.en}" before deleting this category.`
      );
      return;
    }
    if (!window.confirm(`Delete category "${cat.name.en}"?`)) return;
    mutateMenu((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== cat.id),
    }));
    if (categoryFilter === cat.id) setCategoryFilter('all');
    showNotice('success', `Deleted category "${cat.name.en}".`);
  };

  const handleTablesChange = (val: string) => {
    setTablesText(val);
    setHasUnsavedEdits(true);
    const parsed = parseTablesInput(val);
    if (!parsed) {
      setTablesError('Enter positive whole numbers separated by commas (e.g., 1, 2, 3, 4).');
      return;
    }
    setTablesError(null);
    setDraftConfig((prev) => ({ ...prev, tables: parsed }));
  };

  const handleSavePreview = () => {
    if (!isValid) {
      setTab('export');
      showNotice('error', 'Please fix validation errors before previewing.');
      return;
    }
    const cleanConfig = buildConfigExport(draftConfig);
    const cleanMenu = buildMenuExport(draftMenu);
    onSavePreview(cleanConfig, cleanMenu);
    setHasUnsavedEdits(false);
    showNotice('success', 'Saved local preview on this browser. Export JSON to publish to customers.');
  };

  const handleResetToBundled = () => {
    if (!window.confirm('Discard all local draft edits and reload the bundled menu.json & config.json?')) {
      return;
    }
    onResetPreview();
    setDraftConfig(cloneValue(bundledConfig));
    setDraftMenu(cloneValue(bundledMenu));
    setTablesText(bundledConfig.tables.join(', '));
    setTablesError(null);
    setHasUnsavedEdits(false);
    showNotice('success', 'Reset to bundled src/data files.');
  };

  const handleDownloadMenu = () => {
    if (!isValid) {
      showNotice('error', 'Fix validation errors before exporting menu.json.');
      return;
    }
    downloadJsonFile('menu.json', buildMenuExport(draftMenu));
    showNotice('success', 'Downloaded menu.json — replace src/data/menu.json and redeploy.');
  };

  const handleDownloadConfig = () => {
    if (!isValid) {
      showNotice('error', 'Fix validation errors before exporting config.json.');
      return;
    }
    downloadJsonFile('config.json', buildConfigExport(draftConfig));
    showNotice('success', 'Downloaded config.json — replace src/data/config.json and redeploy.');
  };

  const handleCopyJson = async (kind: 'menu' | 'config') => {
    if (!isValid) {
      showNotice('error', 'Fix validation errors before copying JSON.');
      return;
    }
    const payload =
      kind === 'menu' ? buildMenuExport(draftMenu) : buildConfigExport(draftConfig);
    const text = `${JSON.stringify(payload, null, 2)}\n`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showNotice('error', 'Clipboard copy failed. Use the Download button instead.');
    }
  };

  const handleImportFile = async (
    kind: 'menu' | 'config',
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (kind === 'menu') {
        const check = validateAppData(buildConfigExport(draftConfig), parsed);
        if ('errors' in check) {
          const menuOnly = check.errors.filter((e) => e.startsWith('menu.json'));
          if (menuOnly.length > 0) {
            showNotice('error', `Invalid menu.json: ${menuOnly[0]}`);
            return;
          }
        }
        setDraftMenu(parsed as MenuData);
        setHasUnsavedEdits(true);
        showNotice('success', `Imported ${file.name}. Review and export or preview.`);
      } else {
        const check = validateAppData(parsed, buildMenuExport(draftMenu));
        if ('errors' in check) {
          const cfgOnly = check.errors.filter((e) => e.startsWith('config.json'));
          if (cfgOnly.length > 0) {
            showNotice('error', `Invalid config.json: ${cfgOnly[0]}`);
            return;
          }
        }
        const cfg = parsed as RestaurantConfig;
        setDraftConfig(cfg);
        setTablesText(cfg.tables.join(', '));
        setTablesError(null);
        setHasUnsavedEdits(true);
        showNotice('success', `Imported ${file.name}. Review and export or preview.`);
      }
    } catch {
      showNotice('error', `Could not read ${file.name} — make sure it is valid JSON.`);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 pb-16" dir="ltr">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBackToMenu}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-sm font-bold text-stone-800 hover:bg-stone-50"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Menu</span>
              </button>
              <button
                type="button"
                onClick={onOpenQrPrint}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-sm font-bold text-stone-700 hover:bg-stone-50"
              >
                <QrCode className="h-4 w-4" />
                <span className="hidden sm:inline">QR Cards</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSupabaseConfigured && (
                <button
                  type="button"
                  disabled={savingLive || !authEmail}
                  onClick={handleSaveLiveToSupabase}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>{savingLive ? 'Saving...' : 'Save Live'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSavePreview}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand/30 bg-brand-light px-3.5 text-sm font-bold text-brand-dark hover:brightness-95"
              >
                <Eye className="h-4 w-4" />
                <span>Preview Locally</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('export')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-extrabold text-white shadow-sm hover:bg-brand-dark"
              >
                <Download className="h-4 w-4" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold text-stone-900">
                Menu Builder &amp; Admin (Export JSON)
              </h1>
              <p className="text-xs text-stone-600">
                No backend needed: edit items, deals, categories, or settings, then download{' '}
                <code className="font-semibold">menu.json</code> /{' '}
                <code className="font-semibold">config.json</code>.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              {isValid ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Valid ({draftMenu.items.length} items)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab('export')}
                  className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-red-800"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {validationErrors.length} error(s)
                </button>
              )}
              {isPreviewActive && (
                <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">
                  Local Preview On
                </span>
              )}
              {hasUnsavedEdits && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                  Unsaved Draft
                </span>
              )}
            </div>
          </div>

          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Admin sections">
            {(
              [
                { id: 'items', label: `Items & Deals (${draftMenu.items.length})` },
                { id: 'categories', label: `Categories (${draftMenu.categories.length})` },
                { id: 'settings', label: 'Settings' },
                { id: 'export', label: 'Export / Import' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[40px] shrink-0 rounded-xl px-4 text-sm font-bold transition ${
                  tab === t.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 px-4 pt-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
          <span>
            <strong>Important:</strong> Edits stay inside this browser until you download{' '}
            <code>menu.json</code> / <code>config.json</code>, replace them in{' '}
            <code>src/data/</code>, and redeploy your site so all customers see the updates.
          </span>
        </div>

        {isSupabaseConfigured && !authEmail && (
          <form
            onSubmit={handleSupabaseSignIn}
            className="flex flex-wrap items-end gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
          >
            <div className="w-full text-xs font-bold text-emerald-950">
              Sign in with your Supabase Admin account to click <strong>Save Live</strong> (updates
              every customer&rsquo;s phone immediately):
            </div>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="Admin email"
              className="min-h-[42px] flex-1 min-w-[180px] rounded-xl border border-emerald-300 bg-white px-3 text-sm text-stone-900"
            />
            <input
              type="password"
              required
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Password"
              className="min-h-[42px] flex-1 min-w-[160px] rounded-xl border border-emerald-300 bg-white px-3 text-sm text-stone-900"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="min-h-[42px] rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {authBusy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {isSupabaseConfigured && authEmail && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-950">
            <span>
              Connected to Supabase as <strong>{authEmail}</strong> — click <strong>Save Live</strong>{' '}
              in the top bar to publish instantly.
            </span>
            <button
              type="button"
              onClick={handleSupabaseSignOut}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-bold ${
              notice.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ITEMS TAB */}
        {tab === 'items' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Filter items..."
                    className="min-h-[42px] w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-3 text-sm text-stone-900 focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-800 focus:border-brand focus:bg-white focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {draftMenu.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddDealPreset}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-bold text-amber-900 hover:bg-amber-100"
                >
                  <Tag className="h-4 w-4" />
                  <span>+ Add Deal</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddNewItem}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Item</span>
                </button>
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white py-12 text-center text-sm text-stone-600">
                No items match your filter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredItems.map((item) => {
                  const cat = categoryNameMap.get(item.categoryId);
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-3 rounded-2xl border bg-white p-3.5 shadow-sm sm:flex-row sm:items-center ${
                        item.soldOut ? 'border-stone-300 bg-stone-50/70' : 'border-stone-200'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <img
                          src={item.image || '/images/placeholder.svg'}
                          alt={item.name.en}
                          onError={(e) => {
                            e.currentTarget.src = '/images/placeholder.svg';
                          }}
                          className="h-16 w-16 shrink-0 rounded-xl border border-stone-200 bg-stone-50 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate text-sm font-extrabold text-stone-900">
                              {item.name.en || '(Untitled)'}
                            </h3>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-600">
                              {cat?.name.en ?? item.categoryId}
                            </span>
                            {item.sizes.length > 0 && (
                              <span className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                                {item.sizes.length} sizes
                              </span>
                            )}
                            {item.addOns.length > 0 && (
                              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-600">
                                {item.addOns.length} add-ons
                              </span>
                            )}
                          </div>
                          <p className="font-urdu truncate text-xs text-stone-600" dir="rtl">
                            {item.name.ur}
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-stone-900">
                            {draftConfig.currency} {item.price.toLocaleString()}
                            <span className="ms-2 text-[11px] font-normal text-stone-400">
                              #{item.id}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleItemFlag(item.id, 'popular')}
                          title="Toggle Popular badge"
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                            item.popular
                              ? 'border-amber-300 bg-amber-100 text-amber-900'
                              : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Popular</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleItemFlag(item.id, 'spicy')}
                          title="Toggle Spicy badge"
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                            item.spicy
                              ? 'border-red-300 bg-red-100 text-red-900'
                              : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50'
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>Spicy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleItemFlag(item.id, 'soldOut')}
                          title="Toggle Sold Out"
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-bold ${
                            item.soldOut
                              ? 'border-stone-700 bg-stone-800 text-white'
                              : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>{item.soldOut ? 'Sold Out' : 'Available'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingItem({ item: cloneValue(item), isNew: false })}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-bold text-stone-800 hover:bg-stone-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateItem(item)}
                          title="Duplicate item"
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          title="Delete item"
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* CATEGORIES TAB */}
        {tab === 'categories' && (
          <section className="space-y-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-stone-900">Quick-Add Category</h2>
                  <p className="text-xs text-stone-600">
                    One click adds a category with English &amp; Urdu names ready.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCategory({
                      category: createEmptyCategory(draftMenu.categories.map((c) => c.id)),
                      isNew: true,
                    })
                  }
                  className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>Custom Category</span>
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORY_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleQuickAddCategoryPreset(preset)}
                    className="min-h-[38px] rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-800 hover:border-brand hover:bg-brand-light hover:text-brand-dark"
                  >
                    + {preset.en} ({preset.ur})
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {draftMenu.categories.map((cat, idx) => {
                const count = itemCountByCat.get(cat.id) ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-stone-900">{cat.name.en}</h3>
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                          {count} item{count === 1 ? '' : 's'}
                        </span>
                      </div>
                      <p className="font-urdu text-sm text-stone-700" dir="rtl">
                        {cat.name.ur}
                      </p>
                      <p className="text-xs text-stone-400">id: {cat.id}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveCategory(idx, -1)}
                        title="Move up"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draftMenu.categories.length - 1}
                        onClick={() => handleMoveCategory(idx, 1)}
                        title="Move down"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCategory({ category: cloneValue(cat), isNew: false })
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 text-xs font-bold text-stone-800 hover:bg-stone-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-extrabold text-stone-900">
              Restaurant Settings (config.json)
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Restaurant Name (English)">
                <input
                  type="text"
                  value={draftConfig.restaurantName.en}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      restaurantName: { ...p.restaurantName, en: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Restaurant Name (Urdu)">
                <input
                  type="text"
                  dir="rtl"
                  value={draftConfig.restaurantName.ur}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      restaurantName: { ...p.restaurantName, ur: e.target.value },
                    }))
                  }
                  className={`${inputClass} font-urdu`}
                />
              </Field>

              <Field label="Tagline (English)">
                <input
                  type="text"
                  value={draftConfig.tagline.en}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      tagline: { ...p.tagline, en: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Tagline (Urdu)">
                <input
                  type="text"
                  dir="rtl"
                  value={draftConfig.tagline.ur}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      tagline: { ...p.tagline, ur: e.target.value },
                    }))
                  }
                  className={`${inputClass} font-urdu`}
                />
              </Field>

              <Field label="WhatsApp Number (digits only, e.g. 923469794657)">
                <input
                  type="text"
                  inputMode="numeric"
                  value={draftConfig.whatsappNumber}
                  onChange={(e) =>
                    mutateConfig((p) => ({ ...p, whatsappNumber: e.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Logo Path">
                <input
                  type="text"
                  value={draftConfig.logo}
                  onChange={(e) => mutateConfig((p) => ({ ...p, logo: e.target.value }))}
                  placeholder="/images/logo.webp"
                  className={inputClass}
                />
              </Field>

              <Field label="Opening Hours (English)">
                <input
                  type="text"
                  value={draftConfig.openingHours.en}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      openingHours: { ...p.openingHours, en: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Opening Hours (Urdu)">
                <input
                  type="text"
                  dir="rtl"
                  value={draftConfig.openingHours.ur}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      openingHours: { ...p.openingHours, ur: e.target.value },
                    }))
                  }
                  className={`${inputClass} font-urdu`}
                />
              </Field>

              <Field label="Closed Message (English)">
                <textarea
                  rows={2}
                  value={draftConfig.closedMessage.en}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      closedMessage: { ...p.closedMessage, en: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Closed Message (Urdu)">
                <textarea
                  rows={2}
                  dir="rtl"
                  value={draftConfig.closedMessage.ur}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      closedMessage: { ...p.closedMessage, ur: e.target.value },
                    }))
                  }
                  className={`${inputClass} font-urdu`}
                />
              </Field>

              <Field label="Table Numbers (comma separated)">
                <input
                  type="text"
                  value={tablesText}
                  onChange={(e) => handleTablesChange(e.target.value)}
                  placeholder="1, 2, 3, 4, 5, 6"
                  className={inputClass}
                />
                {tablesError && <p className="mt-1 text-xs font-semibold text-red-600">{tablesError}</p>}
              </Field>

              <Field label="Live Website URL (for QR printing)">
                <input
                  type="url"
                  value={draftConfig.liveUrl}
                  onChange={(e) => mutateConfig((p) => ({ ...p, liveUrl: e.target.value }))}
                  placeholder="https://my-restaurant.pages.dev"
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Currency">
                  <input
                    type="text"
                    value={draftConfig.currency}
                    onChange={(e) => mutateConfig((p) => ({ ...p, currency: e.target.value }))}
                    className={inputClass}
                  />
                </Field>
                <Field label="Service Charge %">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step="0.5"
                    value={draftConfig.serviceChargePercent}
                    onChange={(e) =>
                      mutateConfig((p) => ({
                        ...p,
                        serviceChargePercent: Number(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Theme Color">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        /^#[0-9a-fA-F]{6}$/.test(draftConfig.themeColor)
                          ? draftConfig.themeColor
                          : '#C2410C'
                      }
                      onChange={(e) =>
                        mutateConfig((p) => ({ ...p, themeColor: e.target.value.toUpperCase() }))
                      }
                      className="h-[42px] w-12 shrink-0 cursor-pointer rounded-lg border border-stone-300 bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={draftConfig.themeColor}
                      onChange={(e) =>
                        mutateConfig((p) => ({ ...p, themeColor: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                </Field>
                <Field label="Default Language">
                  <select
                    value={draftConfig.defaultLanguage}
                    onChange={(e) =>
                      mutateConfig((p) => ({
                        ...p,
                        defaultLanguage: e.target.value as 'en' | 'ur',
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="en">English (en)</option>
                    <option value="ur">Urdu (ur)</option>
                  </select>
                </Field>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-stone-200 pt-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-bold text-stone-800">
                <input
                  type="checkbox"
                  checked={draftConfig.isOpen}
                  onChange={(e) => mutateConfig((p) => ({ ...p, isOpen: e.target.checked }))}
                  className="h-4 w-4 accent-emerald-600"
                />
                Restaurant is Open
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-bold text-stone-800">
                <input
                  type="checkbox"
                  checked={draftConfig.isSampleMenu}
                  onChange={(e) =>
                    mutateConfig((p) => ({ ...p, isSampleMenu: e.target.checked }))
                  }
                  className="h-4 w-4 accent-amber-600"
                />
                Show &ldquo;Sample Menu&rdquo; Banner
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-4 sm:grid-cols-3">
              <Field label="Max Qty per Item">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={draftConfig.limits.maxItemQuantity}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      limits: { ...p.limits, maxItemQuantity: Number(e.target.value) },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Max Cart Items">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={draftConfig.limits.maxCartItems}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      limits: { ...p.limits, maxCartItems: Number(e.target.value) },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Max Note Length">
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draftConfig.limits.maxNoteLength}
                  onChange={(e) =>
                    mutateConfig((p) => ({
                      ...p,
                      limits: { ...p.limits, maxNoteLength: Number(e.target.value) },
                    }))
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </section>
        )}

        {/* EXPORT / IMPORT TAB */}
        {tab === 'export' && (
          <section className="space-y-4">
            {!isValid ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
                <div className="flex items-center gap-2 font-extrabold">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Fix {validationErrors.length} validation error(s) before exporting</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Both config.json and menu.json are valid and ready to download ({draftMenu.categories.length}{' '}
                  categories, {draftMenu.items.length} items).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-stone-900">menu.json</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Contains all categories, fast food, tea, deals, sizes, add-ons &amp; sold-out flags.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!isValid}
                    onClick={handleDownloadMenu}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-stone-300"
                  >
                    <Download className="h-4 w-4" />
                    Download menu.json
                  </button>
                  <button
                    type="button"
                    disabled={!isValid}
                    onClick={() => handleCopyJson('menu')}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-sm font-bold text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copiedKey === 'menu' ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => menuFileRef.current?.click()}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <Upload className="h-4 w-4" />
                    Import
                  </button>
                  <input
                    ref={menuFileRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => handleImportFile('menu', e)}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-stone-900">config.json</h3>
                <p className="mt-1 text-xs text-stone-600">
                  Contains restaurant name, WhatsApp number, tables, hours, service charge &amp; theme.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!isValid}
                    onClick={handleDownloadConfig}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 text-sm font-bold text-white hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300"
                  >
                    <Download className="h-4 w-4" />
                    Download config.json
                  </button>
                  <button
                    type="button"
                    disabled={!isValid}
                    onClick={() => handleCopyJson('config')}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-sm font-bold text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copiedKey === 'config' ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => configFileRef.current?.click()}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-sm font-bold text-stone-700 hover:bg-stone-100"
                  >
                    <Upload className="h-4 w-4" />
                    Import
                  </button>
                  <input
                    ref={configFileRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => handleImportFile('config', e)}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-extrabold text-stone-900">
                How to Publish Your Updates to All Customers
              </h3>
              <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm text-stone-700">
                <li>
                  Click <strong>Download menu.json</strong> (and <strong>config.json</strong> if you
                  changed settings).
                </li>
                <li>
                  Replace the files in <code>src/data/menu.json</code> and{' '}
                  <code>src/data/config.json</code> inside your project folder. (Put any new food
                  photos in <code>public/images/</code>.)
                </li>
                <li>
                  Run <code>npm.cmd run validate</code> (or <code>npm run validate</code>) to double
                  check, then push/redeploy to Cloudflare Pages. Customers get the update
                  automatically — <strong>no QR code reprint needed</strong>.
                </li>
              </ol>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  disabled={!isValid}
                  onClick={handleSavePreview}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand/30 bg-brand-light px-4 text-sm font-bold text-brand-dark disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  Save &amp; Preview on This Browser
                </button>
                <button
                  type="button"
                  onClick={handleResetToBundled}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 text-sm font-bold text-red-700 hover:bg-red-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset to Bundled Files
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {editingItem && (
        <ItemEditorModal
          initialItem={editingItem.item}
          isNew={editingItem.isNew}
          categories={draftMenu.categories}
          existingItemIds={draftMenu.items.map((i) => i.id)}
          currency={draftConfig.currency}
          onClose={() => setEditingItem(null)}
          onSave={(updated) => handleSaveItemEditor(updated, editingItem.isNew)}
        />
      )}

      {editingCategory && (
        <CategoryEditorModal
          initialCategory={editingCategory.category}
          isNew={editingCategory.isNew}
          existingIds={draftMenu.categories.map((c) => c.id)}
          onClose={() => setEditingCategory(null)}
          onSave={(updated) => handleSaveCategoryEditor(updated, editingCategory.isNew)}
        />
      )}
    </div>
  );
}

const inputClass =
  'min-h-[42px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-stone-700">{label}</span>
      {children}
    </label>
  );
}

function ItemEditorModal({
  initialItem,
  isNew,
  categories,
  existingItemIds,
  currency,
  onClose,
  onSave,
}: {
  initialItem: MenuItem;
  isNew: boolean;
  categories: MenuCategory[];
  existingItemIds: string[];
  currency: string;
  onClose: () => void;
  onSave: (item: MenuItem) => void;
}) {
  const [item, setItem] = useState<MenuItem>(() => cloneValue(initialItem));
  const [idTouched, setIdTouched] = useState(!isNew);

  const otherIds = useMemo(
    () => existingItemIds.filter((id) => (isNew ? true : id !== initialItem.id)),
    [existingItemIds, initialItem.id, isNew]
  );

  const updateNameEn = (val: string) => {
    setItem((prev) => ({
      ...prev,
      name: { ...prev.name, en: val },
      id: !idTouched && isNew ? slugifyId(val, otherIds, 'item') : prev.id,
    }));
  };

  const addSize = () => {
    const newSize: MenuSize = {
      id: slugifyId(
        'size',
        item.sizes.map((s) => s.id),
        'size'
      ),
      name: { en: '', ur: '' },
      price: item.price || 0,
    };
    setItem((prev) => ({ ...prev, sizes: [...prev.sizes, newSize] }));
  };

  const updateSize = (idx: number, patch: Partial<MenuSize>) => {
    setItem((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const removeSize = (idx: number) => {
    setItem((prev) => ({ ...prev, sizes: prev.sizes.filter((_, i) => i !== idx) }));
  };

  const addAddOn = () => {
    const newAddOn: MenuAddOn = {
      id: slugifyId(
        'addon',
        item.addOns.map((a) => a.id),
        'addon'
      ),
      name: { en: '', ur: '' },
      price: 50,
    };
    setItem((prev) => ({ ...prev, addOns: [...prev.addOns, newAddOn] }));
  };

  const updateAddOn = (idx: number, patch: Partial<MenuAddOn>) => {
    setItem((prev) => ({
      ...prev,
      addOns: prev.addOns.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));
  };

  const removeAddOn = (idx: number) => {
    setItem((prev) => ({ ...prev, addOns: prev.addOns.filter((_, i) => i !== idx) }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-lg font-extrabold text-stone-900">
            {isNew ? 'Add Menu Item' : `Edit: ${initialItem.name.en}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Category">
              <select
                value={item.categoryId}
                onChange={(e) => setItem((p) => ({ ...p, categoryId: e.target.value }))}
                className={inputClass}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name.en} ({cat.name.ur})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Base Price (${currency})`}>
              <input
                type="number"
                min={0}
                value={item.price}
                onChange={(e) => setItem((p) => ({ ...p, price: Number(e.target.value) }))}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Name (English) *">
              <input
                type="text"
                value={item.name.en}
                onChange={(e) => updateNameEn(e.target.value)}
                placeholder="e.g., Zinger Burger Deal"
                className={inputClass}
              />
            </Field>
            <Field label="Name (Urdu) *">
              <input
                type="text"
                dir="rtl"
                value={item.name.ur}
                onChange={(e) => setItem((p) => ({ ...p, name: { ...p.name, ur: e.target.value } }))}
                placeholder="مثال: زنگر برگر ڈیل"
                className={`${inputClass} font-urdu`}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Description (English) *">
              <textarea
                rows={2}
                value={item.description.en}
                onChange={(e) =>
                  setItem((p) => ({ ...p, description: { ...p.description, en: e.target.value } }))
                }
                placeholder="Short description of ingredients or deal contents."
                className={inputClass}
              />
            </Field>
            <Field label="Description (Urdu) *">
              <textarea
                rows={2}
                dir="rtl"
                value={item.description.ur}
                onChange={(e) =>
                  setItem((p) => ({ ...p, description: { ...p.description, ur: e.target.value } }))
                }
                placeholder="اجزاء یا ڈیل کی مختصر تفصیل۔"
                className={`${inputClass} font-urdu`}
              />
            </Field>
          </div>

          <Field label="Unique Item ID">
            <input
              type="text"
              value={item.id}
              onChange={(e) => {
                setIdTouched(true);
                setItem((p) => ({ ...p, id: e.target.value }));
              }}
              placeholder="zinger-burger-deal"
              className={inputClass}
            />
          </Field>

          <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50 p-3">
            <div className="flex items-center gap-3">
              <img
                src={item.image || '/images/placeholder.svg'}
                alt="preview"
                onError={(e) => {
                  e.currentTarget.src = '/images/placeholder.svg';
                }}
                className="h-14 w-14 shrink-0 rounded-xl border border-stone-200 bg-white object-cover"
              />
              <div className="flex-1">
                <Field label="Image Path (put custom .webp photos in public/images/)">
                  <input
                    type="text"
                    value={item.image}
                    onChange={(e) => setItem((p) => ({ ...p, image: e.target.value }))}
                    placeholder="/images/my-dish.webp"
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_IMAGES.map((img) => (
                <button
                  key={img.path}
                  type="button"
                  onClick={() => setItem((p) => ({ ...p, image: img.path }))}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                    item.image === img.path
                      ? 'border-brand bg-brand-light text-brand-dark'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {img.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={item.popular}
                onChange={(e) => setItem((p) => ({ ...p, popular: e.target.checked }))}
                className="h-4 w-4 accent-amber-500"
              />
              Popular
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={item.spicy}
                onChange={(e) => setItem((p) => ({ ...p, spicy: e.target.checked }))}
                className="h-4 w-4 accent-red-500"
              />
              Spicy
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={item.soldOut}
                onChange={(e) => setItem((p) => ({ ...p, soldOut: e.target.checked }))}
                className="h-4 w-4 accent-stone-800"
              />
              Sold Out
            </label>
          </div>

          {/* SIZES */}
          <div className="space-y-2 rounded-2xl border border-stone-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-stone-800">
                Sizes (optional, e.g. Regular / Large, Half / Full)
              </span>
              <button
                type="button"
                onClick={addSize}
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Size
              </button>
            </div>
            {item.sizes.map((sz, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl bg-stone-50 p-2.5 sm:grid-cols-[1fr_1fr_90px_36px]"
              >
                <input
                  type="text"
                  value={sz.name.en}
                  onChange={(e) => {
                    const en = e.target.value;
                    const otherSizeIds = item.sizes
                      .filter((_, i) => i !== idx)
                      .map((s) => s.id);
                    updateSize(idx, {
                      id: slugifyId(en, otherSizeIds, sz.id || 'size'),
                      name: { ...sz.name, en },
                    });
                  }}
                  placeholder="English (e.g., Large)"
                  className={inputClass}
                />
                <input
                  type="text"
                  dir="rtl"
                  value={sz.name.ur}
                  onChange={(e) => updateSize(idx, { name: { ...sz.name, ur: e.target.value } })}
                  placeholder="اردو (مثلاً لارج)"
                  className={`${inputClass} font-urdu`}
                />
                <input
                  type="number"
                  min={0}
                  value={sz.price}
                  onChange={(e) => updateSize(idx, { price: Number(e.target.value) })}
                  placeholder="Price"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeSize(idx)}
                  aria-label="Remove size"
                  className="flex h-[42px] items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* ADD-ONS */}
          <div className="space-y-2 rounded-2xl border border-stone-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-stone-800">
                Add-ons (optional, e.g. Extra Cheese, Elaichi)
              </span>
              <button
                type="button"
                onClick={addAddOn}
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Add-on
              </button>
            </div>
            {item.addOns.map((ao, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl bg-stone-50 p-2.5 sm:grid-cols-[1fr_1fr_90px_36px]"
              >
                <input
                  type="text"
                  value={ao.name.en}
                  onChange={(e) => {
                    const en = e.target.value;
                    const otherIdsAo = item.addOns
                      .filter((_, i) => i !== idx)
                      .map((a) => a.id);
                    updateAddOn(idx, {
                      id: slugifyId(en, otherIdsAo, ao.id || 'addon'),
                      name: { ...ao.name, en },
                    });
                  }}
                  placeholder="English (e.g., Cheese Slice)"
                  className={inputClass}
                />
                <input
                  type="text"
                  dir="rtl"
                  value={ao.name.ur}
                  onChange={(e) => updateAddOn(idx, { name: { ...ao.name, ur: e.target.value } })}
                  placeholder="اردو (مثلاً چیز سلائس)"
                  className={`${inputClass} font-urdu`}
                />
                <input
                  type="number"
                  min={0}
                  value={ao.price}
                  onChange={(e) => updateAddOn(idx, { price: Number(e.target.value) })}
                  placeholder="Price"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeAddOn(idx)}
                  aria-label="Remove add-on"
                  className="flex h-[42px] items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(item)}
            className="min-h-[44px] rounded-xl bg-brand px-5 text-sm font-extrabold text-white hover:bg-brand-dark"
          >
            {isNew ? 'Add to Menu' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CategoryEditorModal({
  initialCategory,
  isNew,
  existingIds,
  onClose,
  onSave,
}: {
  initialCategory: MenuCategory;
  isNew: boolean;
  existingIds: string[];
  onClose: () => void;
  onSave: (category: MenuCategory) => void;
}) {
  const [cat, setCat] = useState<MenuCategory>(() => cloneValue(initialCategory));
  const [idTouched, setIdTouched] = useState(!isNew);

  const otherIds = useMemo(
    () => existingIds.filter((id) => (isNew ? true : id !== initialCategory.id)),
    [existingIds, initialCategory.id, isNew]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-lg font-extrabold text-stone-900">
            {isNew ? 'Add Category' : 'Edit Category'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <Field label="Category Name (English) *">
            <input
              type="text"
              value={cat.name.en}
              onChange={(e) => {
                const en = e.target.value;
                setCat((prev) => ({
                  ...prev,
                  name: { ...prev.name, en },
                  id: !idTouched && isNew ? slugifyId(en, otherIds, 'category') : prev.id,
                }));
              }}
              placeholder="e.g., Deals & Combos"
              className={inputClass}
            />
          </Field>
          <Field label="Category Name (Urdu) *">
            <input
              type="text"
              dir="rtl"
              value={cat.name.ur}
              onChange={(e) => setCat((p) => ({ ...p, name: { ...p.name, ur: e.target.value } }))}
              placeholder="مثال: ڈیلز اور کومبوز"
              className={`${inputClass} font-urdu`}
            />
          </Field>
          <Field label="Category ID">
            <input
              type="text"
              value={cat.id}
              onChange={(e) => {
                setIdTouched(true);
                setCat((p) => ({ ...p, id: e.target.value }));
              }}
              placeholder="deals"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-200 bg-stone-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(cat)}
            className="min-h-[42px] rounded-xl bg-brand px-5 text-sm font-extrabold text-white"
          >
            {isNew ? 'Add Category' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
