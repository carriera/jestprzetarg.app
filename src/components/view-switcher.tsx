import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SwitcherItem<K extends string> = { key: K; label: string; count?: number };

/** Licznik z odstępami co trzy cyfry (693 162), żeby duże liczby dało się przeczytać na pierwszy rzut oka. */
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');

/**
 * Przełącznik widoków. Z `fill` przyciski dzielą szerokość ekranu po równo (nazwa, a pod nią licznik), więc żaden
 * nie wystaje poza ekran; bez niego tworzą przewijany pasek — na ekranie przetargu sekcji bywa pięć.
 */
export function ViewSwitcher<K extends string>({
  items,
  selected,
  onSelect,
  fill = false,
}: {
  items: SwitcherItem<K>[];
  selected: K;
  onSelect: (key: K) => void;
  fill?: boolean;
}) {
  const theme = useTheme();
  if (fill) {
    return (
      <View style={[styles.fillRow, { backgroundColor: theme.card, borderColor: theme.border }]} accessibilityRole="tablist">
        {items.map((item) => {
          const active = item.key === selected;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelect(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.count !== undefined ? `${item.label}, ${item.count}` : item.label}
              style={[styles.segment, active && { backgroundColor: theme.brand }]}>
              <Text
                style={[styles.segmentLabel, { color: active ? theme.onBrand : theme.text }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {item.label}
              </Text>
              {item.count !== undefined ? (
                <Text
                  style={[styles.segmentCount, { color: active ? theme.onBrand : theme.textSecondary }]}
                  numberOfLines={1}>
                  {grouped(item.count)}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {items.map((item) => {
        const active = item.key === selected;
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelect(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              styles.pill,
              { backgroundColor: active ? theme.brand : theme.card, borderColor: active ? theme.brand : theme.border },
            ]}>
            <Text style={[styles.label, { color: active ? theme.onBrand : theme.text }]}>
              {item.label}
              {item.count !== undefined ? <Text style={styles.count}>  {item.count}</Text> : null}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.two, paddingBottom: Spacing.two },
  pill: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '600' },
  count: { fontWeight: '400', opacity: 0.8 },
  fillRow: { flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.field + 4, padding: 3, gap: 3 },
  segment: { flex: 1, minHeight: 48, borderRadius: Radius.field, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 5 },
  segmentLabel: { fontSize: 15, fontWeight: '600' },
  segmentCount: { fontSize: 13, fontVariant: ['tabular-nums'], marginTop: 1 },
});
