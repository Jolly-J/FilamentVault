/**
 * 文件职责：设置页数据管理卡片，支持导出全量耗材与配件 JSON 备份，离线演示态支持同步重置初始示例。
 * 所属模块：frontend/src/features/settings
 * 依赖边界：复用 VaultContext、AccessoryContext、GlassSurface 与 shadcn Button。
 */
import { Download, RotateCcw } from 'lucide-react';
import { useAccessories } from '@/app/AccessoryContext';
import { useVault } from '@/app/VaultContext';
import { GlassSurface } from '@/components/GlassSurface';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';

/** 导出包含整盒回执的完整业务数据。 */
export function DataManagementCard() {
  const { data, backendConnected, runtimeInfo, requestConfirm, resetAllToSeed } = useVault();
  const { data: accData, loadState, resetDemoAccessories } = useAccessories();
  const { t } = useI18n();

  const handleExport = () => {
    const payload = {
      schema_version: runtimeInfo?.schema_version ?? 4,
      app_version: runtimeInfo?.app_version || __APP_VERSION__,
      exported_at: new Date().toISOString(),
      ...data,
      accessory_items: accData.items,
      accessory_batches: accData.batches,
      accessory_stock_events: accData.stock_events ?? [],
      accessory_stock_boxes: accData.stock_boxes ?? [],
      accessory_boxes: accData.boxes ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = t('dataExportFilename', { date: new Date().toISOString().slice(0, 10) });
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <GlassSurface className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-base font-semibold">{t('dataTitle')}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t('dataSummaryPrefix', {
            specs: data.specs.length,
            batches: data.batches.length,
            accItems: accData.items.length,
            accBatches: accData.batches.length + (accData.boxes?.length ?? 0),
          })}
          {backendConnected ? t('dataStorageSqlite') : t('dataStorageLocal')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button variant="outline" disabled={loadState !== 'ready'} onClick={handleExport}>
          <Download className="h-4 w-4" />
          {t('dataExportBtn')}
        </Button>

        {!backendConnected && (
          <Button
            variant="destructive"
            onClick={() =>
              requestConfirm({
                title: t('dataResetTitle'),
                description: t('dataResetDesc'),
                confirmLabel: t('dataResetConfirm'),
                onConfirm: () => {
                  resetAllToSeed();
                  resetDemoAccessories();
                },
              })
            }
          >
            <RotateCcw className="h-4 w-4" />
            {t('dataResetBtn')}
          </Button>
        )}
      </div>
    </GlassSurface>
  );
}
