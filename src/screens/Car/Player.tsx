import { useEffect, useState } from 'react'
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native'
import Slider from '@react-native-community/slider'
import { Icon } from '@/components/common/Icon'
import { defaultHeaders } from '@/components/common/Image'
import { LIST_IDS } from '@/config/constant'
import { collectMusic, playNext, playPrev, togglePlay, uncollectMusic } from '@/core/player/player'
import { useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { useIsPlay, usePlayerMusicInfo, usePlayMusicInfo, useProgress, useStatusText } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { CarButton, CarHeader, carColors } from './ui'
import { useCarList } from './useCarList'

function Cover({ pic, large }: { pic: string | null, large: boolean }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => { setFailed(false) }, [pic])
  const uri = pic?.startsWith('/') ? `file://${pic}` : pic
  return (
    <View style={[styles.cover, large && styles.largeCover]} accessible={false}>
      {uri && !failed
        ? <Image source={{ uri, headers: defaultHeaders }} style={StyleSheet.absoluteFill} onError={() => { setFailed(true) }} />
        : <Icon name="logo" rawSize={large ? 62 : 36} color={carColors.accent} />}
    </View>
  )
}

function Lyrics({ compact }: { compact: boolean }) {
  const lines = useLrcSet()
  const { line } = useLrcPlay()
  const currentIndex = Math.max(0, Math.min(line, lines.length - 1))
  return (
    <View style={[styles.card, styles.lyricCard]}>
      <Text style={styles.eyebrow}>同步歌词</Text>
      {lines.length
        ? lines.slice(Math.max(0, currentIndex - (compact ? 0 : 1)), currentIndex + 2).map((item, index) => {
          const active = index === (compact ? 0 : Math.min(1, currentIndex))
          return <Text key={item.time} numberOfLines={active ? 2 : 1} style={active ? styles.activeLyric : styles.muted}>{item.text}</Text>
        })
        : <Text style={styles.muted}>有歌词时在这里同步显示</Text>}
    </View>
  )
}

export function NowPlaying({ wide, compact, onSearch, onLibrary }: {
  wide: boolean
  compact: boolean
  onSearch: () => void
  onLibrary: () => void
}) {
  const track = usePlayerMusicInfo()
  const status = useStatusText()
  const playing = useIsPlay()
  return (
    <>
      <CarHeader title="正在播放" compact={compact} />
      <ScrollView contentContainerStyle={[styles.playerBody, wide && styles.playerColumns]}>
        <View style={[styles.card, wide && styles.column]}>
          <View style={[styles.hero, wide && !compact && styles.heroStack]}>
            <Cover pic={track.pic ?? null} large={wide && !compact} />
            <View style={wide && !compact ? styles.heroTitleStack : styles.heroTitle}>
              <Text numberOfLines={2} style={styles.title}>{track.name || '还没开始播放'}</Text>
              <Text numberOfLines={1} style={styles.artist}>{track.id ? (track.singer || '未知歌手') : '搜索一首歌，或打开你的歌单。'}</Text>
              {track.id ? <Text numberOfLines={1} style={styles.muted}>{status || (playing ? '播放中' : '已暂停')}</Text> : null}
            </View>
          </View>
          {track.id ? null : (
            <View style={styles.heroActions}>
              <CarButton label="搜索音乐" icon="search-2" primary onPress={onSearch} />
              <CarButton label="浏览歌单" icon="album" onPress={onLibrary} />
            </View>
          )}
        </View>
        <Lyrics compact={compact} />
      </ScrollView>
    </>
  )
}

function Timeline({ enabled, showTimes }: { enabled: boolean, showTimes: boolean }) {
  const progress = useProgress()
  const allowSeek = useSettingValue('common.allowProgressBarSeek')
  const [seek, setSeek] = useState<number | null>(null)
  const duration = Number.isFinite(progress.maxPlayTime) ? Math.max(0, progress.maxPlayTime) : 0
  const elapsed = Number.isFinite(progress.nowPlayTime) ? Math.max(0, progress.nowPlayTime) : 0
  const seekable = enabled && allowSeek && duration > 0
  const current = seek ?? elapsed
  const fraction = Math.max(0, Math.min(1, duration ? current / duration : 0))
  return (
    <View style={styles.timeline}>
      {seekable
        ? <Slider
            accessibilityLabel="播放进度"
            style={styles.slider}
            value={fraction * duration}
            maximumValue={duration}
            minimumTrackTintColor={carColors.accent}
            maximumTrackTintColor={carColors.line}
            thumbTintColor={carColors.accent}
            onSlidingStart={setSeek}
            onValueChange={value => { setSeek(previous => previous == null ? previous : value) }}
            onSlidingComplete={value => {
              setSeek(null)
              global.app_event.setProgress(value)
            }}
          />
        : <View style={styles.progressBar}><View style={[styles.progressFill, { width: `${fraction * 100}%` }]} /></View>}
      {showTimes ? <Text style={styles.time}>{progress.nowPlayTimeStr} / {progress.maxPlayTimeStr}</Text> : null}
    </View>
  )
}

export function Transport({ showTrack, showTimes, onNowPlaying }: { showTrack: boolean, showTimes: boolean, onNowPlaying: () => void }) {
  const track = usePlayerMusicInfo()
  const playing = useIsPlay()
  const { musicInfo } = usePlayMusicInfo()
  const favorites = useCarList(LIST_IDS.LOVE)
  const favoriteId = musicInfo && ('progress' in musicInfo ? musicInfo.metadata.musicInfo.id : musicInfo.id)
  const isFavorite = !!favoriteId && favorites.tracks.some(item => item.id === favoriteId)
  const disabled = !track.id
  return (
    <View style={styles.transport}>
      <View style={styles.controls}>
        <CarButton label="上一首" icon="prevMusic" iconOnly disabled={disabled} onPress={() => { void playPrev() }} />
        <CarButton label={playing ? '暂停' : '播放'} icon={playing ? 'pause' : 'play'} iconOnly primary disabled={disabled} onPress={togglePlay} />
        <CarButton label="下一首" icon="nextMusic" iconOnly disabled={disabled} onPress={() => { void playNext() }} />
        <CarButton label={isFavorite ? '取消收藏' : '收藏歌曲'} icon="love" iconOnly selected={isFavorite} disabled={disabled || favorites.loading || favorites.error} onPress={isFavorite ? uncollectMusic : collectMusic} />
      </View>
      <View style={styles.transportMedia}>
        {showTrack
          ? <CarButton label={track.name || '播放页'} icon="album" onPress={onNowPlaying} style={styles.miniTrack} />
          : null}
        <Timeline key={track.id ?? ''} enabled={!disabled} showTimes={showTimes} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  playerBody: { gap: 12, paddingBottom: 12, flexGrow: 1 },
  playerColumns: { flexDirection: 'row', alignItems: 'stretch' },
  card: { borderRadius: 18, backgroundColor: carColors.surface, padding: 14, gap: 12, minWidth: 0 },
  column: { flex: 1 },
  lyricCard: { flex: 1, justifyContent: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroStack: { flexDirection: 'column', alignItems: 'flex-start' },
  cover: { width: 78, height: 78, borderRadius: 12, overflow: 'hidden', backgroundColor: carColors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  largeCover: { width: 118, height: 118 },
  heroTitle: { gap: 5, flex: 1, minWidth: 0 },
  heroTitleStack: { gap: 5, width: '100%' },
  title: { color: carColors.text, fontSize: 27, fontWeight: '800' },
  artist: { color: carColors.muted, fontSize: 17 },
  muted: { color: carColors.muted, fontSize: 15 },
  eyebrow: { color: carColors.muted, fontSize: 14, fontWeight: '700' },
  activeLyric: { color: carColors.accent, fontSize: 26, fontWeight: '700' },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  transport: { backgroundColor: carColors.rail, borderTopColor: carColors.line, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', padding: 8, gap: 8 },
  transportMedia: { flex: 1, minWidth: 86, paddingHorizontal: 4, gap: 2 },
  controls: { flexDirection: 'row', gap: 5 },
  miniTrack: { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: 'transparent' },
  timeline: { justifyContent: 'center', minHeight: 24 },
  slider: { width: '100%', height: 38 },
  progressBar: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: carColors.line },
  progressFill: { height: '100%', backgroundColor: carColors.accent },
  time: { textAlign: 'right', color: carColors.muted, fontVariant: ['tabular-nums'], fontSize: 13 },
})
