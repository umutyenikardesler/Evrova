import { Platform, useWindowDimensions } from 'react-native';

/** Web'de uygulama ortalanmış bu genişlikte çizilir (App.tsx). */
export const WEB_MAX_WIDTH = 480;

/** Uygulamanın çizildiği alanın genişliği: telefonda ekran genişliği, web'de en fazla WEB_MAX_WIDTH. */
export function useAppWidth() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.min(width, WEB_MAX_WIDTH) : width;
}
