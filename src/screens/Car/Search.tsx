import { useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { LIST_IDS } from '@/config/constant'
import { addListMusics } from '@/core/list'
import { playListById } from '@/core/player/player'
import { search } from '@/core/search/music'
import { useI18n } from '@/lang'
import { usePlayerMusicInfo } from '@/store/player/hook'
import searchState, { type Source } from '@/store/search/music/state'
import { useSettingValue } from '@/store/setting/hook'
import settingState from '@/store/setting/state'
import { toast } from '@/utils/tools'
import { CarButton, CarHeader, CarNotice, TrackRow, carColors } from './ui'

type Status = 'idle' | 'loading' | 'done' | 'error'

export default function CarSearch({ compact, onPlayback }: { compact: boolean, onPlayback: () => void }) {
  const t = useI18n()
  const sourceNameType = useSettingValue('common.sourceNameType')
  const track = usePlayerMusicInfo()
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [source, setSource] = useState<Source>('all')
  const [status, setStatus] = useState<Status>('idle')
  const [tracks, setTracks] = useState<LX.Music.MusicInfoOnline[]>([])
  const [nextPage, setNextPage] = useState<number | null>(null)
  const [focused, setFocused] = useState(false)
  const revision = useRef(0)
  const playing = useRef(false)

  useEffect(() => () => { revision.current += 1 }, [])

  const load = async(query: string, provider: Source, page: number) => {
    const request = ++revision.current
    if (page === 1) {
      setSubmitted(query)
      setTracks([])
      setNextPage(null)
    }
    setStatus('loading')
    try {
      const results = await search(query, page, provider)
      if (request !== revision.current) return
      setTracks(results)
      setNextPage(page < (searchState.listInfos[provider]?.maxPage ?? 0) ? page + 1 : null)
      setStatus('done')
    } catch {
      if (request === revision.current) setStatus('error')
    }
  }

  const submit = () => {
    const query = input.trim()
    if (!query || (query === submitted && status === 'loading')) return
    Keyboard.dismiss()
    void load(query, source, 1)
  }

  const changeSource = (nextSource: Source) => {
    if (source === nextSource) return
    setSource(nextSource)
    if (!submitted) return
    void load(submitted, nextSource, 1)
  }

  const play = async(item: LX.Music.MusicInfoOnline) => {
    if (playing.current) return
    playing.current = true
    try {
      await addListMusics(LIST_IDS.DEFAULT, [item], settingState.setting['list.addMusicLocationType'])
      await playListById(LIST_IDS.DEFAULT, item.id)
      onPlayback()
    } catch {
      toast('无法开始播放，请稍后重试')
    } finally {
      playing.current = false
    }
  }

  const sources = ['all' as const, ...searchState.sources.filter(item => item !== 'all')]
  return (
    <>
      <CarHeader title="搜索音乐" compact={compact} />
      <View style={styles.searchLine}>
        <TextInput
          accessibilityLabel="搜索歌曲或歌手"
          style={[styles.input, focused && styles.focused]}
          value={input}
          onChangeText={setInput}
          onFocus={() => { setFocused(true) }}
          onBlur={() => { setFocused(false) }}
          returnKeyType="search"
          maxLength={120}
          onSubmitEditing={submit}
          selectTextOnFocus
          underlineColorAndroid="transparent"
          placeholder="输入歌曲或歌手"
          placeholderTextColor={carColors.muted}
        />
        <CarButton label="搜索" icon="search-2" primary disabled={!input.trim()} onPress={submit} />
      </View>
      <ScrollView horizontal style={styles.filters} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
        {sources.map(item => <CarButton key={item} label={item === 'all' ? '全部平台' : t(`source_${sourceNameType}_${item}`)} selected={source === item} onPress={() => { changeSource(item) }} />)}
      </ScrollView>
      <FlatList
        data={tracks}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.results}
        renderItem={({ item }) => <TrackRow track={item} active={track.id === item.id} detail={t(`source_${sourceNameType}_${item.source}`)} onPress={() => { void play(item) }} />}
        ListEmptyComponent={
          status === 'error' ? <CarNotice title="搜索失败" detail="检查车机网络后重试。"><CarButton label="重试" onPress={() => { void load(submitted, source, 1) }} /></CarNotice>
            : status === 'loading' ? <CarNotice title="正在搜索…" />
              : status === 'done' ? <CarNotice title="没有找到歌曲" detail="可以更换关键字或搜索平台。" />
                : <CarNotice title="想听什么？" detail="输入歌曲名或歌手名开始搜索。" />
        }
        ListFooterComponent={tracks.length && nextPage != null
          ? <CarButton label={status === 'loading' ? '加载中…' : status === 'error' ? '重试加载' : '加载更多'} disabled={status === 'loading'} onPress={() => { void load(submitted, source, nextPage) }} />
          : null}
      />
    </>
  )
}

const styles = StyleSheet.create({
  searchLine: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 54, borderWidth: 2, borderColor: carColors.line, borderRadius: 12, color: carColors.text, backgroundColor: carColors.surface, fontSize: 18, paddingHorizontal: 12 },
  focused: { borderColor: carColors.accent },
  filters: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chips: { gap: 6 },
  results: { gap: 7, flexGrow: 1, paddingBottom: 8 },
})
