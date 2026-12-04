// "Nutrition" mode: food search / barcode scan with portion sizes, today's log, and the meal plan.
import React, { useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { GhostButton, LabeledInput, OptionChip, PrimaryButton, SectionCard } from "../../components/ui";
import { toLocalDayKey, localDateKey } from "../../engine/dates";
import {
  buildBarcodeUrl,
  describeFoodLookupError,
  FoodSearchResult,
  FoodServiceError,
  normalizeBarcodeProduct,
  parsePortionGrams,
  PORTION_PRESETS_G,
  scaleFoodToPortion
} from "../../engine/food";
import { useApp } from "../../store/AppContext";
import { useProgressStyles } from "./styles";
import { useFoodSearch } from "./useFoodSearch";

type Props = { onNote: (note: string) => void };

export const NutritionPanel = ({ onNote }: Props) => {
  const { state, dietPlan, palette, logFood, removeFoodLog } = useApp();
  const styles = useProgressStyles();
  const search = useFoodSearch();
  const [selected, setSelected] = useState<FoodSearchResult | null>(null);
  const [portionText, setPortionText] = useState("100");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const scanLockRef = useRef(false);

  const todayKey = localDateKey();
  const todaysLog = state.foodLogs.filter((entry) => toLocalDayKey(entry.loggedAt) === todayKey);
  const portionGrams = parsePortionGrams(portionText);
  const preview = selected && portionGrams ? scaleFoodToPortion(selected, portionGrams) : null;

  const selectFood = (food: FoodSearchResult) => {
    setSelected(food);
    setPortionText("100");
  };

  const logSelected = () => {
    if (!preview) return;
    logFood(preview);
    onNote(`Logged ${preview.name}: ${preview.calories} kcal, ${preview.protein} g protein.`);
    setSelected(null);
  };

  const startScanner = async () => {
    if (barcodeLoading) return;
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        search.setError("Camera permission is needed to scan food barcodes.");
        return;
      }
    }
    scanLockRef.current = false;
    search.setError("");
    setScannerOpen(true);
  };

  const lookupBarcode = async (barcode: string) => {
    setBarcodeLoading(true);
    search.setError("");
    try {
      const response = await fetch(buildBarcodeUrl(barcode));
      if (!response.ok) throw new FoodServiceError(response.status);
      const product = normalizeBarcodeProduct(await response.json(), barcode);
      if (!product) {
        search.setError(`No product found for barcode ${barcode}. Try searching by name.`);
        return;
      }
      search.showResult(product);
      selectFood(product);
      setScannerOpen(false);
      onNote(`Found ${product.name}. Choose how much you ate.`);
    } catch (err) {
      search.setError(describeFoodLookupError(err));
    } finally {
      scanLockRef.current = false;
      setBarcodeLoading(false);
    }
  };

  const onBarcodeScanned = (result: BarcodeScanningResult) => {
    if (!scannerOpen || scanLockRef.current || barcodeLoading) return;
    const barcode = result.data?.trim();
    if (!barcode) return;
    scanLockRef.current = true;
    void lookupBarcode(barcode);
  };

  return (
    <>
      <SectionCard
        title="Log food"
        subtitle={
          dietPlan
            ? `Target ${dietPlan.calories} kcal - P ${dietPlan.protein} / C ${dietPlan.carbs} / F ${dietPlan.fats}`
            : "Set up your profile to unlock a generated diet."
        }
        accent={palette.orange}
      >
        <LabeledInput
          label="Search food database"
          value={search.query}
          onChangeText={search.setQuery}
          placeholder="Chicken, paneer, yogurt..."
        />

        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <PrimaryButton
              label={barcodeLoading ? "Looking up..." : scannerOpen ? "Scanner active" : "Scan barcode"}
              onPress={() => void startScanner()}
            />
          </View>
          {scannerOpen ? (
            <View style={styles.actionItem}>
              <GhostButton
                label="Close scanner"
                onPress={() => {
                  scanLockRef.current = false;
                  setScannerOpen(false);
                }}
              />
            </View>
          ) : null}
        </View>

        {scannerOpen ? (
          <View style={styles.scannerShell}>
            <CameraView
              style={styles.scannerCamera}
              facing="back"
              onBarcodeScanned={onBarcodeScanned}
              barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"] }}
            />
            <View pointerEvents="none" style={styles.scannerOverlay}>
              <View style={styles.scannerFrame} />
              <Text style={styles.scannerHint}>
                {barcodeLoading ? "Looking up product..." : "Place the food barcode inside the frame"}
              </Text>
            </View>
          </View>
        ) : null}

        {selected ? (
          <View style={styles.portionCard}>
            <View style={styles.portionHeader}>
              <Text style={styles.cardTitle}>{selected.name}</Text>
              <Pressable onPress={() => setSelected(null)} accessibilityRole="button" accessibilityLabel="Cancel">
                <Ionicons name="close" size={20} color={palette.textMuted} />
              </Pressable>
            </View>
            <Text style={styles.copy}>How much did you eat?</Text>
            <View style={styles.chips}>
              {PORTION_PRESETS_G.map((grams) => (
                <OptionChip
                  key={grams}
                  label={`${grams} g`}
                  selected={portionGrams === grams}
                  onPress={() => setPortionText(`${grams}`)}
                />
              ))}
            </View>
            <LabeledInput label="Or type grams" value={portionText} onChangeText={setPortionText} keyboardType="numeric" />
            {preview ? (
              <Text style={styles.copy}>
                {preview.calories} kcal - P {preview.protein} g / C {preview.carbs} g / F {preview.fats} g
              </Text>
            ) : (
              <Text style={styles.errorText}>Enter a portion between 1 and 2000 g.</Text>
            )}
            <PrimaryButton
              label={preview ? `Log ${portionGrams} g` : "Log"}
              onPress={logSelected}
              tone={preview ? palette.orange : palette.textMuted}
            />
          </View>
        ) : null}

        {search.loading ? (
          <View style={styles.searchState}>
            <ActivityIndicator color={palette.orange} />
            <Text style={styles.copy}>Searching Open Food Facts...</Text>
          </View>
        ) : null}

        {!search.loading && !selected && search.results.length > 0 ? (
          <View style={styles.foodList}>
            {search.results.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => selectFood(item)}
                accessibilityRole="button"
                accessibilityLabel={`Choose ${item.name}`}
                style={({ pressed }) => [styles.searchRow, pressed ? styles.searchRowPressed : null]}
              >
                <View style={styles.foodMeta}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.copy}>
                    {item.calories} kcal - {item.protein} g protein per 100 g
                  </Text>
                </View>
                <Text style={styles.rowAction}>Choose</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {!search.loading && search.error ? <Text style={styles.errorText}>{search.error}</Text> : null}
      </SectionCard>

      <SectionCard
        title="Logged today"
        subtitle={todaysLog.length === 0 ? "Nothing logged yet today." : `${todaysLog.length} item${todaysLog.length === 1 ? "" : "s"}`}
        accent={palette.lime}
      >
        {todaysLog.map((entry) => (
          <View key={entry.loggedAt} style={styles.logRow}>
            <View style={styles.foodMeta}>
              <Text style={styles.cardTitle}>{entry.name}</Text>
              <Text style={styles.copy}>
                {entry.calories} kcal - P {entry.protein} g -{" "}
                {new Date(entry.loggedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                removeFoodLog(entry.loggedAt);
                onNote(`Removed ${entry.name}.`);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${entry.name}`}
              hitSlop={8}
            >
              <Ionicons name="trash-outline" size={20} color={palette.red} />
            </Pressable>
          </View>
        ))}
      </SectionCard>

      {dietPlan ? (
        <SectionCard title="Meal plan" subtitle="Suggested meals for your goal and food style." accent={palette.gold}>
          <View style={styles.mealWrap}>
            {dietPlan.meals.map((meal) => (
              <View key={meal.title} style={styles.mealCard}>
                <Text style={styles.cardTitle}>{meal.title}</Text>
                <Text style={styles.copy}>{meal.foods.join(" - ")}</Text>
              </View>
            ))}
          </View>
        </SectionCard>
      ) : null}
    </>
  );
};
