import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { ActiveRunSessionProvider } from "./providers/ActiveRunSessionProvider";
import { AuthSessionProvider, useAuthSession } from "./providers/AuthSessionProvider";
import { ActiveRunScreen } from "./screens/ActiveRunScreen";
import { AuthScreen } from "./screens/AuthScreen";
import { HomeGPSDemo } from "./screens/HomeGPSDemo";
import { RunDetailScreen } from "./screens/RunDetailScreen";
import type { SavedRun } from "./utils/api";

type Tab = "run" | "detail" | "demo";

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
  const { isReady, isAuthenticated } = useAuthSession();
  const [tab, setTab] = useState<Tab>("run");
  const [lastSavedRun, setLastSavedRun] = useState<SavedRun | null>(null);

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
            style={[styles.tab, tab === "demo" && styles.tabActive]}
            onPress={() => setTab("demo")}
          >
            <Text style={[styles.tabText, tab === "demo" && styles.tabTextActive]}>GPS demo</Text>
          </Pressable>
      </View>
      <View style={styles.body}>
        {tab === "run" ? <ActiveRunScreen onRunSaved={setLastSavedRun} /> : null}
        {tab === "detail" ? <RunDetailScreen run={lastSavedRun} /> : null}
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
});
