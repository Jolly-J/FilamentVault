/**
 * 文件职责：耗材纯色/透明/丝绸/多色色样展示组件，严格保持色彩保真（禁用磨砂玻璃模糊）。
 * 所属模块：frontend/src/components
 * 依赖边界：仅依赖 types/api 与 utils/colorFamily，无任何业务状态依赖。
 */
import { useI18n } from '@/i18n/I18nContext';
import type { ColorAppearance } from '@/types/api';
import { COLOR_FAMILIES, isLightColor } from '@/utils/colorFamily';
import { clsx } from 'clsx';

export interface ColorSwatchProps {
  hex: string;
  appearance?: ColorAppearance;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'card';
  showBadge?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ColorSwatchProps['size']>, string> = {
  xs: 'h-5 w-5 rounded-md',
  sm: 'h-9 w-11 rounded-lg',
  md: 'h-14 w-14 rounded-xl',
  lg: 'h-24 w-24 rounded-2xl',
  card: 'h-24 w-full rounded-xl sm:h-28',
};

/** 渲染耗材实物色样：普通色用纯不透明实心色块；透明色用棋盘格底纹+半透色膜真实表达透光性。 */
export function ColorSwatch({
  hex,
  appearance = 'solid',
  size = 'md',
  showBadge = true,
  className,
}: ColorSwatchProps) {
  const { t } = useI18n();
  const safeHex = hex || '#CBD5E1';
  const isTransparent = appearance === 'transparent';
  const isMulticolor = appearance === 'multicolor';
  const isSilk = appearance === 'silk';
  const needsLightBorder = isTransparent || isLightColor(safeHex);

  return (
    <div
      className={clsx(
        'relative shrink-0 overflow-hidden select-none',
        SIZE_CLASSES[size],
        needsLightBorder
          ? 'ring-1 ring-inset ring-slate-900/12 dark:ring-white/20'
          : 'ring-1 ring-inset ring-black/5 dark:ring-white/10',
        isTransparent && 'swatch-transparent-grid',
        className,
      )}
      style={
        isTransparent
          ? undefined
          : isMulticolor
            ? {
                background: `linear-gradient(135deg, ${safeHex} 0%, #60A5FA 38%, #F472B6 72%, #FBBF24 100%)`,
              }
            : { backgroundColor: safeHex }
      }
      aria-hidden="true"
    >
      {/* 透明耗材叠加 52% 透明度着色层与微弱斜向玻璃光泽，让棋盘格清晰透出。 */}
      {isTransparent && (
        <>
          <div
            className="absolute inset-0"
            style={{ backgroundColor: safeHex, opacity: 0.52 }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.05) 48%, rgba(255,255,255,0.22) 100%)',
            }}
          />
        </>
      )}

      {/* 丝绸外观叠加柔和斜向高光带，区分于普通纯色。 */}
      {isSilk && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0) 20%, rgba(255,255,255,0.34) 48%, rgba(255,255,255,0) 76%)',
          }}
        />
      )}

      {showBadge && (isTransparent || isMulticolor || isSilk) && size !== 'xs' && size !== 'sm' && (
        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-slate-900/68 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-none">
          {isTransparent ? t('swatchTransparent') : isMulticolor ? t('swatchMulticolor') : t('swatchSilk')}
        </span>
      )}
    </div>
  );
}

/** 渲染色系筛选胶囊专用小圆点：支持透明色棋盘格、多色渐层与浅色细描边。 */
export function ColorFamilyDot({ family }: { family: string }) {
  const meta = COLOR_FAMILIES.find((f) => f.name === family);
  if (!meta) return null;
  const isMulticolor = family === '多色';

  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-inset ring-black/15 dark:ring-white/25',
        meta.isTransparent && 'swatch-transparent-grid',
      )}
      style={
        meta.isTransparent
          ? undefined
          : isMulticolor
            ? { background: 'linear-gradient(135deg, #F43F5E 0%, #3B82F6 50%, #FACC15 100%)' }
            : { backgroundColor: meta.swatchHex }
      }
    />
  );
}
