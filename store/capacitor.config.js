/* Capacitor's settings. Names and ids come from app.json.
   There is no server.url here on purpose: the app only ever loads the files packed inside it (tests/store.py checks this). */
const app = require("./app.json");
module.exports = {
  appId: app.appId,
  appName: app.name,
  webDir: "www",
  backgroundColor: "#0E1726",
  loggingBehavior: "debug",
  android: { minWebViewVersion: 90 },
  ios: { contentInset: "never", scheme: "App" },
  plugins: {
    LocalNotifications: { smallIcon: "ic_stat_klaar", iconColor: "#0A6B34" },
    SystemBars: { insetsHandling: "native", initialViewportFitValueHint: "cover", style: "DEFAULT" }
  }
};
