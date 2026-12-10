import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import Source from '@/screens/Home/Views/Setting/settings/Basic/Source'
import Backup from '@/screens/Home/Views/Setting/settings/Backup'
import { CarButton, CarHeader, carColors } from './ui'

const carSettingsTabs = [
  { id: 'player', label: '播放设置' },
  { id: 'source', label: '音源管理' },
  { id: 'backup', label: '备份与导入' },
] as const

const modes = [
  { id: 'listLoop', label: '列表循环', icon: 'list-loop' },
  { id: 'random', label: '随机播放', icon: 'list-random' },
  { id: 'singleLoop', label: '单曲循环', icon: 'single-loop' },
  { id: 'list', label: '顺序播放', icon: 'list-order' },
] as const

export default function CarSettings({ compact }: { compact: boolean }) {
  const theme = useTheme()
  const [section, setSection] = useState<typeof carSettingsTabs[number]['id']>('player')
  const mode = useSettingValue('player.togglePlayMethod')
  const saveTime = useSettingValue('player.isSavePlayTime')
  return (
    <>
      <CarHeader title="车机设置" compact={compact} />
      <ScrollView horizontal style={styles.tabScroller} contentContainerStyle={styles.buttons}>
        {carSettingsTabs.map(item => <CarButton key={item.id} label={item.label} selected={section === item.id} onPress={() => { setSection(item.id) }} />)}
      </ScrollView>
      <ScrollView key={section} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.contents}>
        {section === 'player'
          ? <View style={styles.panel}>
              <Text style={styles.title}>播放顺序</Text>
              <View style={[styles.buttons, styles.wrap]}>
                {modes.map(item => <CarButton key={item.id} icon={item.icon} label={item.label} selected={mode === item.id} onPress={() => { updateSetting({ 'player.togglePlayMethod': item.id }) }} />)}
              </View>
              <View style={styles.option}>
                <CarButton label={saveTime ? '记住进度：开' : '记住进度：关'} selected={saveTime} onPress={() => { updateSetting({ 'player.isSavePlayTime': !saveTime }) }} />
              </View>
              <Text style={styles.note}>搜索输入、导入文件和切换音源建议在停车时操作。</Text>
            </View>
          : <View style={[styles.panel, { backgroundColor: theme['c-content-background'] }]}>
              {section === 'source' ? <Source /> : <Backup />}
            </View>}
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  tabScroller: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  buttons: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  option: { alignItems: 'flex-start' },
  contents: { paddingBottom: 10 },
  panel: { padding: 14, gap: 12, borderRadius: 12, backgroundColor: carColors.surface },
  title: { color: carColors.text, fontSize: 20, fontWeight: '700' },
  note: { color: carColors.muted, fontSize: 15 },
})
