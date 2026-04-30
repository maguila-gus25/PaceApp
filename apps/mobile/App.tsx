import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { ActiveRunSessionProvider } from "./providers/ActiveRunSessionProvider";
import { ActiveRunScreen } from "./screens/ActiveRunScreen";
import { HomeGPSDemo } from "./screens/HomeGPSDemo";

type Tab = "run" | "demo";

export default function App() {
  const [tab, setTab] = useState<Tab>("run");

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ActiveRunSessionProvider>
        <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, tab === "run" && styles.tabActive]}
            onPress={() => setTab("run")}
          >
            <Text style={[styles.tabText, tab === "run" && styles.tabTextActive]}>Corrida</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "demo" && styles.tabActive]}
            onPress={() => setTab("demo")}
          >
            <Text style={[styles.tabText, tab === "demo" && styles.tabTextActive]}>GPS demo</Text>
          </Pressable>
        </View>
        <View style={styles.body}>{tab === "run" ? <ActiveRunScreen /> : <HomeGPSDemo />}</View>
      </ActiveRunSessionProvider>
    </SafeAreaView>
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
});
