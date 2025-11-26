import React, { useContext, useState } from 'react';
import { 
    StyleSheet, Text, View, TouchableOpacity, Alert, ScrollView, 
    Modal, TextInput, FlatList, SafeAreaView, Platform, StatusBar
} from 'react-native';
import { RestaurantContext } from '../context/RestaurantContext';
import { useTheme } from '../context/ThemeContext'; 
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy'; 
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

export default function SettingsScreen({ navigation }) { // Aggiunto prop navigation
  const { 
      getDatiCompleti, importaDati, cancellaTutto,
      listCucina, listOccasioni, listParticolarita, listServizi, gestisciTag
  } = useContext(RestaurantContext);

  const { themeMode, setTheme, colors, isDark } = useTheme();
  const styles = getStyles(colors);

  const [modalVisible, setModalVisible] = useState(false);
  const [currentListType, setCurrentListType] = useState('');
  const [currentListTitle, setCurrentListTitle] = useState('');
  const [currentListData, setCurrentListData] = useState([]);
  const [newTagText, setNewTagText] = useState('');

  const isInputEmpty = newTagText.trim().length === 0;

  const openEditor = (type, title, data) => {
      setCurrentListType(type);
      setCurrentListTitle(title);
      setCurrentListData(data);
      setNewTagText('');
      setModalVisible(true);
  };

  const handleAddTag = () => {
      if (!isInputEmpty) {
          gestisciTag(currentListType, 'add', newTagText.trim());
          setNewTagText('');
          setCurrentListData([...currentListData, newTagText.trim()]); 
      }
  };

  const handleRemoveTag = (tag) => {
      Alert.alert("Elimina Tag", `Vuoi rimuovere "${tag}"?`, [
          { text: "Annulla", style: "cancel" },
          { text: "Elimina", style: "destructive", onPress: () => {
              gestisciTag(currentListType, 'remove', tag);
              setCurrentListData(currentListData.filter(t => t !== tag));
          }}
      ]);
  };

  const handleExport = async () => {
    try {
      const dati = getDatiCompleti();
      const jsonContent = JSON.stringify(dati, null, 2);
      const fileUri = FileSystem.documentDirectory + '4ristoranti_full_backup.json';
      await FileSystem.writeAsStringAsync(fileUri, jsonContent);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(fileUri);
    } catch (error) { Alert.alert("Errore Backup", error.message); }
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (result.assets && result.assets.length > 0) {
        const fileUri = result.assets[0].uri;
        const jsonContent = await FileSystem.readAsStringAsync(fileUri);
        const success = await importaDati(jsonContent);
        if (success) Alert.alert("Successo", "Backup ripristinato!");
      }
    } catch (error) { Alert.alert("Errore", "Impossibile importare"); }
  };

  const handleReset = () => {
      Alert.alert("Attenzione", "Vuoi cancellare TUTTI i dati?", [
          { text: "Annulla", style: "cancel" },
          { text: "Elimina Tutto", style: "destructive", onPress: () => cancellaTutto() }
      ]);
  };

  const MenuItem = ({ icon, color, label, onPress, isLast, isDestructive }) => {
      let iconBoxColor = colors.tint;
      let iconColor = color;
      let textColor = colors.text;

      if (isDestructive) {
          iconBoxColor = isDark ? 'rgba(255, 69, 58, 0.15)' : '#FFEBEE';
          iconColor = isDark ? '#FF453A' : '#D32F2F';
          textColor = iconColor;
      }

      return (
        <TouchableOpacity 
            style={[styles.item, isLast && { borderBottomWidth: 0 }]} 
            onPress={onPress}
        >
            <View style={[styles.iconBox, { backgroundColor: iconBoxColor }]}>
                <Ionicons name={icon} size={20} color={iconColor} />
            </View>
            <Text style={[styles.itemText, { color: textColor }]}>{label}</Text>
            {!isDestructive && <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />}
        </TouchableOpacity>
      );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      
      {/* HEADER CORRETTO: Con tasto indietro e titolo centrato verticalmente */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ paddingRight: 15 }}>
            <Ionicons name="arrow-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Impostazioni</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 20 }}>
        
        {/* 1. TEMA */}
        <Text style={styles.sectionTitle}>Tema</Text>
        <View style={styles.sectionCard}>
            <View style={styles.themeRow}>
                <TouchableOpacity style={[styles.themeBtn, themeMode==='light' && styles.themeBtnActive]} onPress={()=>setTheme('light')}>
                    <Ionicons name="sunny" size={20} color={themeMode==='light' ? '#fff' : colors.text} />
                    <Text style={[styles.themeText, themeMode==='light' && {color:'#fff'}]}>Chiaro</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.themeBtn, themeMode==='dark' && styles.themeBtnActive]} onPress={()=>setTheme('dark')}>
                    <Ionicons name="moon" size={20} color={themeMode==='dark' ? '#fff' : colors.text} />
                    <Text style={[styles.themeText, themeMode==='dark' && {color:'#fff'}]}>Scuro</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.themeBtn, themeMode==='system' && styles.themeBtnActive]} onPress={()=>setTheme('system')}>
                    <Ionicons name="phone-portrait-outline" size={20} color={themeMode==='system' ? '#fff' : colors.text} />
                    <Text style={[styles.themeText, themeMode==='system' && {color:'#fff'}]}>Auto</Text>
                </TouchableOpacity>
            </View>
        </View>

        {/* 2. TAGS */}
        <Text style={styles.sectionTitle}>Personalizzazione</Text>
        <View style={styles.sectionCard}>
            <MenuItem icon="restaurant-outline" color="#007AFF" label="Tipologie Cucina" onPress={() => openEditor('cucina', 'Tipologie Cucina', listCucina)} />
            <MenuItem icon="time-outline" color="#EF6C00" label="Occasioni" onPress={() => openEditor('occasioni', 'Occasioni', listOccasioni)} />
            <MenuItem icon="sparkles-outline" color="#9C27B0" label="Particolarità" onPress={() => openEditor('particolarita', 'Particolarità', listParticolarita)} />
            <MenuItem icon="wifi-outline" color="#00695C" label="Servizi Extra" onPress={() => openEditor('servizi', 'Servizi Extra', listServizi)} isLast />
        </View>

        {/* 3. DATI */}
        <Text style={styles.sectionTitle}>Gestione Dati</Text>
        <View style={styles.sectionCard}>
            <MenuItem icon="cloud-upload-outline" color={colors.text} label="Esporta Backup" onPress={handleExport} />
            <MenuItem icon="cloud-download-outline" color={colors.text} label="Importa Backup" onPress={handleImport} />
            <MenuItem icon="trash-outline" color="#D32F2F" label="Cancella Tutto" onPress={handleReset} isLast isDestructive />
        </View>

      </ScrollView>

      {/* MODALE EDITOR TAG */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
          <View style={[styles.modalContainer, {backgroundColor: colors.card}]}>
              <View style={[styles.modalHeader, {borderColor: colors.border}]}>
                  <Text style={[styles.modalTitle, {color: colors.text}]}>{currentListTitle}</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                      <Text style={{color: colors.primary, fontFamily:'Lato_700Bold', fontSize:16}}>Chiudi</Text>
                  </TouchableOpacity>
              </View>

              <View style={styles.addInputContainer}>
                  <TextInput 
                      style={[styles.addInput, {backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border}]} 
                      placeholder="Nuovo tag..." 
                      placeholderTextColor={colors.textSecondary}
                      value={newTagText}
                      onChangeText={setNewTagText}
                  />
                  <TouchableOpacity 
                      style={[styles.addBtn, isInputEmpty && styles.addBtnDisabled]} 
                      onPress={handleAddTag}
                      disabled={isInputEmpty}
                  >
                      <Ionicons name="add" size={24} color="#fff" />
                  </TouchableOpacity>
              </View>

              <FlatList 
                  data={currentListData}
                  keyExtractor={(item) => item}
                  renderItem={({item}) => (
                      <View style={[styles.tagRow, {borderColor: colors.border}]}>
                          <Text style={[styles.tagRowText, {color: colors.text}]}>{item}</Text>
                          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleRemoveTag(item)}>
                              <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                          </TouchableOpacity>
                      </View>
                  )}
                  contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 50}}
              />
          </View>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  
  // Header aggiornato per includere la freccia e allineare il testo
  header: { 
      paddingHorizontal: 20, 
      paddingVertical: 10, 
      flexDirection: 'row', 
      alignItems: 'center' 
  },
  title: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 30, color: colors.text },
  
  sectionTitle: { fontFamily: 'Lato_700Bold', fontSize: 13, color: colors.textSecondary, marginBottom: 10, marginTop: 20, textTransform: 'uppercase', letterSpacing: 1 },
  
  sectionCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden' 
  },

  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  itemText: { flex: 1, fontSize: 16, fontFamily: 'Lato_400Regular' },
  
  themeRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 15 },
  themeBtn: { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  themeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  themeText: { marginLeft: 5, color: colors.text, fontFamily: 'Lato_700Bold', fontSize: 13 },

  modalContainer: { flex: 1, paddingTop: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 22, fontFamily: 'LibreBaskerville_700Bold' },
  
  addInputContainer: { flexDirection: 'row', paddingVertical: 20, paddingHorizontal: 20, alignItems: 'center' },
  addInput: { flex: 1, padding: 20, borderRadius: 12, fontSize: 16, marginRight: 15, borderWidth: 1, fontFamily: 'Lato_400Regular' },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  addBtnDisabled: { backgroundColor: colors.border },

  tagRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1 },
  tagRowText: { fontSize: 16, fontFamily: 'Lato_400Regular', flex: 1 },
  deleteBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }
});