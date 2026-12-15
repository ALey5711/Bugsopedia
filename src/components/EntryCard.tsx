import { View, Text, StyleSheet } from 'react-native';
import { colors, dangerColor } from '../lib/theme';
import type { Identification } from '../lib/types';

export function Facts({ bug }: { bug: Identification }) {
  const rows: [string, string][] = [
    ['Habitat', bug.habitat],
    ['Region', bug.region],
    ['Diet', bug.diet],
    ['Size', bug.size],
  ];
  return (
    <View>
      <Text style={s.name}>{bug.commonName}</Text>
      <Text style={s.sci}>{bug.scientificName} · {bug.group}</Text>
      <View style={[s.badge, { borderColor: dangerColor[bug.danger] }]}>
        <Text style={{ color: dangerColor[bug.danger], fontWeight: '700' }}>{bug.danger.toUpperCase()}</Text>
      </View>
      {rows.map(([k, v]) => (
        <View key={k} style={s.row}>
          <Text style={s.key}>{k}</Text>
          <Text style={s.val}>{v}</Text>
        </View>
      ))}
      <Text style={s.h}>Fun facts</Text>
      {bug.funFacts.map((f, i) => (
        <Text key={i} style={s.fact}>• {f}</Text>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  name: { color: colors.text, fontSize: 28, fontWeight: '800' },
  sci: { color: colors.muted, fontStyle: 'italic', marginTop: 2, marginBottom: 12 },
  badge: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 12 },
  row: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.panelAlt },
  key: { color: colors.accent, width: 80, fontWeight: '700' },
  val: { color: colors.text, flex: 1 },
  h: { color: colors.accent, fontWeight: '800', fontSize: 16, marginTop: 16, marginBottom: 6 },
  fact: { color: colors.text, lineHeight: 22, marginBottom: 6 },
});
