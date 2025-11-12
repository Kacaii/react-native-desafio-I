import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Item = { id: number; name: string; cost: number };
const API_BASE = "https://pokeapi.co/api/v2/item";

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  async function loadItems() {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}?limit=100`);
      const data = await res.json();

      // Fetch details for each item to get cost information
      const itemsWithDetails = await Promise.all(
        data.results.map(async (item: any, index: number) => {
          try {
            const detailRes = await fetch(item.url);
            const detailData = await detailRes.json();
            return {
              id: index + 1,
              name: item.name,
              cost: detailData.cost || 0,
              url: item.url,
            };
          } catch (error) {
            return {
              id: index + 1,
              name: item.name,
              cost: 0,
              url: item.url,
            };
          }
        }),
      );

      setItems(itemsWithDetails);
    } catch (error) {
      console.error("Error loading items:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function handleRefresh() {
    setRefreshing(true);
    setQuery("");
    loadItems();
  }

  async function searchItem() {
    if (!query.trim()) {
      loadItems();
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/${query.toLowerCase()}`);

      if (!res.ok) {
        throw new Error("Item not found");
      }

      const data = await res.json();

      // Convert single item to array format for consistent rendering
      setItems([
        {
          id: data.id,
          name: data.name,
          cost: data.cost || 0,
        },
      ]);
    } catch (error) {
      console.error("Error searching item:", error);
      setItems([]); // Clear results if search fails
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  const filteredItems = query
    ? items.filter((i) => i.name.toLowerCase().includes(query.toLowerCase()))
    : items;

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.muted}>Carregando...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <TextInput
        placeholder="Buscar item por nome"
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={searchItem}
        style={styles.input}
        returnKeyType="search"
      />

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => String(item.id)}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        ListEmptyComponent={
          <Text style={[styles.muted, { textAlign: "center", marginTop: 20 }]}>
            {query ? "Nenhum item encontrado." : "Nenhum item carregado."}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {item.name.charAt(0).toUpperCase() + item.name.slice(1)}
            </Text>
            <Text style={styles.cardBody}>Custo: {item.cost} ₽</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F6F7F9" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  muted: { color: "#666" },

  input: {
    margin: 16,
    backgroundColor: "#FFF",
    padding: 12,
    borderRadius: 10,
    borderColor: "#DDD",
    borderWidth: StyleSheet.hairlineWidth,
  },

  card: {
    backgroundColor: "#FFF",
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 12,
    borderRadius: 10,
    borderColor: "#EEE",
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTitle: { fontWeight: "700", marginBottom: 4, fontSize: 16 },
  cardBody: { color: "#444" },
});
