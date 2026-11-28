const { existsSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");

const BUILD_VARIANTS = {
  development: {
    appName: "Soeat POS (Dev)",
    packageName: "id.soeat.pos.dev",
    scheme: "soeat-pos-dev",
    backgroundColor: "#dc2626",
  },
  preview: {
    appName: "Soeat POS (Preview)",
    packageName: "id.soeat.pos.preview",
    scheme: "soeat-pos-preview",
    backgroundColor: "#0bb7cc",
  },
  production: {
    appName: "Soeat POS",
    packageName: "id.soeat.pos",
    scheme: "soeat-pos",
    backgroundColor: "#0bb7cc",
  },
};

const EXPO_PROJECT_SLUG = "soeat-pos";
const variantName = process.env.APP_VARIANT || "production";

if (!BUILD_VARIANTS[variantName]) {
  throw new Error(
    `Invalid APP_VARIANT "${variantName}". Expected development, preview, or production.`
  );
}

const variant = BUILD_VARIANTS[variantName];
const protectedEnvKeys = new Set(Object.keys(process.env));

function loadEnvFile(fileName) {
  const filePath = resolve(__dirname, fileName);
  if (!existsSync(filePath)) return;

  for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) continue;

    const key = trimmed.slice(0, equalsIndex).trim();
    let value = trimmed.slice(equalsIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!protectedEnvKeys.has(key)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env");
loadEnvFile(`.env.${variantName}`);

const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || "./google-services.json";

module.exports = {
  expo: {
    name: variant.appName,
    slug: EXPO_PROJECT_SLUG,
    version: "0.0.1",
    orientation: "default",
    icon: "./assets/images/icon.png",
    scheme: variant.scheme,
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
      bundleIdentifier: variant.packageName,
      infoPlist: {
        NSBluetoothAlwaysUsageDescription:
          "Allow $(PRODUCT_NAME) to connect to Bluetooth receipt printers.",
        NSBluetoothPeripheralUsageDescription:
          "Allow $(PRODUCT_NAME) to connect to Bluetooth receipt printers.",
        NSLocalNetworkUsageDescription:
          "Allow $(PRODUCT_NAME) to connect to receipt printers on your local network.",
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: variant.backgroundColor,
      },
      googleServicesFile,
      permissions: [
        "android.permission.INTERNET",
        "android.permission.BLUETOOTH_SCAN",
        "android.permission.BLUETOOTH_CONNECT",
        "android.permission.BLUETOOTH",
        "android.permission.BLUETOOTH_ADMIN",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.READ_EXTERNAL_STORAGE",
      ],
      predictiveBackGestureEnabled: false,
      package: variant.packageName,
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: variant.backgroundColor,
          dark: {
            image: "./assets/images/splash-icon.png",
            backgroundColor: variant.backgroundColor,
          },
        },
      ],
      "expo-secure-store",
      "expo-localization",
      [
        "expo-image-picker",
        {
          photosPermission: "Allow $(PRODUCT_NAME) to access your photos to set product images.",
          cameraPermission: "Allow $(PRODUCT_NAME) to use your camera to take product photos.",
          microphonePermission: false,
        },
      ],
      [
        "expo-build-properties",
        {
          android: {
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            enablePngCrunchInReleaseBuilds: true,
            enableBundleCompression: true,
            usesCleartextTraffic: false,
          },
          ios: {
            privacyManifestAggregationEnabled: true,
            usePrecompiledModules: true,
          },
        },
      ],
      [
        "expo-navigation-bar",
        {
          enforceContrast: false,
          hidden: false,
        },
      ],
      "expo-status-bar",
      "expo-image",
      [
        "expo-notifications",
        {
          defaultChannel: "general",
          icon: "./assets/images/notification_icon.png",
          color: "#0bb7cc",
          sounds: ["./assets/sounds/new_order.wav"],
        },
      ],
      "expo-sharing",
      [
        "expo-media-library",
        {
          photosPermission: "Allow $(PRODUCT_NAME) to access your photos to set product images.",
          savePhotosPermission: "Allow $(PRODUCT_NAME) to save images to your photo library.",
          granularPermissions: ["photo"],
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    runtimeVersion: {
      policy: "appVersion",
    },
    extra: {
      buildVariant: variantName,
      midtransEnvironment:
        process.env.EXPO_PUBLIC_MIDTRANS_ENV ??
        (variantName === "production" ? "production" : "sandbox"),
      router: {},
      eas: {
        projectId: "0757ac22-4f65-452c-a376-ffdd8b4e290e",
      },
    },
    owner: "soeat",
    updates: {
      url: "https://u.expo.dev/0757ac22-4f65-452c-a376-ffdd8b4e290e",
      checkAutomatically: "ON_LOAD",
      fallbackToCacheTimeout: 0,
    },
  },
};
