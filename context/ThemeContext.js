import React, { createContext, useState, useEffect, useContext } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const ThemeContext = createContext();

// PALETTE COLORI "COZY DIARY"
export const lightColors = {
  background: '#FDFCF4', // Crema molto chiaro (Sfondo app)
  card: '#FFFFFF',       // Bianco (Sfondo card)
  text: '#3C2F2F',       // Marrone scuro (Testo principale)
  textSecondary: '#8D7B68', // Marrone/Beige (Testo secondario)
  primary: '#C06C4D',    // Terracotta (Accento, Bottoni)
  border: '#E8E6DF',     // Bordi sottili
  inputBg: '#F4F1EA',    // Sfondo input di ricerca
  tint: '#F0EBE5',       // Sfondo per tag/chip non selezionati
  success: '#6B8E23',    // Verde oliva
  warning: '#D4AF37',    // Oro antico
  danger: '#C62828',     // Rosso scuro
  divider: '#EEECE5'
};

export const darkColors = {
  background: '#1C1816', // Nero/Marrone scurissimo
  card: '#2A2420',       // Marrone scuro (Card)
  text: '#EAE0D5',       // Crema/Beige (Testo chiaro su scuro)
  textSecondary: '#A09383', // Beige scuro
  primary: '#D87A56',    // Terracotta più luminoso per dark mode
  border: '#3E352F',     // Bordi scuri
  inputBg: '#231E1C',    // Input scuri
  tint: '#362F2B',       // Sfondo tag scuri
  success: '#8FB358',
  warning: '#FFD54F',
  danger: '#EF5350',
  divider: '#3E352F'
};

export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme(); 
  const [themeMode, setThemeMode] = useState('system'); 
  
  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
  const colors = isDark ? darkColors : lightColors;

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('app_theme');
      if (savedTheme) setThemeMode(savedTheme);
    } catch (e) { console.log(e); }
  };

  const setTheme = async (mode) => {
    setThemeMode(mode);
    await AsyncStorage.setItem('app_theme', mode);
  };

  return (
    <ThemeContext.Provider value={{ themeMode, setTheme, colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);