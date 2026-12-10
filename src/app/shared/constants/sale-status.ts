import { SaleStatus } from '../models/sale';

export const SALE_STATUS: Record<SaleStatus, { label: string; tone: 'good' | 'warn' | 'bad' }> = {
  completed: { label: 'تمّ', tone: 'good' },
  partially_returned: { label: 'مرتجع جزئي', tone: 'warn' },
  returned: { label: 'مرتجع كامل', tone: 'bad' },
};

export const SALE_STATUS_OPTIONS = (Object.keys(SALE_STATUS) as SaleStatus[]).map((value) => ({ value, label: SALE_STATUS[value].label }));
