import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Globe,
  Loader2,
  MapPin,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { ExpenseRecord, formatCOP, MonthDataset } from '../data/budgetData';
import {
  CommercialEstablishment,
  ESTABLISHMENT_CATEGORIES,
  ESTABLISHMENT_CAT_TO_EXPENSE,
  EstablishmentCategory,
  EstablishmentType,
  getStoredCustomEstablishments,
  INITIAL_ESTABLISHMENTS,
  saveCustomEstablishmentToLocal,
  searchOpenStreetMapPlaces,
} from '../data/establishmentsData';

interface EstablishmentSummary {
  name: string;
  count: number;
  totalSpent: number;
  lastDate: string;
  categories: Set<string>;
  records: ExpenseRecord[];
}

interface EstablishmentsModalProps {
  dataset: MonthDataset;
  records: ExpenseRecord[];
  onClose: () => void;
  onSelectEstablishmentForExpense: (establishmentName: string) => void;
}

type TabType = 'my_establishments' | 'directory' | 'add_new';
type RegionFilter = 'all' | 'colombia' | 'international';

export function EstablishmentsModal({
  dataset,
  records,
  onClose,
  onSelectEstablishmentForExpense,
}: EstablishmentsModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('my_establishments');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('colombia');
  const [expandedEstablishment, setExpandedEstablishment] = useState<string | null>(null);

  // Custom establishments state
  const [customList, setCustomList] = useState<CommercialEstablishment[]>(() =>
    getStoredCustomEstablishments()
  );

  // New establishment form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<EstablishmentCategory>('Supermercados');
  const [newCountry, setNewCountry] = useState('Colombia');
  const [newCity, setNewCity] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newType, setNewType] = useState<EstablishmentType>('independent');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdSuccess, setCreatedSuccess] = useState<string | null>(null);

  // Live OSM search state
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [onlineResults, setOnlineResults] = useState<CommercialEstablishment[]>([]);
  const [onlineSearchedQuery, setOnlineSearchedQuery] = useState('');

  // 1. Calculate user's visited establishments
  const visitedEstablishments = useMemo(() => {
    const map = new Map<string, EstablishmentSummary>();

    for (const record of records) {
      if (record.type !== 'expense') continue;
      const rawName = record.establishment?.trim() || record.description.trim() || 'Establecimiento general';
      const key = rawName.toLowerCase();

      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: rawName,
          count: 0,
          totalSpent: 0,
          lastDate: record.fullDateLabel,
          categories: new Set(),
          records: [],
        };
        map.set(key, entry);
      }

      entry.count += 1;
      entry.totalSpent += record.amount;
      entry.categories.add(String(record.category));
      entry.lastDate = record.fullDateLabel;
      entry.records.push(record);
    }

    const list = Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
    const normalized = searchQuery.trim().toLowerCase();

    if (!normalized) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(normalized) ||
        Array.from(item.categories).some((cat) => cat.toLowerCase().includes(normalized))
    );
  }, [records, searchQuery]);

  const totalVisitedSpent = useMemo(
    () => visitedEstablishments.reduce((sum, item) => sum + item.totalSpent, 0),
    [visitedEstablishments]
  );

  const totalPurchases = useMemo(
    () => visitedEstablishments.reduce((sum, item) => sum + item.count, 0),
    [visitedEstablishments]
  );

  // 2. Combine initial catalogue + user custom establishments
  const fullDirectory = useMemo(() => {
    const combined = [...customList, ...INITIAL_ESTABLISHMENTS];
    const uniqueMap = new Map<string, CommercialEstablishment>();
    for (const est of combined) {
      const key = est.name.trim().toLowerCase();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, est);
      }
    }
    return Array.from(uniqueMap.values());
  }, [customList]);

  // 3. Filtered directory results
  const filteredDirectory = useMemo(() => {
    let list = fullDirectory;

    if (regionFilter === 'colombia') {
      list = list.filter((e) => e.isColombian);
    } else if (regionFilter === 'international') {
      list = list.filter((e) => !e.isColombian);
    }

    if (selectedCategoryFilter !== 'all') {
      list = list.filter((e) => e.category === selectedCategoryFilter);
    }

    const query = searchQuery.trim().toLowerCase();
    if (!query) return list;

    return list.filter((item) => {
      const nameMatch = item.name.toLowerCase().includes(query);
      const catMatch = item.category.toLowerCase().includes(query);
      const cityMatch = item.city?.toLowerCase().includes(query);
      const countryMatch = item.country.toLowerCase().includes(query);
      const tagsMatch = item.tags?.some((t) => t.toLowerCase().includes(query));
      return nameMatch || catMatch || cityMatch || countryMatch || tagsMatch;
    });
  }, [fullDirectory, regionFilter, selectedCategoryFilter, searchQuery]);

  // Trigger online OpenStreetMap search
  async function handleSearchOnline() {
    if (!searchQuery.trim() || searchQuery.trim().length < 3) return;
    setIsSearchingOnline(true);
    setOnlineSearchedQuery(searchQuery.trim());
    try {
      const countryHint = regionFilter === 'international' ? 'Mundial' : 'Colombia';
      const results = await searchOpenStreetMapPlaces(searchQuery, countryHint);
      setOnlineResults(results);
    } catch {
      setOnlineResults([]);
    } finally {
      setIsSearchingOnline(false);
    }
  }

  // Handle adding custom establishment
  function handleCreateEstablishment(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Por favor ingresa el nombre comercial del negocio.');
      return;
    }

    const newEst: CommercialEstablishment = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      category: newCategory,
      suggestedExpenseCategory: ESTABLISHMENT_CAT_TO_EXPENSE[newCategory] || 'Alimentación',
      country: newCountry.trim() || 'Colombia',
      city: newCity.trim() || undefined,
      address: newAddress.trim() || undefined,
      type: newType,
      isColombian: newCountry.trim().toLowerCase().includes('colombia'),
      isCustom: true,
      tags: [newName.trim().toLowerCase(), newCategory.toLowerCase()],
    };

    const updated = saveCustomEstablishmentToLocal(newEst);
    setCustomList(updated);
    setCreatedSuccess(`Establecimiento "${newEst.name}" guardado exitosamente.`);
    setFormError(null);

    // Reset inputs
    setNewName('');
    setNewCity('');
    setNewAddress('');

    setTimeout(() => {
      setCreatedSuccess(null);
      setActiveTab('directory');
    }, 1500);
  }

  function getTypeLabel(type: EstablishmentType): string {
    switch (type) {
      case 'chain':
        return 'Cadena comercial';
      case 'branch':
        return 'Sucursal';
      case 'independent':
        return 'Comercio local';
      case 'online':
        return 'Tienda online';
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="establecimientos-modal-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-colors"
      >
        {/* Header con tabs */}
        <div className="px-6 py-5 border-b border-[#E8EBE9] dark:border-[#263D33]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#111C18]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E5F5EC] dark:bg-[#182620] text-[#176B4D] dark:text-[#A8E6C3] border border-[#A8E6C3]/50 dark:border-[#263D33] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="establecimientos-modal-heading"
                className="text-lg sm:text-xl font-bold text-[#17231D] dark:text-white tracking-tight"
              >
                Directorio y Mis Establecimientos
              </h2>
              <p className="text-xs text-[#69756E] dark:text-[#E8EBE9]/70">
                Directorio comercial de Colombia y el mundo vinculado a tus gastos en SAVO
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setActiveTab('add_new')}
              className="px-3.5 py-1.5 rounded-xl bg-[#064E38] hover:bg-[#043E2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#A8E6C3]" />
              <span>Nuevo establecimiento</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="p-2 rounded-xl text-[#69756E] hover:text-[#17231D] dark:hover:text-white hover:bg-[#F5F6F5] dark:hover:bg-[#182620] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs de navegación */}
        <div className="flex items-center gap-1 px-6 border-b border-[#E8EBE9] dark:border-[#263D33]/60 bg-[#F5F6F5] dark:bg-[#0D1713] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('my_establishments')}
            className={`px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'my_establishments'
                ? 'border-[#176B4D] text-[#176B4D] dark:text-[#A8E6C3] dark:border-[#A8E6C3]'
                : 'border-transparent text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D] dark:hover:text-white'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Mis establecimientos</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#E5F5EC] dark:bg-[#182620] text-[#064E38] dark:text-[#A8E6C3]">
              {visitedEstablishments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'directory'
                ? 'border-[#176B4D] text-[#176B4D] dark:text-[#A8E6C3] dark:border-[#A8E6C3]'
                : 'border-transparent text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D] dark:hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Directorio Colombia y Mundo</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#E8EBE9] dark:bg-[#182620] text-[#17231D] dark:text-white">
              {fullDirectory.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('add_new')}
            className={`px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
              activeTab === 'add_new'
                ? 'border-[#176B4D] text-[#176B4D] dark:text-[#A8E6C3] dark:border-[#A8E6C3]'
                : 'border-transparent text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D] dark:hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Agregar negocio</span>
          </button>
        </div>

        {/* Buscador y filtros rápidos */}
        {activeTab !== 'add_new' && (
          <div className="px-6 py-3.5 border-b border-[#E8EBE9] dark:border-[#263D33]/60 bg-white dark:bg-[#111C18] space-y-3 shrink-0">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#69756E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'my_establishments'
                      ? 'Buscar en mis comercios visitados...'
                      : 'Buscar por nombre, ciudad, cadena (ej. D1, Éxito, Zara, Amazon)...'
                  }
                  aria-label="Buscar establecimientos"
                  className="w-full pl-9 pr-24 py-2 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white placeholder:text-[#69756E] focus:outline-none focus:ring-2 focus:border-[#176B4D] focus:ring-[#176B4D]/20"
                />
                {activeTab === 'directory' && searchQuery.trim().length >= 3 && (
                  <button
                    type="button"
                    onClick={handleSearchOnline}
                    disabled={isSearchingOnline}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#064E38] hover:bg-[#043E2C] text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isSearchingOnline ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#A8E6C3]" />
                    )}
                    <span>Buscar en OSM</span>
                  </button>
                )}
              </div>

              {activeTab === 'directory' && (
                <div className="flex items-center gap-1.5 bg-[#F5F6F5] dark:bg-[#0D1713] p-1 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] shrink-0 text-xs">
                  <button
                    type="button"
                    onClick={() => setRegionFilter('colombia')}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      regionFilter === 'colombia'
                        ? 'bg-[#064E38] text-white shadow-xs'
                        : 'text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D]'
                    }`}
                  >
                    🇨🇴 Colombia
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegionFilter('international')}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      regionFilter === 'international'
                        ? 'bg-[#064E38] text-white shadow-xs'
                        : 'text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D]'
                    }`}
                  >
                    🌎 Internacional
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegionFilter('all')}
                    className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                      regionFilter === 'all'
                        ? 'bg-[#064E38] text-white shadow-xs'
                        : 'text-[#69756E] dark:text-[#E8EBE9]/70 hover:text-[#17231D]'
                    }`}
                  >
                    Todos
                  </button>
                </div>
              )}
            </div>

            {/* Categorías en chips horizontales (para directorio) */}
            {activeTab === 'directory' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategoryFilter === 'all'
                      ? 'bg-[#176B4D] text-white'
                      : 'bg-[#F5F6F5] dark:bg-[#182620] text-[#69756E] dark:text-[#E8EBE9]/70 hover:bg-[#E8EBE9]'
                  }`}
                >
                  Todas las categorías
                </button>
                {ESTABLISHMENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategoryFilter === cat
                        ? 'bg-[#176B4D] text-white'
                        : 'bg-[#F5F6F5] dark:bg-[#182620] text-[#69756E] dark:text-[#E8EBE9]/70 hover:bg-[#E8EBE9]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contenido principal con scroll */}
        <div className="px-6 py-5 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: MIS ESTABLECIMIENTOS VISITADOS */}
          {activeTab === 'my_establishments' && (
            <div>
              {/* Resumen numérico */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                <div className="p-4 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5]/70 dark:bg-[#182620]">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3]">
                    Gasto total en comercios
                  </span>
                  <span className="font-display tabular-nums text-xl sm:text-2xl font-bold text-[#17231D] dark:text-white">
                    {formatCOP(totalVisitedSpent)}
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5]/70 dark:bg-[#182620]">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3]">
                    Comercios únicos
                  </span>
                  <span className="font-display tabular-nums text-xl sm:text-2xl font-bold text-[#17231D] dark:text-white">
                    {visitedEstablishments.length}
                  </span>
                </div>

                <div className="p-4 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5]/70 dark:bg-[#182620]">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#69756E] dark:text-[#A8E6C3]">
                    Compras registradas
                  </span>
                  <span className="font-display tabular-nums text-xl sm:text-2xl font-bold text-[#17231D] dark:text-white">
                    {totalPurchases}
                  </span>
                </div>
              </div>

              {visitedEstablishments.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center justify-center bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-8">
                  <div className="w-14 h-14 rounded-2xl bg-[#E5F5EC] dark:bg-[#182620] text-[#176B4D] dark:text-[#A8E6C3] flex items-center justify-center mb-3">
                    <Store className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#17231D] dark:text-white">
                    Aún no tienes establecimientos registrados en {dataset.label}
                  </h3>
                  <p className="mt-1 text-xs text-[#69756E] dark:text-[#E8EBE9]/70 max-w-sm">
                    Al registrar tus gastos y compras, cada tienda, supermercado o local aparecerá aquí con sus estadísticas.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className="mt-4 px-4 py-2 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Explorar catálogo de comercios</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {visitedEstablishments.map((item) => {
                    const isExpanded = expandedEstablishment === item.name;

                    return (
                      <li
                        key={item.name}
                        className="rounded-2xl border border-[#E8EBE9] dark:border-[#263D33] bg-white dark:bg-[#13201B] p-4.5 hover:border-[#176B4D]/40 transition-colors shadow-2xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-[#E5F5EC] dark:bg-[#182620] text-[#176B4D] dark:text-[#A8E6C3] flex items-center justify-center shrink-0 mt-0.5 font-display font-bold text-sm">
                              {item.name.slice(0, 2).toUpperCase()}
                            </div>

                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-[#17231D] dark:text-white tracking-tight truncate">
                                {item.name}
                              </h3>
                              <p className="mt-1 text-xs text-[#69756E] dark:text-[#E8EBE9]/70 flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="font-semibold text-[#17231D] dark:text-[#E8EBE9]">
                                  {item.count} {item.count === 1 ? 'compra' : 'compras'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Tag className="w-3 h-3 text-[#176B4D]" aria-hidden="true" />
                                  <span className="truncate">{Array.from(item.categories).join(', ')}</span>
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Calendar className="w-3 h-3 text-[#69756E]" aria-hidden="true" />
                                  <span>Última vez: {item.lastDate}</span>
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#E8EBE9] dark:border-[#263D33]/60">
                            <div className="sm:text-right">
                              <span className="block text-[11px] font-medium text-[#69756E] dark:text-[#E8EBE9]/70">
                                Total gastado
                              </span>
                              <span className="tabular-nums text-base font-bold text-[#064E38] dark:text-[#A8E6C3]">
                                {formatCOP(item.totalSpent)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setExpandedEstablishment(isExpanded ? null : item.name)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#E8EBE9] dark:border-[#263D33] text-xs font-semibold text-[#69756E] dark:text-[#E8EBE9] hover:bg-[#F5F6F5] cursor-pointer"
                            >
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onSelectEstablishmentForExpense(item.name);
                                onClose();
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#064E38] hover:bg-[#053F2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                              title={`Registrar nueva compra en ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5 text-[#A8E6C3]" aria-hidden="true" />
                              <span>Registrar compra</span>
                              <ArrowRight className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* Historial desplegable de transacciones en este comercio */}
                        {isExpanded && (
                          <div className="mt-4 pt-3 border-t border-[#E8EBE9] dark:border-[#263D33]/60">
                            <p className="text-xs font-bold text-[#17231D] dark:text-white mb-2">
                              Historial de gastos en {item.name}:
                            </p>
                            <div className="space-y-1.5">
                              {item.records.map((rec) => (
                                <div
                                  key={rec.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-[#F5F6F5] dark:bg-[#0D1713] text-xs"
                                >
                                  <div className="min-w-0 pr-2">
                                    <span className="font-semibold text-[#17231D] dark:text-white">
                                      {rec.description}
                                    </span>
                                    <span className="text-[#69756E] dark:text-[#E8EBE9]/70 ml-2">
                                      {rec.fullDateLabel}
                                    </span>
                                  </div>
                                  <span className="font-bold tabular-nums text-[#064E38] dark:text-[#A8E6C3] shrink-0">
                                    {formatCOP(rec.amount)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* TAB 2: DIRECTORIO GENERAL COLOMBIA Y MUNDO */}
          {activeTab === 'directory' && (
            <div>
              {/* Resultados online de OpenStreetMap si hubo búsqueda */}
              {onlineResults.length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-[#E5F5EC]/70 dark:bg-[#182620] border border-[#A8E6C3] dark:border-[#263D33]">
                  <div className="flex items-center gap-2 mb-3 text-xs font-bold text-[#064E38] dark:text-[#A8E6C3]">
                    <Sparkles className="w-4 h-4" />
                    <span>Resultados en vivo encontrados en OpenStreetMap para "{onlineSearchedQuery}":</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {onlineResults.map((place) => (
                      <div
                        key={place.id}
                        className="p-3 rounded-xl bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#17231D] dark:text-white truncate">
                            {place.name}
                          </p>
                          <p className="text-[11px] text-[#69756E] dark:text-[#E8EBE9]/70 truncate">
                            {place.city ? `${place.city}, ` : ''}{place.country}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEstablishmentForExpense(place.name);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#064E38] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          Usar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista del directorio local */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredDirectory.map((est) => (
                  <div
                    key={est.id}
                    className="p-4 rounded-2xl border border-[#E8EBE9] dark:border-[#263D33] bg-white dark:bg-[#13201B] hover:border-[#176B4D]/50 transition-colors flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#176B4D] dark:text-[#A8E6C3]">
                          {est.category}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#F5F6F5] dark:bg-[#182620] text-[#69756E] dark:text-[#E8EBE9] border border-[#E8EBE9] dark:border-[#263D33]">
                          {getTypeLabel(est.type)}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-[#17231D] dark:text-white tracking-tight">
                        {est.name}
                      </h4>

                      <p className="mt-1 text-xs text-[#69756E] dark:text-[#E8EBE9]/70 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#176B4D] shrink-0" />
                        <span>
                          {est.city ? `${est.city} · ` : ''}
                          <strong>{est.country}</strong>
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E8EBE9] dark:border-[#263D33]/60 flex items-center justify-between">
                      <span className="text-[11px] text-[#69756E] dark:text-[#E8EBE9]/70">
                        {est.isColombian ? '🇨🇴 Colombia' : '🌐 Internacional'}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectEstablishmentForExpense(est.name);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#176B4D] hover:bg-[#13593E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Seleccionar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {filteredDirectory.length === 0 && (
                <div className="py-12 text-center bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-6">
                  <p className="text-sm font-semibold text-[#17231D] dark:text-white">
                    No encontramos ningún establecimiento que coincida con "{searchQuery}".
                  </p>
                  <p className="mt-1 text-xs text-[#69756E] dark:text-[#E8EBE9]/70">
                    Puedes buscar lugares reales en OpenStreetMap o agregar este negocio personalizado.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleSearchOnline}
                      disabled={isSearchingOnline}
                      className="px-4 py-2 rounded-xl bg-[#064E38] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#A8E6C3]" />
                      <span>Buscar en OpenStreetMap</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewName(searchQuery);
                        setActiveTab('add_new');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#A8E6C3] text-[#064E38] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Crear "{searchQuery}"</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AGREGAR ESTABLECIMIENTO PERSONALIZADO */}
          {activeTab === 'add_new' && (
            <div className="max-w-2xl mx-auto bg-white dark:bg-[#111C18] border border-[#E8EBE9] dark:border-[#263D33] rounded-2xl p-6 shadow-sm">
              <h3 className="font-display text-lg font-bold text-[#17231D] dark:text-white">
                Registrar nuevo establecimiento comercial
              </h3>
              <p className="mt-1 text-xs text-[#69756E] dark:text-[#E8EBE9]/70">
                Agrega cualquier tienda, restaurante o negocio independiente. Se guardará para todas tus futuras transacciones.
              </p>

              {createdSuccess && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#E5F5EC] border border-[#A8E6C3] text-[#064E38] text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#176B4D]" />
                  <span>{createdSuccess}</span>
                </div>
              )}

              {formError && (
                <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateEstablishment} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                    Nombre comercial del negocio <span className="text-[#176B4D]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Panadería La 80, Farmacia San Jorge, Restaurante Don Pedro..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#176B4D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                      Categoría comercial <span className="text-[#176B4D]">*</span>
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as EstablishmentCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white cursor-pointer"
                    >
                      {ESTABLISHMENT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                      Tipo de establecimiento
                    </label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as EstablishmentType)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white cursor-pointer"
                    >
                      <option value="independent">Comercio local independiente</option>
                      <option value="chain">Cadena comercial</option>
                      <option value="branch">Sucursal específica</option>
                      <option value="online">Tienda online / Servicio digital</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                      País
                    </label>
                    <input
                      type="text"
                      placeholder="Colombia"
                      value={newCountry}
                      onChange={(e) => setNewCountry(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                      Ciudad (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Bogotá, Medellín, Cali, Barranquilla..."
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17231D] dark:text-white mb-1.5">
                    Dirección o ubicación (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Calle 72 # 11-45, Centro Comercial..."
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EBE9] dark:border-[#263D33] bg-[#F5F6F5] dark:bg-[#0D1713] text-sm text-[#17231D] dark:text-white focus:outline-none"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#E8EBE9] dark:border-[#263D33]/60">
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className="px-4 py-2 rounded-xl border border-[#E8EBE9] text-xs font-semibold text-[#69756E] hover:bg-[#F5F6F5] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#064E38] hover:bg-[#053F2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#A8E6C3]" />
                    <span>Guardar en mi catálogo</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
