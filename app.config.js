// app.json'daki ayarları temel alır; build profiline göre ad ve paket adını değiştirir.
//   eas.json > build.development.env.APP_VARIANT = "development"
//     -> "Mobirota-Dev", com.tumurelsedrakiney.evrova.dev
//   diğer tüm build'ler (preview, production)
//     -> "Mobirota",     com.tumurelsedrakiney.evrova
// İki sürüm aynı telefonda yan yana kurulabilir. google-services.json her iki paketi de içerir.
const isDev = process.env.APP_VARIANT === 'development';
const suffix = isDev ? '.dev' : '';

module.exports = ({ config }) => ({
  ...config,
  name: isDev ? 'Mobirota-Dev' : 'Mobirota',
  scheme: isDev ? 'mobirota-dev' : 'mobirota',
  ios: { ...config.ios, bundleIdentifier: `com.tumurelsedrakiney.evrova${suffix}`, usesAppleSignIn: true },
  plugins: [
    ...(config.plugins ?? []),
    // Android haritası Google Maps API anahtarı ister; tanımlı değilse Android'de harita görünümü gizlenir. iOS Apple Haritalar kullanır.
    ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY
      ? [['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }]]
      : []),
    'expo-apple-authentication',
    // Google girişi: iOS client ID'nin ters hali (com.googleusercontent.apps.…); tanımlı değilse eklenmez.
    ...(process.env.GOOGLE_IOS_URL_SCHEME
      ? [['@react-native-google-signin/google-signin', { iosUrlScheme: process.env.GOOGLE_IOS_URL_SCHEME }]]
      : []),
  ],
  extra: { ...config.extra, androidMaps: !!process.env.GOOGLE_MAPS_ANDROID_API_KEY },
  android: {
    ...config.android,
    package: `com.tumurelsedrakiney.evrova${suffix}`,
    // EAS Build'de dosya, GOOGLE_SERVICES_JSON (file tipi) ortam değişkeninden gelir; yerelde kök dizindeki dosya kullanılır.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
