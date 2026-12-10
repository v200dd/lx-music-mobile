import { useEffect, useState } from 'react'
import { getListMusics } from '@/core/list'

const noTracks: LX.Music.MusicInfo[] = []

export function useCarList(id: string) {
  const [state, setState] = useState<{ id: string, tracks: LX.Music.MusicInfo[], error: boolean }>()
  useEffect(() => {
    let revision = 0
    const refresh = () => {
      const current = ++revision
      void getListMusics(id).then(tracks => {
        if (current === revision) setState({ id, tracks: [...tracks], error: false })
      }).catch(() => {
        if (current === revision) setState({ id, tracks: noTracks, error: true })
      })
    }
    const onUpdate = (ids: string[]) => {
      if (ids.includes(id)) refresh()
    }
    global.app_event.on('myListMusicUpdate', onUpdate)
    refresh()
    return () => {
      revision += 1
      global.app_event.off('myListMusicUpdate', onUpdate)
    }
  }, [id])

  return state?.id === id ? { ...state, loading: false } : { tracks: noTracks, error: false, loading: true }
}
