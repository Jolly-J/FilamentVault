/**
 * 文件职责：数据表格通用底部分页条（总条数、每页条数选择器与上/下一页切换）。
 * 所属模块：frontend/src/components
 * 依赖边界：复用 shadcn Button 与 Radix Select，供耗材库与采购记录表格共用。
 */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useI18n } from '@/i18n/I18nContext';

export interface TablePaginationFooterProps {
  totalLabel: string;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextPageSize: number) => void;
}

export function TablePaginationFooter({
  totalLabel,
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: TablePaginationFooterProps) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
      <span>{totalLabel}</span>
      <div className="flex items-center gap-2">
        <Select
          value={String(pageSize)}
          onValueChange={(val) => {
            onPageSizeChange(Number(val));
            onPageChange(1);
          }}
        >
          <SelectTrigger size="sm" aria-label={t('pageSizeAria')}>
            <SelectValue placeholder={t('pageSizeAria')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="8">{t('pageSizeItem', { size: 8 })}</SelectItem>
              <SelectItem value="16">{t('pageSizeItem', { size: 16 })}</SelectItem>
              <SelectItem value="30">{t('pageSizeItem', { size: 30 })}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label={t('prevPageAria')}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="tabular-nums">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label={t('nextPageAria')}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
