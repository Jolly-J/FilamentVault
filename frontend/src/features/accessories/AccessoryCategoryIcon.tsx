/**
 * 文件职责：为配件选取对应的立体示意图，未识别的品名回退到分类图标。
 * 所属模块：frontend/src/features/accessories
 * 依赖边界：纯展示组件，不修改品名、分类或规格，也不参与库存匹配。
 */
import { cn } from '@/lib/utils';
import type { AccessoryItem } from '@/types/accessory';

// 本地图集按 5 列、4 行排列。高频小图标共用一次加载，切换视图无需额外请求。
const atlas = new URL('./accessory-icons.webp', import.meta.url).href;
const kinds = [
  'screw', 'nut', 'washer', 'spring', 'key',
  'bearing', 'insert', 'magnet', 'board', 'hotend',
  'plate', 'glue', 'sensor', 'dry', 'box',
  'file', 'cloth', 'needle', 'kit', 'jar',
] as const;
type Kind = (typeof kinds)[number];

const byCategory: Record<string, Kind> = {
  螺丝与紧固件: 'screw', 热熔螺母: 'insert', 磁铁: 'magnet', 轴承与机械件: 'bearing',
  电子与功能件: 'board', 打印易损件: 'hotend', 辅助耗材与工具: 'kit',
};

const byName: [RegExp, Kind][] = [
  [/打印板|热床板|冷打板|构建板|build plate|cool plate/i, 'plate'],
  [/热端|喷嘴|喷头|nozzle|hotend/i, 'hotend'],
  [/针头|点胶针|needle/i, 'needle'],
  [/分子筛|干燥剂|硅胶颗粒|desiccant|silica gel/i, 'dry'],
  [/胶水|瞬干胶|万能胶|粘合剂|glue|adhesive/i, 'glue'],
  [/湿度计|湿度表|hygrometer/i, 'sensor'],
  [/干燥箱|收纳盒|密封箱|dry box/i, 'box'],
  [/密封罐|储物罐|jar/i, 'jar'],
  [/擦拭布|无尘布|cloth/i, 'cloth'],
  [/锉刀|file set/i, 'file'],
  [/扳手|hex key|allen key/i, 'key'],
  [/热熔螺母|铜嵌件|heat[- ]set insert/i, 'insert'],
  [/螺母|螺帽|\bnut(s)?\b/i, 'nut'],
  [/弹簧垫|弹垫|spring washer/i, 'spring'],
  [/垫圈|平垫|washer/i, 'washer'],
  [/螺钉|螺丝|螺栓|screw|bolt/i, 'screw'],
  [/磁铁|磁石|强磁|magnet/i, 'magnet'],
  [/轴承|bearing/i, 'bearing'],
  [/电路板|主板|pcb/i, 'board'],
];

/** 图标只使用品名和所属分类，两种信息均不读取用户备注。 */
interface AccessoryIconProps {
  item: Pick<AccessoryItem, 'name' | 'category'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** 采用一致的中性底色，让状态和操作按钮保留各自的强调色。 */
export function AccessoryCategoryIcon({ item, size = 'md', className }: AccessoryIconProps) {
  const category = Object.hasOwn(byCategory, item.category) ? byCategory[item.category] : 'kit';
  const kind = byName.find(([pattern]) => pattern.test(item.name))?.[1] ?? category;
  const i = kinds.indexOf(kind);
  return (
    <span aria-hidden="true" className={cn(
      'inline-flex shrink-0 items-center justify-center bg-stone-100 shadow-inner shadow-black/[.03] dark:bg-white/10',
      size === 'sm' ? 'size-9 rounded-xl' : size === 'lg' ? 'size-14 rounded-2xl' : 'size-11 rounded-xl',
      className,
    )}>
      <span className="size-[86%] bg-no-repeat drop-shadow-sm" style={{
        backgroundImage: `url("${atlas}")`,
        backgroundSize: '500% 400%',
        backgroundPosition: `${(i % 5) * 25}% ${Math.floor(i / 5) * 100 / 3}%`,
      }} />
    </span>
  );
}
