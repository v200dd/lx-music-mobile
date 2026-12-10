import { useCallback, useEffect, useState } from 'react'
import { BackHandler, Keyboard, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Icon } from '@/components/common/Icon'
import SizeView from '@/components/SizeView'
import { COMPONENT_IDS } from '@/config/constant'
import { setComponentId } from '@/core/common'
import { useKeyboard } from '@/utils/hooks'
import CarLibrary from './Library'
import { NowPlaying, Transport } from './Player'
import CarSearch from './Search'
import CarSettings from './Settings'
import { CarButton, carColors } from './ui'

const tabs = [
  { id: 'play', label: '播放', icon: 'play-outline' },
  { id: 'search', label: '搜索', icon: 'search-2' },
  { id: 'library', label: '歌单', icon: 'album' },
  { id: 'settings', label: '设置', icon: 'setting' },
] as const

type Tab = typeof tabs[number]['id']

export default function CarHome({ componentId }: { componentId: string }) {
  const [tab, setTab] = useState<Tab>('play')
  const [searchOpened, setSearchOpened] = useState(false)
  const [libraryOpened, setLibraryOpened] = useState(false)
  const { width, height } = useWindowDimensions()
  const { keyboardShown } = useKeyboard()
  const rail = width >= 540
  const wide = width >= 700
  const compact = height < 430

  const select = useCallback((next: Tab) => {
    Keyboard.dismiss()
    if (next === 'search') setSearchOpened(true)
    if (next === 'library') setLibraryOpened(true)
    setTab(next)
  }, [])

  const openPlayback = useCallback(() => { select('play') }, [select])

  useEffect(() => { setComponentId(COMPONENT_IDS.home, componentId) }, [componentId])

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'play') return false
      openPlayback()
      return true
    })
    return () => { back.remove() }
  }, [tab, openPlayback])

  return (
    <View style={[styles.root, rail && styles.landscape]}>
      <SizeView />
      <View style={rail ? [styles.rail, wide && styles.wideRail] : styles.topNav}>
        {rail && !keyboardShown
          ? <View style={[styles.brand, compact && styles.brandCompact]}>
              <Icon name="logo" rawSize={26} color={carColors.accent} />
              <Text numberOfLines={1} style={styles.brandText}>车机版</Text>
            </View>
          : null}
        <ScrollView horizontal={!rail} style={styles.navScroll} contentContainerStyle={[styles.nav, !rail && styles.navAcross]} keyboardShouldPersistTaps="handled">
          {tabs.map(item => (
            <CarButton key={item.id} label={item.label} icon={rail && wide ? item.icon : undefined} selected={tab === item.id} style={rail ? styles.railButton : styles.topButton} onPress={() => { select(item.id) }} />
          ))}
        </ScrollView>
      </View>
      <View style={styles.body}>
        <View style={styles.content}>
          {tab === 'play' ? <NowPlaying wide={wide} compact={compact} onSearch={() => { select('search') }} onLibrary={() => { select('library') }} /> : null}
          {searchOpened
            ? <View style={tab === 'search' ? styles.flex : styles.hidden}>
                <CarSearch compact={compact} onPlayback={openPlayback} />
              </View>
            : null}
          {libraryOpened
            ? <View style={tab === 'library' ? styles.flex : styles.hidden}>
                <CarLibrary compact={compact} onPlayback={openPlayback} />
              </View>
            : null}
          {tab === 'settings' ? <CarSettings compact={compact} /> : null}
        </View>
        {!keyboardShown ? <Transport showTrack={wide && !compact && tab !== 'play'} showTimes={width >= 390} onNowPlaying={openPlayback} /> : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: carColors.background },
  landscape: { flexDirection: 'row' },
  rail: { width: 86, backgroundColor: carColors.rail, borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: carColors.line },
  wideRail: { width: 120 },
  brand: { minHeight: 74, padding: 8, justifyContent: 'center', alignItems: 'center', gap: 4 },
  brandCompact: { minHeight: 42, flexDirection: 'row', paddingHorizontal: 4 },
  brandText: { color: carColors.muted, fontSize: 13, fontWeight: '700', flexShrink: 1 },
  navScroll: { flexGrow: 0, flexShrink: 1 },
  nav: { padding: 8, gap: 6 },
  navAcross: { flexGrow: 1, justifyContent: 'space-between' },
  railButton: { paddingHorizontal: 4 },
  topButton: { flexGrow: 1 },
  topNav: { backgroundColor: carColors.rail, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: carColors.line },
  body: { flex: 1, minWidth: 0, minHeight: 0 },
  content: { flex: 1, paddingHorizontal: 12 },
  flex: { flex: 1 },
  hidden: { display: 'none' },
})
