import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { CAR_BACKGROUND } from '@/config/appEdition'

export const carColors = {
  background: CAR_BACKGROUND,
  rail: '#0C121A',
  surface: '#192532',
  raised: '#233446',
  line: '#354859',
  text: '#F4F8FC',
  muted: '#B5C7D8',
  accent: '#83F1CF',
  accentSoft: '#203D3D',
  onAccent: '#09261F',
}

interface ButtonProps {
  label: string
  icon?: string
  iconOnly?: boolean
  selected?: boolean
  primary?: boolean
  disabled?: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
}

export function CarButton({ label, icon, iconOnly, selected, primary, disabled, onPress, style }: ButtonProps) {
  const [focused, setFocused] = useState(false)
  const color = primary ? carColors.onAccent : selected ? carColors.accent : carColors.text
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => { setFocused(true) }}
      onBlur={() => { setFocused(false) }}
      style={({ pressed }) => [
        styles.button,
        selected && styles.selected,
        primary && styles.primary,
        iconOnly && styles.iconOnly,
        style,
        focused && styles.focused,
        (pressed || disabled) && { opacity: disabled ? 0.42 : 0.74 },
      ]}
    >
      {icon ? <Icon name={icon} rawSize={24} color={color} /> : null}
      {iconOnly ? null : <Text numberOfLines={1} style={[styles.buttonLabel, { color }]}>{label}</Text>}
    </Pressable>
  )
}

export function CarHeader({ title, action, compact }: { title: string, action?: ReactNode, compact?: boolean }) {
  return (
    <View style={[styles.header, compact && styles.compactHeader]}>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.headerText}>{title}</Text>
      {action}
    </View>
  )
}

export function CarNotice({ title, detail, children }: { title: string, detail?: string, children?: ReactNode }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      {children}
    </View>
  )
}

export function TrackRow({ track, active, detail, onPress }: {
  track: LX.Music.MusicInfo
  active: boolean
  detail?: string
  onPress: () => void
}) {
  const [focused, setFocused] = useState(false)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[track.name, track.singer, detail].filter(Boolean).join('，')}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onFocus={() => { setFocused(true) }}
      onBlur={() => { setFocused(false) }}
      style={({ pressed }) => [styles.track, active && styles.selected, focused && styles.focused, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.trackIcon}>
        <Icon name={active ? 'volume-medium' : 'play-outline'} rawSize={24} color={active ? carColors.accent : carColors.muted} />
      </View>
      <View style={styles.trackText}>
        <Text numberOfLines={1} style={[styles.trackTitle, active && { color: carColors.accent }]}>{track.name}</Text>
        <Text numberOfLines={1} style={styles.muted}>{track.singer || (track.source === 'local' ? '本地音乐' : '未知歌手')}</Text>
      </View>
      {detail ? <Text numberOfLines={1} style={styles.badge}>{detail}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    minWidth: 54,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderRadius: 12,
    backgroundColor: carColors.raised,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selected: { backgroundColor: carColors.accentSoft },
  primary: { backgroundColor: carColors.accent },
  iconOnly: { width: 54, paddingHorizontal: 0 },
  focused: { borderColor: carColors.accent },
  buttonLabel: { fontSize: 16, fontWeight: '700', flexShrink: 1 },
  header: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  compactHeader: { minHeight: 42 },
  headerText: { color: carColors.text, fontSize: 24, fontWeight: '700', flexShrink: 1 },
  notice: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16, gap: 12 },
  noticeTitle: { color: carColors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  muted: { color: carColors.muted, fontSize: 15 },
  track: {
    minHeight: 66,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: carColors.surface,
  },
  trackIcon: { width: 32, alignItems: 'center' },
  trackText: { flex: 1, minWidth: 0 },
  trackTitle: { color: carColors.text, fontSize: 18, fontWeight: '700' },
  badge: { maxWidth: '28%', color: carColors.muted, fontSize: 14 },
})
