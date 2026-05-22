import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { GlassButton } from "../components/GlassButton";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";
import { createAvatarUploadUrl, updateMyProfile, uploadFileToSignedUrl } from "../utils/api";

export function ProfileScreen() {
  const auth = useAuthSession();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePickAndUpload = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) throw new Error("Permissão de galeria negada.");
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const extension = asset.mimeType?.includes("png") ? "png" : "jpg";
      const contentType = asset.mimeType ?? "image/jpeg";
      const token = await auth.getValidAccessToken();
      const signed = await createAvatarUploadUrl(token, extension, contentType);
      await uploadFileToSignedUrl(signed.uploadUrl, asset.uri, contentType);
      await updateMyProfile(token, { avatarUrl: signed.publicUrl });
      setAvatarUrl(signed.publicUrl);
      setIsSuccess(true);
      setMessage("Foto atualizada.");
    } catch (e) {
      setIsSuccess(false);
      setMessage(e instanceof Error ? e.message : "Falha no upload da foto.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const token = await auth.getValidAccessToken();
      const next = await updateMyProfile(token, {
        name: name.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      setName(next.name);
      setBio(next.bio ?? "");
      if (next.avatarUrl) setAvatarUrl(next.avatarUrl);
      setIsSuccess(true);
      setMessage("Perfil atualizado.");
    } catch (e) {
      setIsSuccess(false);
      setMessage(e instanceof Error ? e.message : "Falha ao atualizar perfil.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Perfil</Text>

      {/* Avatar card */}
      <GlassCard style={styles.avatarCard}>
        <Pressable style={styles.avatarWrap} onPress={() => void handlePickAndUpload()} disabled={loading}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={36} color={colors.textTertiary} />
            </View>
          )}
          <View style={styles.avatarEditBadge}>
            <Ionicons name="camera" size={12} color="#000" />
          </View>
        </Pressable>
        <Text style={styles.avatarHint}>
          {loading ? "Enviando..." : "Toque para alterar foto"}
        </Text>
      </GlassCard>

      {/* Fields */}
      <GlassCard style={styles.fieldsCard}>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Nome</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={styles.input}
            placeholder="Seu nome"
            placeholderTextColor={colors.textTertiary}
          />
        </View>
        <View style={styles.separator} />
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            style={[styles.input, styles.bioInput]}
            placeholder="Fale sobre você"
            placeholderTextColor={colors.textTertiary}
            multiline
          />
        </View>
      </GlassCard>

      {message ? (
        <Text style={[styles.message, isSuccess ? styles.messageSuccess : styles.messageError]}>
          {message}
        </Text>
      ) : null}

      <GlassButton
        label="Salvar perfil"
        onPress={() => void handleSaveProfile()}
        loading={loading}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  title: { color: colors.textPrimary, fontSize: 34, fontWeight: "700", letterSpacing: -0.5 },
  avatarCard: { alignItems: "center", gap: spacing.sm },
  avatarWrap: { position: "relative" },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEditBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.bg,
  },
  avatarHint: { color: colors.textTertiary, fontSize: 13 },
  fieldsCard: { gap: spacing.sm },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    color: colors.textTertiary,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  separator: {
    height: 0.5,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  input: {
    color: colors.textPrimary,
    fontSize: 16,
    paddingVertical: 6,
  },
  bioInput: { minHeight: 80, textAlignVertical: "top" },
  message: { fontSize: 13, textAlign: "center" },
  messageSuccess: { color: colors.accent },
  messageError: { color: colors.danger },
});
