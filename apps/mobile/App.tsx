import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import * as Device from "expo-device";
import NetInfo from "@react-native-community/netinfo";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ActiveRunSessionProvider } from "./providers/ActiveRunSessionProvider";
import { AuthSessionProvider, useAuthSession } from "./providers/AuthSessionProvider";
import { ActiveRunScreen } from "./screens/ActiveRunScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { DashboardScreen } from "./screens/DashboardScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { RunDetailScreen } from "./screens/RunDetailScreen";
import { SocialScreen } from "./screens/SocialScreen";
import { UpgradeScreen } from "./screens/UpgradeScreen";
import { registerPushToken, syncPendingRuns } from "./utils/api";
import { colors, radius } from "./theme";

type Tab = "run" | "detail" | "dashboard" | "profile" | "social" | "upgrade";

const TABS: { id: Tab; label: string; icon: string; iconActive: string }[] = [
  { id: "run",       label: "Corrida",   icon: "flame-outline",       iconActive: "flame" },
  { id: "detail",    label: "Última",    icon: "time-outline",         iconActive: "time" },
  { id: "dashboard", label: "Stats",     icon: "stats-chart-outline",  iconActive: "stats-chart" },
  { id: "social",    label: "Social",    icon: "people-outline",       iconActive: "people" },
  { id: "profile",   label: "Perfil",    icon: "person-outline",       iconActive: "person" },
  { id: "upgrade",   label: "Premium",   icon: "star-outline",         iconActive: "star" },
];

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <AuthSessionProvider>
        <AppContent />
      </AuthSessionProvider>
    </SafeAreaView>
  );
}

function AppContent() {
  const { isReady, isAuthenticated, getValidAccessToken } = useAuthSession();
  const [tab, setTab] = useState<Tab>("run");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        void syncPendingRuns(getValidAccessToken)
          .then((count) => {
            if (count > 0) setSyncMessage(`${count} corrida(s) sincronizada(s).`);
          })
          .catch(() => undefined);
      }
    });
    return () => { unsub(); };
  }, [getValidAccessToken]);

  useEffect(() => {
    void (async () => {
      if (!Device.isDevice) return;
      if (Constants.appOwnership === "expo") return;
      try {
        const Notifications = await import("expo-notifications");
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== "granted") return;
        const tokenResponse = await Notifications.getExpoPushTokenAsync();
        const token = await getValidAccessToken();
        await registerPushToken(token, tokenResponse.data);
      } catch {
        // best-effort
      }
    })();
  }, [getValidAccessToken]);

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <ActiveRunSessionProvider>
      <View style={styles.root}>
        {syncMessage ? (
          <View style={styles.syncBanner}>
            <Text style={styles.syncText}>{syncMessage}</Text>
          </View>
        ) : null}

        <View style={styles.body}>
          {tab === "run"       ? <ActiveRunScreen />  : null}
          {tab === "detail"    ? <RunDetailScreen />  : null}
          {tab === "dashboard" ? <DashboardScreen />  : null}
          {tab === "profile"   ? <ProfileScreen />    : null}
          {tab === "social"    ? <SocialScreen />     : null}
          {tab === "upgrade"   ? <UpgradeScreen />    : null}
        </View>

        {/* Glass tab bar */}
        <View style={styles.tabBarContainer}>
          <View style={styles.tabBarOverlay} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabBarContent}
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  style={styles.tabItem}
                  onPress={() => setTab(t.id)}
                >
                  <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}>
                    <Ionicons
                      name={(active ? t.iconActive : t.icon) as any}
                      size={22}
                      color={active ? colors.accent : colors.textTertiary}
                    />
                  </View>
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </ActiveRunSessionProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  syncBanner: {
    backgroundColor: colors.accentDim,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.accent,
  },
  syncText: {
    color: colors.accent,
    fontSize: 13,
    textAlign: "center",
  },
  body: {
    flex: 1,
    paddingBottom: 72,
  },
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 72,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    overflow: "hidden",
  },
  tabBarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  tabBarContent: {
    flexDirection: "row",
    paddingHorizontal: 8,
    alignItems: "center",
    height: 72,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    gap: 3,
  },
  tabIconWrap: {
    width: 36,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
  },
  tabIconWrapActive: {
    backgroundColor: colors.accentDim,
  },
  tabLabel: {
    color: colors.textTertiary,
    fontSize: 10,
    fontWeight: "500",
  },
  tabLabelActive: {
    color: colors.accent,
    fontWeight: "600",
  },
});
