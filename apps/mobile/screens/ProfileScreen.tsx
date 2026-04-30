import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { createAvatarUploadUrl, updateMyProfile, uploadFileToSignedUrl } from "../utils/api";

export function ProfileScreen() {
  const auth = useAuthSession();
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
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
      setMessage("Foto atualizada com sucesso.");
    } catch (e) {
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
      const next = await updateMyProfile(token, { name: name.trim() || undefined, bio: bio.trim() || undefined });
      setName(next.name);
      setBio(next.bio ?? "");
      if (next.avatarUrl) setAvatarUrl(next.avatarUrl);
      setMessage("Perfil atualizado.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Falha ao atualizar perfil.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Perfil</Text>
      <View style={styles.card}>
        {avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatar} /> : <View style={styles.avatarPlaceholder} />}
        <Pressable style={styles.btnSecondary} onPress={() => void handlePickAndUpload()} disabled={loading}>
          <Text style={styles.btnSecondaryText}>{loading ? "Enviando..." : "Escolher foto"}</Text>
        </Pressable>
      </View>

      <TextInput
        value={name}
        onChangeText={setName}
        style={styles.input}
        placeholder="Nome"
        placeholderTextColor="#6b7280"
      />
      <TextInput
        value={bio}
        onChangeText={setBio}
        style={[styles.input, styles.bioInput]}
        placeholder="Bio"
        placeholderTextColor="#6b7280"
        multiline
      />
      <Pressable style={styles.btn} onPress={() => void handleSaveProfile()} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Salvando..." : "Salvar perfil"}</Text>
      </Pressable>
      {message ? <Text style={styles.msg}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 20, gap: 12 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  card: { backgroundColor: "#1f2937", borderRadius: 12, padding: 14, gap: 10, alignItems: "center" },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  avatarPlaceholder: { width: 88, height: 88, borderRadius: 44, backgroundColor: "#374151" },
  input: {
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "#f9fafb",
    backgroundColor: "#111827",
  },
  bioInput: { minHeight: 90, textAlignVertical: "top" },
  btn: { backgroundColor: "#10b981", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  btnSecondary: { borderWidth: 1, borderColor: "#4b5563", borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 },
  btnSecondaryText: { color: "#d1d5db", fontWeight: "600" },
  msg: { color: "#9ca3af", fontSize: 13, textAlign: "center" },
});
