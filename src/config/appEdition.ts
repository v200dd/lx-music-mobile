import { NativeModules, Platform } from 'react-native'

export const isCarEdition = Platform.OS === 'android' && NativeModules.UtilsModule?.isCarEdition === true
export const appLinkPrefix = isCarEdition ? 'lxmusic-car://' : 'lxmusic://'
export const CAR_BACKGROUND = '#101720'
