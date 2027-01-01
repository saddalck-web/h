import React, { useEffect, useState } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { IBMPlexSansArabic_300Light } from '@expo-google-fonts/ibm-plex-sans-arabic/300Light';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useStore } from './lib/store';
import CalculatorScreen from './screens/CalculatorScreen';
import HistoryScreen from './screens/HistoryScreen';
import ThemesScreen from './screens/ThemesScreen';
import SettingsScreen from './screens/SettingsScreen';
import Toast from './components/Toast';

export type RootStackParamList = {
  Calculator: undefined;
  History: undefined;
  Themes: undefined;
  Settings: undefined;
};

// Layout is written explicitly right-to-left for Arabic text while the keypad
// stays left-to-right, so the automatic mirroring is switched off.
I18nManager.allowRTL(false);

const Stack = createNativeStackNavigator<RootStackParamList>();

function Shell() {
  const { theme, ready, hideToast } = useStore();
  const [route, setRoute] = useState('Calculator');

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.backgroundColor = theme.bg;
      document.documentElement.lang = 'ar';
      document.title = 'الحاسبة';
    }
  }, [theme.bg]);

  const base = theme.dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: theme.bg,
      card: theme.bg,
      text: theme.text,
      border: theme.border,
      primary: theme.accent,
    },
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, direction: 'ltr' }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {ready ? (
        <NavigationContainer
          theme={navTheme}
          onStateChange={(state) => {
            const name = state?.routes[state.index ?? 0]?.name ?? 'Calculator';
            if (name !== route) {
              // a message from the previous screen should not follow the user
              hideToast();
              setRoute(name);
            }
          }}
        >
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_left',
              contentStyle: { backgroundColor: theme.bg },
            }}
          >
            <Stack.Screen name="Calculator" component={CalculatorScreen} />
            <Stack.Screen name="History" component={HistoryScreen} />
            <Stack.Screen name="Themes" component={ThemesScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      ) : null}
      <Toast top={route === 'Calculator'} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
    IBMPlexSansArabic_300Light,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
  });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
