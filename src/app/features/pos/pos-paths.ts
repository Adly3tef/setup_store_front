/** كل مسارات نقطة البيع (للموظف) في مكان واحد. */
export const POS_PATHS = {
  home: '/pos',
  newSale: '/pos/new',
  sales: '/pos/sales',
  sale: (id: string) => `/pos/sales/${id}`,
} as const;
