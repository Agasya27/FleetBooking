import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, fonts, radii, spacing } from '../theme.js';

/**
 * Lightweight OpenStreetMap embed (no Google API key).
 * Shows mock driver coordinates after accept / status updates.
 */
export function DriverMap({ lat, lng, label = 'Driver (mock)' }) {
  const html = useMemo(() => {
    const safeLat = Number(lat);
    const safeLng = Number(lng);
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #e8eef2; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([${safeLat}, ${safeLng}], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    }).addTo(map);
    L.marker([${safeLat}, ${safeLng}]).addTo(map)
      .bindPopup(${JSON.stringify(label)}).openPopup();
  </script>
</body>
</html>`;
  }, [lat, lng, label]);

  if (lat == null || lng == null) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.caption}>Driver location · OpenStreetMap (mock GPS)</Text>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.map}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  caption: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.muted,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  map: {
    height: 220,
    backgroundColor: colors.canvasDeep,
  },
});
