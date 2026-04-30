import { StatusBar } from "expo-status-bar";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { ActiveRunSessionProvider } from "./providers/ActiveRunSessionProvider";
import { AuthSessionProvider, useAuthSession } from "./providers/AuthSessionProvider";
import { ActiveRunScreen } from "./screens/ActiveRunScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { DashboardScreen } from "./screens/DashboardScreen";
import { HomeGPSDemo } from "./screens/HomeGPSDemo";
import { ProfileScreen } from "./screens/ProfileScreen";
import { PublicProfileScreen } from "./screens/PublicProfileScreen";
import { RunDetailScreen } from "./screens/RunDetailScreen";
import { SocialScreen } from "./screens/SocialScreen";
import { UpgradeScreen } from "./screens/UpgradeScreen";
import { registerPushToken, syncPendingRuns } from "./utils/api";

type Tab = "run" | "detail" | "dashboard" | "profile" | "public" | "social" | "upgrade" | "demo";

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
            if (count > 0) setSyncMessage(`${count} corrida(s) pendente(s) sincronizada(s).`);
          })
          .catch(() => undefined);
      }
    });
    return () => {
      unsub();
    };
  }, [getValidAccessToken]);

  useEffect(() => {
    void (async () => {
      if (!Device.isDevice) return;
      try {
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
        // Push registration is best-effort and should not block app usage.
      }
    })();
  }, [getValidAccessToken]);

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Carregando sessão...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <ActiveRunSessionProvider>
      <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, tab === "run" && styles.tabActive]}
            onPress={() => setTab("run")}
          >
            <Text style={[styles.tabText, tab === "run" && styles.tabTextActive]}>Corrida</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "detail" && styles.tabActive]}
            onPress={() => setTab("detail")}
          >
            <Text style={[styles.tabText, tab === "detail" && styles.tabTextActive]}>Última</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "dashboard" && styles.tabActive]}
            onPress={() => setTab("dashboard")}
          >
            <Text style={[styles.tabText, tab === "dashboard" && styles.tabTextActive]}>Dashboard</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "profile" && styles.tabActive]}
            onPress={() => setTab("profile")}
          >
            <Text style={[styles.tabText, tab === "profile" && styles.tabTextActive]}>Perfil</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "public" && styles.tabActive]}
            onPress={() => setTab("public")}
          >
            <Text style={[styles.tabText, tab === "public" && styles.tabTextActive]}>Público</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "demo" && styles.tabActive]}
            onPress={() => setTab("demo")}
          >
            <Text style={[styles.tabText, tab === "demo" && styles.tabTextActive]}>GPS demo</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "social" && styles.tabActive]}
            onPress={() => setTab("social")}
          >
            <Text style={[styles.tabText, tab === "social" && styles.tabTextActive]}>Social</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "upgrade" && styles.tabActive]}
            onPress={() => setTab("upgrade")}
          >
            <Text style={[styles.tabText, tab === "upgrade" && styles.tabTextActive]}>Premium</Text>
          </Pressable>
      </View>
      <View style={styles.body}>
        {syncMessage ? <Text style={styles.syncText}>{syncMessage}</Text> : null}
        {tab === "run" ? <ActiveRunScreen /> : null}
        {tab === "detail" ? <RunDetailScreen /> : null}
        {tab === "dashboard" ? <DashboardScreen /> : null}
        {tab === "profile" ? <ProfileScreen /> : null}
        {tab === "public" ? <PublicProfileScreen /> : null}
        {tab === "social" ? <SocialScreen /> : null}
        {tab === "upgrade" ? <UpgradeScreen /> : null}
        {tab === "demo" ? <HomeGPSDemo /> : null}
      </View>
    </ActiveRunSessionProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#111827",
  },
  tabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderBottomWidth: 1,
    borderBottomColor: "#374151",
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#10b981",
  },
  tabText: {
    color: "#6b7280",
    fontSize: 15,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#f9fafb",
  },
  body: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: "#9ca3af",
    fontSize: 16,
  },
  syncText: {
    color: "#6ee7b7",
    textAlign: "center",
    fontSize: 12,
    paddingVertical: 6,
  },
});
