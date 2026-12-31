/**
 * 文件职责：全站响应式导航壳层，基于 shadcn Button/Separator 与 Motion layoutId 弹簧滑块实现桌面/移动端导航。
 * 所属模块：frontend/src/app
 * 依赖边界：仅负责导航外观与视口布局编排，页面内容通过 children 注入。
 */
import { useState, type ReactNode } from 'react';
import { useCompactLayout } from '@/components/useCompactLayout';
import { MotionDialog } from '@/components/MotionOverlays';
import { BoxDraft } from '@/features/accessories/BoxEntry';
import { BarChart3, Layers, Plus, Settings, Wrench } from 'lucide-react';
import { motion } from 'motion/react';
import { useAccessories } from '@/app/AccessoryContext';
import { useAppUpdate } from '@/app/UpdateContext';
import { useVault } from '@/app/VaultContext';
import { SpringNumber } from '@/components/MotionPrimitives';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nContext';
import type { TranslationKey } from '@/i18n/locales';
import { cn } from '@/lib/utils';
import type { NavTab } from '@/types/api';
import { SPRING_SNAPPY } from '@/utils/motionPresets';

interface NavItem {
  id: NavTab;
  labelKey: TranslationKey;
  icon: typeof Layers;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'library', labelKey: 'navLibrary', icon: Layers },
  { id: 'accessories', labelKey: 'navAccessories', icon: Wrench },
  { id: 'stats', labelKey: 'navStats', icon: BarChart3 },
  { id: 'settings', labelKey: 'navSettings', icon: Settings },
];

const isMacDesktop =
  typeof navigator !== 'undefined' &&
  /Electron/i.test(navigator.userAgent) &&
  /Macintosh|Mac OS X/i.test(navigator.userAgent);

/** 布局导航、库存摘要及移动端新增入口。 */
export function AppShell({ children }: { children: ReactNode }) {
  const { activeTab, setActiveTab, stats, openCreateModal, backendConnected } = useVault();
  const { hasAvailableUpdate } = useAppUpdate();
  const compact = useCompactLayout();
  const [addition, setAddition] = useState<'choose' | 'box' | null>(null);
  const { stats: accStats, loadState, openCreateModal: openCreateAccessoryModal } = useAccessories();
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen w-full overflow-x-clip">
      {/* macOS 桌面端隐藏标题栏后的顶部隐形窗口拖拽条，高度严格低于主内容顶部安全距以避免遮挡右上角按钮 */}
      {isMacDesktop && <div aria-hidden="true" className="desktop-drag-region fixed inset-x-0 top-0 z-20 h-7" />}

      {/* 桌面端左侧固定磨砂玻璃侧边栏 */}
      <aside
        className={cn(
          'glass-surface fixed inset-y-4 left-4 z-30 hidden flex-col justify-between rounded-3xl p-3.5 lg:flex lg:w-44 xl:w-48',
          isMacDesktop && 'pt-12',
        )}
      >
        <div className="flex flex-col gap-6">
          <div className={cn('flex items-center gap-2.5 px-1.5 pt-1', isMacDesktop && 'desktop-drag-region')}>
            <img
              src="/logo.png"
              alt={t('appName')}
              className="h-9 w-9 shrink-0 object-contain select-none"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold tracking-tight">{t('appName')}</p>
              <p className="truncate text-[11px] text-muted-foreground">{t('appSubtitle')}</p>
            </div>
          </div>

          <nav aria-label={t('navAriaMain')} className={cn('flex flex-col gap-1', isMacDesktop && 'desktop-no-drag')}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors',
                    active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-xl bg-primary/12 ring-1 ring-primary/20"
                    />
                  )}
                  <Icon className={cn('h-4.5 w-4.5 shrink-0', active && 'text-primary')} />
                  <span>{t(item.labelKey)}</span>
                  {item.id === 'settings' && hasAvailableUpdate && (
                    <span
                      aria-label={t('aboutNewBadge')}
                      className="ml-auto h-2 w-2 rounded-full bg-primary"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl bg-muted/60 p-3 text-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>{t('sidebarInStock')}</span>
            <span className="font-semibold text-foreground">
              <SpringNumber value={stats.in_stock_spools} suffix={t('unitSpoolSuffix')} />
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-muted-foreground">
            <span>{t('sidebarColors')}</span>
            <span className="font-medium text-foreground">
              <SpringNumber value={stats.in_stock_colors} suffix={t('unitColorSuffix')} />
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-border/40 pt-1.5 text-muted-foreground">
            <span>{t('sidebarAccessories')}</span>
            <span className="font-medium text-foreground">
              {loadState === 'ready' ? <SpringNumber value={accStats.in_stock_items} suffix={t('unitItemSuffix')} /> : '—'}
            </span>
          </div>
          {loadState === 'ready' && accStats.low_stock_items + accStats.out_of_stock_items > 0 && (
            <p className="mt-1 text-right text-[10px] font-medium text-amber-600 dark:text-amber-400">
              {t('sidebarLowStockBadge', {
                count: accStats.low_stock_items + accStats.out_of_stock_items,
              })}
            </p>
          )}
        </div>
      </aside>

      {/* 主内容视口区域 */}
      <div className="flex min-h-screen min-w-0 w-full flex-1 flex-col pb-24 lg:pb-10 lg:pl-[204px] xl:pl-[220px]">
        <header
          className={cn(
            'glass-surface sticky top-0 z-20 flex items-center justify-between rounded-none border-x-0 border-t-0 px-4 py-2.5 lg:hidden',
            isMacDesktop && 'desktop-drag-region pl-24',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt={t('appName')}
              className="h-8 w-8 shrink-0 object-contain select-none"
            />
            <span className="truncate text-base font-semibold tracking-tight">{t(activeTab === 'accessories' ? 'accTitle' : 'appName')}</span>
          </div>
          <Button
            size="icon"
            disabled={activeTab === 'accessories' && loadState !== 'ready'}
            onClick={() => {
              if (activeTab !== 'accessories') openCreateModal();
              else if (backendConnected && compact) setAddition('choose');
              else openCreateAccessoryModal();
            }}
            aria-label={activeTab === 'accessories' ? t('accAddBtn') : t('addFilamentBtn')}
            className={cn(isMacDesktop && 'desktop-no-drag')}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </header>

        {/* 手机将整盒、单件合并在同一个新增入口，避免挤占首屏。 */}
        {addition === 'choose' && (
          <MotionDialog open title={t('accAddBtn')} maxWidthClass="max-w-sm" onClose={() => setAddition(null)}>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => { setAddition(null); openCreateAccessoryModal(); }}>
                {t('accPartAdd')}
              </Button>
              <Button onClick={() => setAddition('box')}>{t('boxAdd')}</Button>
            </div>
          </MotionDialog>
        )}
        {addition === 'box' && <BoxDraft close={() => setAddition(null)} />}
        <main
          className={cn(
            'mx-auto w-full max-w-[1380px] flex-1 px-4 pt-5 sm:px-6 lg:px-6 lg:pt-7 xl:px-8',
            isMacDesktop && 'lg:pt-8',
          )}
        >
          {children}
        </main>
      </div>

      {/* 移动端底部固定 4 项磨砂玻璃导航 */}
      <nav
        aria-label={t('navAriaMobile')}
        className="glass-surface-elevated fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl px-1 py-1.5 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-h-11 min-w-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors',
                active ? 'text-primary dark:text-orange-300' : 'text-muted-foreground',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-active"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 rounded-xl bg-primary/12"
                />
              )}
              <Icon className="h-4.5 w-4.5" />
              {item.id === 'settings' && hasAvailableUpdate && (
                <span
                  aria-label={t('aboutNewBadge')}
                  className="absolute top-1.5 right-3 h-2 w-2 rounded-full bg-primary"
                />
              )}
              <span>{t(item.labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
