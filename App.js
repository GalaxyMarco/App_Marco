import React, { useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { LibreBaskerville_400Regular, LibreBaskerville_700Bold } from '@expo-google-fonts/libre-baskerville';
import { Lato_400Regular, Lato_700Bold } from '@expo-google-fonts/lato';

import { RestaurantProvider } from './context/RestaurantContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';

import HomeScreen from './screens/HomeScreen';
import AddVisitScreen from './screens/AddVisitScreen';
import RestaurantDetailScreen from './screens/RestaurantDetailScreen';
import MapScreen from './screens/MapScreen';
import SettingsScreen from './screens/SettingsScreen';
import ListScreen from './screens/ListScreen';

SplashScreen.preventAutoHideAsync();

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const CustomTabBarButton = ({ children, onPress, colors }) => (
  <TouchableOpacity
    style={{
      top: -20, 
      justifyContent: 'center',
      alignItems: 'center',
      ...styles.shadow
    }}
    onPress={onPress}
  >
    <View style={{
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 4,
      borderColor: colors.background // Usa il colore di sfondo dinamico per il bordo
    }}>
      {children}
    </View>
  </TouchableOpacity>
);

const TabNavigator = () => {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        // Importante: Sfondo trasparente o uguale al tema per evitare rettangoli bianchi
        sceneContainerStyle: { backgroundColor: colors.background }, 
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 0,
          backgroundColor: colors.card,
          borderTopColor: 'transparent',
          height: Platform.OS === 'ios' ? 90 : 70,
          paddingBottom: Platform.OS === 'ios' ? 30 : 10,
          ...styles.shadow
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontFamily: 'Lato_700Bold', fontSize: 10 }
      }}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={HomeScreen} 
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => (<Ionicons name="home" size={24} color={color} />)
        }}
      />
      <Tab.Screen 
        name="AddPlaceholder" 
        component={AddVisitScreen} 
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            navigation.navigate('AddVisit');
          },
        })}
        options={{
          tabBarIcon: ({ focused }) => (<Ionicons name="add" size={30} color="#FFF" />),
          tabBarButton: (props) => <CustomTabBarButton {...props} colors={colors} />,
          tabBarLabel: () => null
        }}
      />
      <Tab.Screen 
        name="MapTab" 
        component={MapScreen} 
        options={{
          tabBarLabel: 'Map',
          tabBarIcon: ({ color }) => (<Ionicons name="map" size={24} color={color} />)
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { isDark, colors } = useTheme();
  
  // Costruiamo il tema di navigazione in base al nostro ThemeContext
  const navigationTheme = {
    ... (isDark ? DarkTheme : DefaultTheme),
    colors: {
      ... (isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background, // Sfondo navigazione corretto
      card: colors.card,
      text: colors.text,
      border: colors.border,
    }
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator 
        screenOptions={{ 
          headerShown: false,
          contentStyle: { backgroundColor: colors.background }, // Forza sfondo stack
          animation: 'slide_from_right'
        }}
      >
        <Stack.Screen name="MainTabs" component={TabNavigator} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="RestaurantDetail" component={RestaurantDetailScreen} />
        <Stack.Screen name="ListScreen" component={ListScreen} />
        <Stack.Screen 
          name="AddVisit" 
          component={AddVisitScreen} 
          options={{ presentation: 'modal' }} 
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// --- NUOVO COMPONENTE PER GESTIRE IL ROOT LAYOUT ---
// Questo componente sta DENTRO il ThemeProvider, quindi può usare useTheme()
// e impostare lo sfondo della View principale (quella dietro a tutto)
const ThemedLayout = ({ onLayout }) => {
  const { colors } = useTheme();
  
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={onLayout}>
      <StatusBar barStyle={colors.background === '#1C1816' ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <AppNavigator />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    'LibreBaskerville_400Regular': LibreBaskerville_400Regular,
    'LibreBaskerville_700Bold': LibreBaskerville_700Bold,
    'Lato_400Regular': Lato_400Regular,
    'Lato_700Bold': Lato_700Bold,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) await SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <RestaurantProvider>
      <ThemeProvider>
        {/* Usiamo il componente intermedio per applicare il tema alla root view */}
        <ThemedLayout onLayout={onLayoutRootView} />
      </ThemeProvider>
    </RestaurantProvider>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#7F5DF0',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    elevation: 5
  }
});