import { Text, View } from 'react-native';
import type { StockStatus } from '@/types';
import { stockLabel } from '@/utils/stock';

type Props = {
  status: StockStatus;
  /** compact chip for grid cards */
  compact?: boolean;
  extra?: string;
};

const BG: Record<StockStatus, string> = {
  in_stock: '#D8F0E4',
  low_stock: '#F8E6C8',
  out_of_stock: '#F0D6D4',
};

const FG: Record<StockStatus, string> = {
  in_stock: '#1B6B45',
  low_stock: '#8A5A12',
  out_of_stock: '#8B2E2E',
};

/** תג מלאי: יש / מלאי נמוך / אזל */
export function StockBadge({ status, compact = false, extra }: Props) {
  return (
    <View
      style={{
        backgroundColor: BG[status],
        borderRadius: 999,
        paddingHorizontal: compact ? 8 : 10,
        paddingVertical: compact ? 3 : 5,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          color: FG[status],
          fontFamily: 'DMSans_600SemiBold',
          fontSize: compact ? 10 : 12,
        }}
      >
        {stockLabel(status)}
        {extra ? ` · ${extra}` : ''}
      </Text>
    </View>
  );
}
