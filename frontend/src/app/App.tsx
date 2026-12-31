/**
 * 文件职责：应用根组件外壳，装配 MotionConfig（尊重系统减少动效）、主题 Provider、全局状态与加载/连库保护视图。
 * 所属模块：frontend/src/app
 * 依赖边界：仅编排 Provider 与顶层页面/全局浮层，禁止编写具体业务逻辑。
 */
import { useEffect, useRef } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react';
import { AccessoryProvider } from '@/app/AccessoryContext';
import { AppShell } from '@/app/AppShell';
import { I18nProvider, useI18n } from '@/i18n/I18nContext';
import { ThemeProvider } from '@/app/ThemeContext';
import { UpdateProvider } from '@/app/UpdateContext';
import { useVault, VaultProvider } from '@/app/VaultContext';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { GlassSurface } from '@/components/GlassSurface';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toast';
import { AccessoryDetailDrawer } from '@/features/accessories/AccessoryDetailDrawer';
import { AccessoryFormModal } from '@/features/accessories/AccessoryFormModal';
import { AccessoryRestockModal } from '@/features/accessories/AccessoryRestockModal';
import { AccessoryStockAdjuster } from '@/features/accessories/AccessoryStockAdjuster';
import { FilamentDetailDrawer } from '@/features/filaments/FilamentDetailDrawer';
import { FilamentFormModal } from '@/features/filaments/FilamentFormModal';
import { AccessoriesPage } from '@/pages/AccessoriesPage';
import { LibraryPage } from '@/pages/LibraryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StatsPage } from '@/pages/StatsPage';
import type { NavTab } from '@/types/api';
import { EASE_OUT_FAST, SPRING_GENTLE } from '@/utils/motionPresets';

const TAB_ORDER: Record<NavTab, number> = {
  library: 0,
  accessories: 1,
  stats: 2,
  settings: 3,
};

/** 行业通用的 Shared Axis（共享轴）纯 GPU 过渡：仅驱动 opacity 与 transform，零重排开销且无空白闪烁。 */
const PAGE_VARIANTS: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: direction * 28,
    scale: 0.975,
  }),
  center: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRING_GENTLE,
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: direction * -20,
    scale: 0.975,
    pointerEvents: 'none',
    transition: EASE_OUT_FAST,
  }),
};

function VaultWorkspace() {
  const { t } = useI18n();
  const {
    isInitializing,
    backendConnected,
    backendError,
    offlineDemoMode,
    retryBackend,
    enterOfflineDemo,
    activeTab,
    libraryViewMode,
    confirmRequest,
    closeConfirm,
  } = useVault();

  const prevTabRef = useRef<NavTab>(activeTab);
  const directionRef = useRef<number>(1);
  if (prevTabRef.current !== activeTab) {
    directionRef.current = TAB_ORDER[activeTab] >= TAB_ORDER[prevTabRef.current] ? 1 : -1;
    prevTabRef.current = activeTab;
  }
  const direction = directionRef.current;

  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, libraryViewMode]);

  const isReady = backendConnected || offlineDemoMode;

  return (
    <>
      <AppShell>
        <div className="relative">
          <AnimatePresence mode="popLayout" custom={direction} initial={false}>
            {!isInitializing && !isReady && (
              <motion.div
                key="offline-notice"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: SPRING_GENTLE }}
                exit={{ opacity: 0, transition: EASE_OUT_FAST }}
              >
                <GlassSurface className="mx-auto mt-12 flex max-w-md flex-col items-center gap-3 p-6 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                    <WifiOff className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold">{t('offlineTitle')}</h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {backendError || t('offlineDescFallback')}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
                    <Button size="sm" onClick={retryBackend}>
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t('offlineRetry')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={enterOfflineDemo}>
                      {t('offlineDemo')}
                    </Button>
                  </div>
                </GlassSurface>
              </motion.div>
            )}

            {isReady && (
              <motion.div
                key={`ready-${activeTab}`}
                custom={direction}
                variants={PAGE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                style={{ willChange: 'transform, opacity' }}
              >
                {activeTab === 'library' && <LibraryPage />}
                {activeTab === 'accessories' && <AccessoriesPage />}
                {activeTab === 'stats' && <StatsPage />}
                {activeTab === 'settings' && <SettingsPage />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </AppShell>

      <FilamentDetailDrawer />
      <FilamentFormModal />
      <AccessoryDetailDrawer />
      <AccessoryFormModal />
      <AccessoryRestockModal />
      <AccessoryStockAdjuster />

      <ConfirmDialog
        open={confirmRequest !== null}
        title={confirmRequest?.title ?? ''}
        description={confirmRequest?.description ?? ''}
        confirmLabel={confirmRequest?.confirmLabel}
        onCancel={closeConfirm}
        onConfirm={() => {
          confirmRequest?.onConfirm();
          closeConfirm();
        }}
      />

      <Toaster />
    </>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <ThemeProvider>
          <VaultProvider>
            <UpdateProvider>
              <AccessoryProvider>
                <VaultWorkspace />
              </AccessoryProvider>
            </UpdateProvider>
          </VaultProvider>
        </ThemeProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
