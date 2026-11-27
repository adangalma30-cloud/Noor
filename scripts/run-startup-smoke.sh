#!/usr/bin/env bash
# Compiles the real startup modules (src/lib/store.ts, src/lib/startup.ts) and
# runs scripts/startup-smoke.test.cjs against them with stubbed AsyncStorage.
set -euo pipefail
cd "$(dirname "$0")/.."

SMOKE=.smoke
rm -rf "$SMOKE/lib" "$SMOKE/types.js" "$SMOKE/node_modules"
mkdir -p "$SMOKE/node_modules/react" "$SMOKE/node_modules/@react-native-async-storage/async-storage" \
  "$SMOKE/node_modules/expo-notifications" "$SMOKE/node_modules/expo-modules-core"

cat > "$SMOKE/node_modules/react/index.js" << 'EOF'
exports.useSyncExternalStore = function () { throw new Error('hooks not available in smoke test'); };
EOF
echo '{"name":"react","version":"0.0.0","main":"index.js"}' > "$SMOKE/node_modules/react/package.json"

cat > "$SMOKE/node_modules/@react-native-async-storage/async-storage/index.js" << 'EOF'
const store = {
  async getItem(key) {
    const b = globalThis.__AS_BEHAVIOR__ || 'ok';
    if (b === 'reject') throw new Error('storage offline');
    if (b === 'hang') return new Promise(() => {});
    return (globalThis.__AS_DATA__ || {})[key] ?? null;
  },
  async setItem() {},
};
module.exports = store;
module.exports.default = store;
EOF
echo '{"name":"@react-native-async-storage/async-storage","version":"0.0.0","main":"index.js"}' \
  > "$SMOKE/node_modules/@react-native-async-storage/async-storage/package.json"

# Notification scheduling is exercised only on device; module-load stubs keep
# the startup tree requireable (0.0.5 adds reminders + widget sync to startup).
cat > "$SMOKE/node_modules/expo-notifications/index.js" << 'EOF'
exports.SchedulableTriggerInputTypes = { DATE: 'date', TIME_INTERVAL: 'timeInterval' };
exports.AndroidImportance = { HIGH: 4, DEFAULT: 3 };
exports.setNotificationHandler = function () {};
exports.setNotificationChannelAsync = async function () {};
exports.requestPermissionsAsync = async function () { return { status: 'granted' }; };
exports.getPermissionsAsync = async function () { return { status: 'granted' }; };
exports.scheduleNotificationAsync = async function () { return 'stub'; };
exports.cancelAllScheduledNotificationsAsync = async function () {};
exports.getAllScheduledNotificationsAsync = async function () { return []; };
EOF
echo '{"name":"expo-notifications","version":"0.0.0","main":"index.js"}' > "$SMOKE/node_modules/expo-notifications/package.json"

cat > "$SMOKE/node_modules/expo-modules-core/index.js" << 'EOF'
exports.Platform = { OS: 'web' };
exports.requireNativeModule = function () { return {}; };
exports.requireOptionalNativeModule = function () { return null; };
EOF
echo '{"name":"expo-modules-core","version":"0.0.0","main":"index.js"}' > "$SMOKE/node_modules/expo-modules-core/package.json"

npx tsc src/lib/startup.ts --ignoreConfig --module commonjs --target es2020 \
  --moduleResolution node10 --ignoreDeprecations 6.0 --esModuleInterop --skipLibCheck --outDir "$SMOKE"

node scripts/startup-smoke.test.cjs

# Cycle guard (0.0.5): the reminder/store modules must load in ANY require order.
# (A store <-> reminders cycle once crashed the app when a route loaded first.)
npx tsc src/lib/reminders.ts --ignoreConfig --module commonjs --target es2020 \
  --moduleResolution node10 --ignoreDeprecations 6.0 --esModuleInterop --skipLibCheck --outDir "$SMOKE"
node -e "require('./.smoke/lib/reminders.js'); require('./.smoke/lib/store.js'); console.log('cycle-guard order A (reminders first): OK');"
node -e "require('./.smoke/lib/store.js'); require('./.smoke/lib/reminders.js'); console.log('cycle-guard order B (store first): OK');"
