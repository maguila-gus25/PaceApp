import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";
import {
  followUser,
  getFeed,
  searchUsers,
  unfollowUser,
  type FeedItem,
  type SocialUser,
} from "../utils/api";
import { formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(2)} km`;
}

export function SocialScreen() {
  const auth = useAuthSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SocialUser[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = async (cursor?: string) => {
    try {
      const token = await auth.getValidAccessToken();
      const res = await getFeed(token, cursor);
      setFeed((prev) => (cursor ? [...prev, ...res.items] : res.items));
      setNextCursor(res.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar feed.");
    }
  };

  useEffect(() => { void loadFeed(); }, []);

  const handleSearch = async () => {
    try {
      setError(null);
      const token = await auth.getValidAccessToken();
      setResults(await searchUsers(token, query.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na busca.");
    }
  };

  const handleFollowToggle = async (userId: string, follow: boolean) => {
    try {
      const token = await auth.getValidAccessToken();
      if (follow) await followUser(token, userId);
      else await unfollowUser(token, userId);
      await loadFeed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao seguir usuário.");
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Social</Text>

      {/* Search */}
      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          style={styles.input}
          placeholder="Buscar corredores..."
          placeholderTextColor={colors.textTertiary}
          returnKeyType="search"
          onSubmitEditing={() => void handleSearch()}
        />
        <Pressable style={styles.searchBtn} onPress={() => void handleSearch()}>
          <Ionicons name="search" size={18} color={colors.accent} />
        </Pressable>
      </View>

      {/* Search results */}
      {results.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resultados</Text>
          {results.map((user) => (
            <GlassCard key={user.id} style={styles.userCard}>
              <View style={styles.userRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{user.name[0]?.toUpperCase()}</Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.name}</Text>
                  <Text style={styles.userBio}>{user.bio ?? "Sem bio"}</Text>
                </View>
              </View>
              <View style={styles.followRow}>
                <Pressable
                  style={styles.followBtn}
                  onPress={() => void handleFollowToggle(user.id, true)}
                >
                  <Text style={styles.followBtnText}>Seguir</Text>
                </Pressable>
                <Pressable
                  style={styles.unfollowBtn}
                  onPress={() => void handleFollowToggle(user.id, false)}
                >
                  <Text style={styles.unfollowBtnText}>Deixar de seguir</Text>
                </Pressable>
              </View>
            </GlassCard>
          ))}
        </View>
      )}

      {/* Feed */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Feed</Text>
        {feed.length === 0 ? (
          <GlassCard>
            <Text style={styles.emptyText}>
              Siga outros corredores para ver as corridas deles aqui.
            </Text>
          </GlassCard>
        ) : null}
        {feed.map((item) => (
          <GlassCard key={item.id} style={styles.feedCard}>
            <View style={styles.feedHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.user.name[0]?.toUpperCase()}</Text>
              </View>
              <View style={styles.feedUserInfo}>
                <Text style={styles.userName}>{item.user.name}</Text>
                <Text style={styles.feedDate}>{new Date(item.createdAt).toLocaleString()}</Text>
              </View>
            </View>
            <View style={styles.feedMetrics}>
              <View style={styles.feedMetric}>
                <Text style={styles.feedMetricValue}>{formatDistance(item.distanceMeters)}</Text>
                <Text style={styles.feedMetricLabel}>distância</Text>
              </View>
              <View style={styles.feedDivider} />
              <View style={styles.feedMetric}>
                <Text style={styles.feedMetricValue}>{formatPaceMinKm(item.avgPaceSecPerKm)}</Text>
                <Text style={styles.feedMetricLabel}>pace</Text>
              </View>
            </View>
          </GlassCard>
        ))}
        {nextCursor ? (
          <Pressable style={styles.loadMoreBtn} onPress={() => void loadFeed(nextCursor)}>
            <Text style={styles.loadMoreText}>Carregar mais</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  title: { color: colors.textPrimary, fontSize: 34, fontWeight: "700", letterSpacing: -0.5 },
  searchRow: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "center",
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: 15,
  },
  searchBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.accentDim,
    borderWidth: 0.5,
    borderColor: "rgba(48,209,88,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  section: { gap: spacing.sm },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  userCard: { gap: spacing.sm },
  userRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.accentDim,
    borderWidth: 0.5,
    borderColor: "rgba(48,209,88,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.accent, fontSize: 16, fontWeight: "700" },
  userInfo: { flex: 1, gap: 2 },
  userName: { color: colors.textPrimary, fontSize: 15, fontWeight: "600" },
  userBio: { color: colors.textTertiary, fontSize: 13 },
  followRow: { flexDirection: "row", gap: spacing.sm },
  followBtn: {
    flex: 1,
    backgroundColor: colors.accentDim,
    borderRadius: radius.full,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "rgba(48,209,88,0.3)",
  },
  followBtnText: { color: colors.accent, fontSize: 13, fontWeight: "600" },
  unfollowBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  unfollowBtnText: { color: colors.textSecondary, fontSize: 13 },
  feedCard: { gap: spacing.md },
  feedHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  feedUserInfo: { flex: 1, gap: 2 },
  feedDate: { color: colors.textTertiary, fontSize: 12 },
  feedMetrics: { flexDirection: "row", alignItems: "center" },
  feedMetric: { flex: 1, alignItems: "center", gap: 2 },
  feedMetricValue: { color: colors.accent, fontSize: 18, fontWeight: "700" },
  feedMetricLabel: {
    color: colors.textTertiary,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  feedDivider: { width: 0.5, height: 28, backgroundColor: colors.border },
  loadMoreBtn: {
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  loadMoreText: { color: colors.accentBlue, fontSize: 15 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
