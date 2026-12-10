import { useState } from 'react'
import { FlatList, ScrollView, StyleSheet } from 'react-native'
import { LIST_IDS } from '@/config/constant'
import { addListMusics } from '@/core/list'
import { playListById } from '@/core/player/player'
import { buildLocalMusicInfo, buildLocalMusicInfoByFilePath } from '@/screens/Home/Views/Mylist/MyList/listAction'
import { useMyList } from '@/store/list/hook'
import { usePlayerMusicInfo } from '@/store/player/hook'
import settingState from '@/store/setting/state'
import { stat } from '@/utils/fs'
import { readMetadata } from '@/utils/localMediaMetadata'
import { pickCarAudioFile } from '@/utils/nativeModules/utils'
import { toast } from '@/utils/tools'
import { CarButton, CarHeader, CarNotice, TrackRow } from './ui'
import { useCarList } from './useCarList'

export default function CarLibrary({ compact, onPlayback }: { compact: boolean, onPlayback: () => void }) {
  const lists = useMyList()
  const [selected, setSelected] = useState<string>(LIST_IDS.LOVE)
  const [picking, setPicking] = useState(false)
  const id = lists.some(list => list.id === selected) ? selected : LIST_IDS.LOVE
  const { tracks, loading, error } = useCarList(id)
  const track = usePlayerMusicInfo()

  const openFile = async() => {
    if (picking) return
    setPicking(true)
    try {
      const uri = await pickCarAudioFile()
      if (!uri) return
      const file = await stat(uri)
      const metadata = await readMetadata(uri).catch(() => null)
      const item = metadata?.name ? buildLocalMusicInfo(uri, metadata) : buildLocalMusicInfoByFilePath({ ...file, path: uri })
      item.name ||= file.name
      await addListMusics(LIST_IDS.DEFAULT, [item], settingState.setting['list.addMusicLocationType'])
      await playListById(LIST_IDS.DEFAULT, item.id)
      setSelected(LIST_IDS.DEFAULT)
      onPlayback()
    } catch {
      toast('打不开文件；也可以在车机文件管理器中选择用 LX Music 车机版打开。')
    } finally {
      setPicking(false)
    }
  }

  return (
    <>
      <CarHeader
        title="我的歌单"
        compact={compact}
        action={<CarButton label="打开本地音乐" icon="add_folder" disabled={picking} onPress={() => { void openFile() }} />}
      />
      <ScrollView horizontal style={styles.filters} contentContainerStyle={styles.chips}>
        {lists.map(list => <CarButton key={list.id} label={list.name} selected={list.id === id} onPress={() => { setSelected(list.id) }} />)}
      </ScrollView>
      <FlatList
        key={id}
        data={tracks}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.results}
        renderItem={({ item }) => <TrackRow track={item} active={track.id === item.id} onPress={() => {
          void playListById(id, item.id).then(onPlayback).catch(() => { toast('无法开始播放，请稍后重试') })
        }} />}
        ListEmptyComponent={
          error ? <CarNotice title="歌单加载失败" detail="切换歌单后重试。" />
            : loading ? <CarNotice title="正在加载歌单…" />
              : <CarNotice title="这个歌单还没有歌曲" detail={id === LIST_IDS.LOVE ? '播放时可以点击心形按钮收藏。' : '可以从搜索结果播放，或打开本地音乐。'} />
        }
      />
    </>
  )
}

const styles = StyleSheet.create({
  filters: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chips: { gap: 6, paddingTop: 4 },
  results: { gap: 7, flexGrow: 1, paddingBottom: 8 },
})
