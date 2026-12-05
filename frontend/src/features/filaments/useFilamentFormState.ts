/**
 * 文件职责：管理新增/编辑耗材弹窗的表单状态、双模式切换衔接、同款防重匹配与提交处理。
 * 所属模块：frontend/src/features/filaments
 * 依赖边界：仅被 FilamentFormModal 调用，依赖 VaultContext、catalogApi 与颜色/目录工具函数。
 */
import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/components/ui/toast';
import { useVault } from '@/app/VaultContext';
import type { CustomFallbackContext } from '@/features/filaments/OfficialCatalogPicker';
import { useI18n } from '@/i18n/I18nContext';
import { createCustomCatalogColorApi } from '@/services/catalogApi';
import type { ColorAppearance } from '@/types/api';
import type { CatalogColor } from '@/types/catalog';
import { isTranslucentSeriesName, PACKAGING_OPTIONS } from '@/utils/bambuCatalog';
import { inferColorFamily, isValidHexColor } from '@/utils/colorFamily';

export type CreateEntryMode = 'official' | 'custom';
export type EditingSpecSource = 'official' | 'custom_catalog' | 'custom';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function resolveCatalogSeries(c: CatalogColor): string {
  if (c.brand_slug === 'r3d') {
    return c.finish ? `${c.material} ${c.finish}` : c.material;
  }
  return c.series || c.finish || '';
}

export function useFilamentFormState() {
  const {
    backendConnected,
    catalogState,
    reloadCatalog,
    data,
    formState,
    closeFormModal,
    createFilament,
    updateSpec,
    addBatch,
    getOptionsByCategory,
  } = useVault();
  const { t } = useI18n();

  const materials = getOptionsByCategory('material');
  const brands = getOptionsByCategory('brand');
  const channels = getOptionsByCategory('channel');
  const hasCatalogColors = useMemo(
    () => (catalogState?.colors ?? []).some((c) => !c.hidden && !c.deprecated),
    [catalogState],
  );

  const editingSpec = useMemo(() => {
    if (formState.mode === 'edit_spec' || formState.mode === 'add_batch') {
      return data.specs.find((s) => s.id === formState.specId) ?? null;
    }
    return null;
  }, [formState, data.specs]);

  const [createMode, setCreateMode] = useState<CreateEntryMode>('official');
  const [selectedCatalogColor, setSelectedCatalogColor] = useState<CatalogColor | null>(null);
  const [saveToCatalog, setSaveToCatalog] = useState(true);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#94AA86');
  const [appearance, setAppearance] = useState<ColorAppearance>('solid');
  const [colorFamily, setColorFamily] = useState('绿色系');
  const [officialCode, setOfficialCode] = useState('');
  const [material, setMaterial] = useState('PLA');
  const [series, setSeries] = useState('PLA Basic');
  const [brand, setBrand] = useState('Bambu Lab');
  const [nominalWeightG, setNominalWeightG] = useState(1000);
  const [specNotes, setSpecNotes] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [channel, setChannel] = useState('拓竹官方商城');
  const [purchaseDate, setPurchaseDate] = useState(getTodayIso);
  const [packaging, setPackaging] = useState<string>(PACKAGING_OPTIONS[0]);
  const [initialStatus, setInitialStatus] = useState<'unopened' | 'opened'>('unopened');
  const [batchNotes, setBatchNotes] = useState('');

  useEffect(() => {
    if (formState.mode === 'closed') return;
    setSelectedCatalogColor(null);
    setSaveToCatalog(true);

    if (editingSpec) {
      setColorName(editingSpec.color_name);
      setColorHex(editingSpec.color_hex);
      setAppearance(editingSpec.color_appearance);
      setColorFamily(editingSpec.color_family);
      setOfficialCode(editingSpec.official_code);
      setMaterial(editingSpec.material);
      setSeries(editingSpec.series);
      setBrand(editingSpec.brand);
      setNominalWeightG(editingSpec.nominal_weight_g);
      setSpecNotes(editingSpec.notes);
    } else {
      setCreateMode(hasCatalogColors ? 'official' : 'custom');
      const initMat = materials[0]?.value ?? 'PLA';
      setColorName('');
      setColorHex('#94AA86');
      setAppearance('solid');
      setColorFamily('绿色系');
      setOfficialCode('');
      setMaterial(initMat);
      setSeries(getOptionsByCategory('series', initMat)[0]?.value ?? '');
      setBrand(brands[0]?.value ?? 'Bambu Lab');
      setNominalWeightG(1000);
      setSpecNotes('');
    }

    setQuantity(1);
    setUnitPrice('');
    setChannel(channels[0]?.value ?? '拓竹官方商城');
    setPurchaseDate(getTodayIso());
    setPackaging(PACKAGING_OPTIONS[0]);
    setInitialStatus('unopened');
    setBatchNotes('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formState]);

  const availableSeries = useMemo(
    () => getOptionsByCategory('series', material),
    [getOptionsByCategory, material],
  );

  const matchedExistingSpec = useMemo(() => {
    if (formState.mode !== 'create') return null;
    if (createMode === 'official' && !selectedCatalogColor) return null;
    if (!colorName.trim()) return null;
    const kw = colorName.trim().toLowerCase();
    return (
      data.specs.find(
        (s) =>
          s.brand.toLowerCase() === brand.toLowerCase() &&
          s.material.toLowerCase() === material.toLowerCase() &&
          s.series.toLowerCase() === series.toLowerCase() &&
          s.color_name.toLowerCase() === kw,
      ) ?? null
    );
  }, [formState.mode, createMode, selectedCatalogColor, data.specs, brand, material, series, colorName]);

  const editingSpecSource: EditingSpecSource = useMemo(() => {
    if (formState.mode !== 'edit_spec' || !editingSpec) return 'custom';
    const colors = catalogState?.colors ?? [];
    const specBrand = editingSpec.brand.trim().toLowerCase();
    const specCode = editingSpec.official_code.trim().toLowerCase();
    const specName = editingSpec.color_name.trim().toLowerCase();
    const specMat = editingSpec.material.trim().toLowerCase();
    const specSeries = editingSpec.series.trim().toLowerCase();

    const matched = colors.find((c) => {
      if (c.brand.trim().toLowerCase() !== specBrand) return false;
      if (specCode && c.official_code.trim().toLowerCase() === specCode) return true;
      return (
        c.material.trim().toLowerCase() === specMat &&
        resolveCatalogSeries(c).trim().toLowerCase() === specSeries &&
        c.name.trim().toLowerCase() === specName
      );
    });

    if (!matched) return 'custom';
    return matched.source === 'official' ? 'official' : 'custom_catalog';
  }, [formState.mode, editingSpec, catalogState]);

  const handleMaterialChange = (nextMat: string) => {
    setMaterial(nextMat);
    const firstSeries = getOptionsByCategory('series', nextMat)[0]?.value ?? '';
    setSeries(firstSeries);
    if (isTranslucentSeriesName(firstSeries)) {
      setAppearance('transparent');
      setColorFamily('透明色');
    }
  };

  const handleSeriesChange = (nextSeries: string) => {
    setSeries(nextSeries);
    if (isTranslucentSeriesName(nextSeries)) {
      setAppearance('transparent');
      setColorFamily('透明色');
    }
  };

  const handleSelectCatalogColor = (c: CatalogColor) => {
    setSelectedCatalogColor(c);
    setBrand(c.brand);
    setMaterial(c.material);
    setSeries(resolveCatalogSeries(c));
    setColorName(c.name);
    setOfficialCode(c.official_code || '');
    setColorHex(c.hex);
    setAppearance(c.appearance);
    setColorFamily(inferColorFamily(c.hex, c.appearance));
    // 支撑材料（如 Support for PLA/PETG 65102）官方多为 500g 小卷包装，其余默认 1000g
    const isSupport = c.material === '支撑材料' || c.series.toLowerCase().includes('support');
    setNominalWeightG(isSupport ? 500 : 1000);
  };

  const handleSwitchToCustom = (ctx: CustomFallbackContext) => {
    setCreateMode('custom');
    setSelectedCatalogColor(null);
    const matchedBrand = brands.find((b) => b.value.toLowerCase() === ctx.brand.toLowerCase());
    if (matchedBrand) setBrand(matchedBrand.value);
    const nextMat = materials.find((m) => m.value.toLowerCase() === ctx.material.toLowerCase())?.value;
    if (nextMat) {
      setMaterial(nextMat);
      const matchedSeries = getOptionsByCategory('series', nextMat).find(
        (s) => s.value.toLowerCase() === ctx.series.toLowerCase(),
      );
      setSeries(matchedSeries?.value ?? '');
    }
    if (ctx.keyword) setColorName(ctx.keyword);
  };

  const handleQuickAddBatch = (specId: number) => {
    const parsed = unitPrice.trim() === '' ? null : Number(unitPrice);
    addBatch({
      spec_id: specId,
      purchase_date: purchaseDate,
      channel,
      quantity,
      unit_price: parsed !== null && !Number.isNaN(parsed) ? parsed : null,
      packaging,
      initial_status: initialStatus,
      notes: batchNotes,
    });
    closeFormModal();
  };

  const fail = (msg: string) => {
    toast.add({ title: msg, type: 'error' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = unitPrice.trim() === '' ? null : Number(unitPrice);
    if (formState.mode !== 'edit_spec' && parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      return fail(t('validInvalidPrice'));
    }
    if (formState.mode === 'add_batch' && editingSpec) return handleQuickAddBatch(editingSpec.id);
    if (formState.mode === 'create' && createMode === 'official' && !selectedCatalogColor) {
      return fail(t('validSelectOfficialFirst'));
    }
    if (!colorName.trim()) return fail(t('validColorNameRequired'));
    if (!material.trim() || !brand.trim()) return fail(t('validMatBrandRequired'));
    if (!Number.isFinite(nominalWeightG) || nominalWeightG <= 0) {
      return fail(t('validWeightPositive'));
    }
    if (!isValidHexColor(colorHex)) return fail(t('validInvalidHex'));

    if (formState.mode === 'edit_spec' && editingSpec) {
      updateSpec(editingSpec.id, {
        brand, material, series, color_name: colorName, official_code: officialCode,
        color_hex: colorHex, color_family: colorFamily, color_appearance: appearance,
        nominal_weight_g: nominalWeightG, notes: specNotes,
      });
      return closeFormModal();
    }

    // 新增模式下若库中已存在同款规格，携带下方已填数量与单价直接追加为新采购批次，避免重复建卡
    if (formState.mode === 'create' && matchedExistingSpec) {
      return handleQuickAddBatch(matchedExistingSpec.id);
    }

    createFilament({
      brand, material, series, color_name: colorName, official_code: officialCode,
      color_hex: colorHex, color_family: colorFamily, color_appearance: appearance,
      nominal_weight_g: nominalWeightG, spec_notes: specNotes, purchase_date: purchaseDate,
      channel, quantity, unit_price: parsedPrice, packaging,
      initial_status: initialStatus, batch_notes: batchNotes,
    });

    if (createMode === 'custom' && saveToCatalog && backendConnected) {
      void createCustomCatalogColorApi({
        brand, material, series, name: colorName.trim(),
        official_code: officialCode.trim(), hex: colorHex, appearance,
      }).then(() => reloadCatalog()).catch(() => {});
    }
    closeFormModal();
  };

  return {
    backendConnected, formState, closeFormModal, editingSpec, editingSpecSource, hasCatalogColors,
    materials, availableSeries, brands, channels,
    createMode, setCreateMode, selectedCatalogColor, saveToCatalog, setSaveToCatalog,
    colorName, setColorName, colorHex, setColorHex, appearance, setAppearance,
    colorFamily, setColorFamily, officialCode, setOfficialCode,
    material, series, brand, setBrand, nominalWeightG, setNominalWeightG,
    specNotes, setSpecNotes, quantity, setQuantity, unitPrice, setUnitPrice,
    channel, setChannel, purchaseDate, setPurchaseDate, packaging, setPackaging,
    initialStatus, setInitialStatus, batchNotes, setBatchNotes,
    matchedExistingSpec, handleMaterialChange, handleSeriesChange,
    handleSelectCatalogColor, handleSwitchToCustom, handleQuickAddBatch, handleSubmit,
  };
}
