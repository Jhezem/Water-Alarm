import { Platform } from "react-native";
import mobileAds, {
  AdEventType,
  InterstitialAd,
  TestIds,
} from "react-native-google-mobile-ads";

const INTERSTITIAL_COOLDOWN_MS = 90 * 1000;

// Reemplaza estos IDs por los reales cuando publiques en AdMob:
// - Interstitial Android: crea unidad de tipo "Interstitial" y pega el ID abajo.
// - Interstitial iOS: crea unidad de tipo "Interstitial" y pega el ID abajo.
// - Banner Android/iOS: lo mismo para unidad "Banner".
// IMPORTANTE: tambien cambia en app.json los campos:
// - expo.plugins["react-native-google-mobile-ads"].androidAppId
// - expo.plugins["react-native-google-mobile-ads"].iosAppId
const PROD_AD_UNIT_IDS = {
  interstitialAndroid: "ca-app-pub-6988057616969986/6381420259",
  interstitialIos: "ca-app-pub-xxxxxxxxxxxxxxxx/interstitial_ios",
  bannerAndroid: "ca-app-pub-6988057616969986/5068338583",
  bannerIos: "ca-app-pub-xxxxxxxxxxxxxxxx/banner_ios",
};

let hasInitializedAds = false;
let hasShownAppOpenInterstitialThisLaunch = false;
let lastInterstitialShownAt = 0;

function getInterstitialAdUnitId(): string {
  if (__DEV__) {
    return TestIds.INTERSTITIAL;
  }

  return Platform.select({
    ios: PROD_AD_UNIT_IDS.interstitialIos,
    android: PROD_AD_UNIT_IDS.interstitialAndroid,
    default: TestIds.INTERSTITIAL,
  });
}

export function getBannerAdUnitId(): string {
  if (__DEV__) {
    return TestIds.BANNER;
  }

  return Platform.select({
    ios: PROD_AD_UNIT_IDS.bannerIos,
    android: PROD_AD_UNIT_IDS.bannerAndroid,
    default: TestIds.BANNER,
  });
}

function canShowInterstitialNow(): boolean {
  const now = Date.now();
  return now - lastInterstitialShownAt >= INTERSTITIAL_COOLDOWN_MS;
}

async function showInterstitial(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  if (!canShowInterstitialNow()) {
    return false;
  }

  const interstitial = InterstitialAd.createForAdRequest(
    getInterstitialAdUnitId(),
    {
      requestNonPersonalizedAdsOnly: true,
      keywords: ["hydration", "wellness"],
    },
  );

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        unsubscribeLoaded();
        unsubscribeClosed();
        unsubscribeError();
        resolve(false);
      }
    }, 5000);

    const cleanup = () => {
      clearTimeout(timeout);
      unsubscribeLoaded();
      unsubscribeClosed();
      unsubscribeError();
    };

    const unsubscribeLoaded = interstitial.addAdEventListener(
      AdEventType.LOADED,
      () => {
        interstitial.show();
      },
    );
    const unsubscribeClosed = interstitial.addAdEventListener(
      AdEventType.CLOSED,
      () => {
        if (!settled) {
          settled = true;
          cleanup();
          lastInterstitialShownAt = Date.now();
          resolve(true);
        }
      },
    );
    const unsubscribeError = interstitial.addAdEventListener(
      AdEventType.ERROR,
      () => {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(false);
        }
      },
    );

    interstitial.load();
  });
}

export async function initializeAds(): Promise<void> {
  if (hasInitializedAds || Platform.OS === "web") {
    return;
  }

  await mobileAds().initialize();
  hasInitializedAds = true;
}

export async function showAppOpenInterstitialIfNeeded(): Promise<void> {
  if (hasShownAppOpenInterstitialThisLaunch) {
    return;
  }

  const shown = await showInterstitial();
  if (shown) {
    hasShownAppOpenInterstitialThisLaunch = true;
  }
}

export async function showSettingsSavedInterstitial(): Promise<void> {
  await showInterstitial();
}
