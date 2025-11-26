import React, { useContext, useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Image, TouchableOpacity, 
  Alert, Modal, ImageBackground, StatusBar, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// NOTA: Ho rimosso SafeAreaView dagli import perché useremo View standard per l'effetto full-screen
import { Ionicons } from '@expo/vector-icons';
import { RestaurantContext } from '../context/RestaurantContext';
import { useTheme } from '../context/ThemeContext'; 
import ViewShot, { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

// Altezza della Status Bar per gestire il posizionamento su Android
const STATUSBAR_HEIGHT = Platform.OS === 'android' ? StatusBar.currentHeight : 0;

export default function RestaurantDetailScreen({ route, navigation }) {
  const { ristoranteId } = route.params;
  const { ristoranti, eliminaVisita, eliminaRistorante, getMediaRistorante } = useContext(RestaurantContext);
  const { colors, isDark } = useTheme(); 
  const styles = getStyles(colors, isDark); 

  const item = ristoranti.find(r => r.id === ristoranteId);
  const [modalVisible, setModalVisible] = useState(false);
  const viewShotRef = useRef();

  useEffect(() => { navigation.setOptions({ headerShown: false }); }, [navigation]);
  useEffect(() => { if (!item) navigation.goBack(); }, [item, navigation]);
  if (!item) return null;

  const mediaTotale = getMediaRistorante(item.visite);
  const ultimaVisita = item.visite[0];
  const copertinaPrincipale = ultimaVisita.copertina;

  const condividiCard = async () => {
    try {
      const uri = await captureRef(viewShotRef, { format: 'jpg', quality: 0.8 });
      if (!(await Sharing.isAvailableAsync())) { Alert.alert("Errore", "Condivisione non disponibile"); return; }
      await Sharing.shareAsync(uri);
    } catch (error) { console.error(error); Alert.alert("Errore", "Impossibile creare l'immagine"); }
  };

  const chiediEliminazioneVisita = (visitaId) => {
    Alert.alert("Elimina Visita", "Sei sicuro?", [{ text: "Annulla", style: "cancel" }, { text: "Elimina", style: "destructive", onPress: () => eliminaVisita(item.id, visitaId) }]);
  };

  const avviaModifica = (visita) => {
    navigation.navigate('AddVisit', { editMode: true, visita, ristoranteId: item.id, nomeRistorante: item.nome, luogoRistorante: item.luogo });
  };

  const MiniRating = ({ label, value }) => (
    <View style={styles.miniRating}>
      <Text style={styles.miniRatingLabel}>{label}</Text>
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <Ionicons name="star" size={12} color={colors.primary} />
        <Text style={styles.miniRatingValue}>{value}</Text>
      </View>
    </View>
  );

  const VisitItem = ({ visita }) => {
    const allTags = [
        ...(Array.isArray(visita.tags) ? visita.tags : (visita.tag ? [visita.tag] : [])),
        ...(visita.occasioni || []),
        ...(visita.particolarita || [])
    ];

    return (
      <View style={styles.visitCard}>
        <View style={styles.visitHeader}>
            <Text style={styles.visitDate}>{visita.data}</Text>
            <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity onPress={() => avviaModifica(visita)} style={{marginRight: 20}}>
                    <Ionicons name="create-outline" size={26} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => chiediEliminazioneVisita(visita.idVisita)}>
                    <Ionicons name="trash-outline" size={26} color={colors.danger} />
                </TouchableOpacity>
            </View>
        </View>
        
        {visita.note ? <Text style={styles.visitNote}>"{visita.note}"</Text> : null}
        
        <View style={styles.ratingsGrid}>
          <MiniRating label="Location" value={visita.voti.location} />
          <MiniRating label="Menu" value={visita.voti.menu} />
          <MiniRating label="Servizio" value={visita.voti.servizio} />
          <MiniRating label="Conto" value={visita.voti.conto} />
        </View>
        
        {allTags.length > 0 && (
            <View style={{marginTop: 15, flexDirection: 'row', flexWrap: 'wrap'}}>
                {allTags.map((t, idx) => (
                    <View key={idx} style={styles.tagBadge}>
                        <Text style={styles.tagText}>{t}</Text>
                    </View>
                ))}
            </View>
        )}
      </View>
    );
  };

  return (
    // MODIFICA 1: Usiamo View invece di SafeAreaView per permettere all'immagine di andare dietro la status bar
    <SafeAreaView style={styles.container}>
      
      {/* StatusBar traslucida per far vedere l'immagine sotto */}
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* HEADER: Back | Share | Delete (Cestino) */}
      <View style={styles.absoluteHeader}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.circleBtn}>
             <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          
          <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => setModalVisible(true)} style={[styles.circleBtn, {marginRight: 15}]}>
                 <Ionicons name="share-social-outline" size={24} color={colors.primary} />
              </TouchableOpacity>
              
              <TouchableOpacity 
                onPress={() => Alert.alert("Elimina Ristorante", "Vuoi cancellare tutto?", [{text:"Annulla"}, {text:"Elimina", style:'destructive', onPress:()=>eliminaRistorante(item.id)}])} 
                style={styles.circleBtn}
              >
                 <Ionicons name="trash-outline" size={24} color={colors.danger} />
              </TouchableOpacity>
          </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.headerImageContainer}>
          {copertinaPrincipale ? <Image source={{ uri: copertinaPrincipale }} style={styles.headerImage} /> : <View style={[styles.headerImage, {backgroundColor: colors.tint}]} />}
          <View style={styles.overlay} />
          <View style={styles.titleContainer}>
              <Text style={styles.headerTitle}>{item.nome}</Text>
              <Text style={styles.headerSubtitle}><Ionicons name="location-sharp" size={16} /> {item.luogo}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
            <View style={styles.statItem}><Text style={styles.statVal}>{mediaTotale}</Text><Text style={styles.statLab}>Media Voto</Text></View>
            <View style={styles.verticalLine} />
            <View style={styles.statItem}><Text style={styles.statVal}>{item.visite.length}</Text><Text style={styles.statLab}>Visite</Text></View>
        </View>

        <Text style={styles.sectionTitle}>Diario delle Visite</Text>
        <View style={styles.listContainer}>
            {item.visite.map((visita) => ( <VisitItem key={visita.idVisita} visita={visita} /> ))}
        </View>
      </ScrollView>

      {/* MODALE SHARE */}
      <Modal animationType="fade" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Condividi Scheda</Text>
            <ViewShot ref={viewShotRef} options={{ format: "jpg", quality: 0.9 }} style={{backgroundColor: '#000', marginBottom: 20}}>
                <ImageBackground source={{ uri: copertinaPrincipale }} style={styles.cardShare} imageStyle={{ opacity: 0.6 }}>
                    <View style={styles.cardShareContent}>
                        <Text style={styles.shareRestName}>{item.nome}</Text>
                        <Text style={styles.shareRestPlace}>{item.luogo}</Text>
                        <View style={styles.shareDivider} />
                        <View style={styles.shareTotalBadge}><Text style={styles.shareTotalLabel}>VOTO MEDIO</Text><Text style={styles.shareTotalValue}>{mediaTotale}</Text></View>
                    </View>
                    <Text style={styles.shareFooter}>4 Ristoranti</Text>
                </ImageBackground>
            </ViewShot>
            <View style={styles.modalButtons}>
                <TouchableOpacity style={[styles.modalBtn, {backgroundColor: colors.border}]} onPress={() => setModalVisible(false)}><Text style={styles.modalBtnText}>Chiudi</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, {backgroundColor: colors.primary}]} onPress={condividiCard}><Text style={[styles.modalBtnText, {color:'white'}]}>Invia</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const getStyles = (colors, isDark) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  
  // MODIFICA 2: Posizionamento "Conceptually contained"
  // Top: calcolato per stare appena sotto la status bar di sistema
  absoluteHeader: { 
      position: 'absolute', 
      // Su Android: altezza status bar + 10px di respiro
      // Su iOS: 50px fissi (copre notch e dynamic island in modo sicuro)
      top: Platform.OS === 'android' ? STATUSBAR_HEIGHT + 10 : 50, 
      left: 20, 
      right: 20, 
      zIndex: 10, 
      flexDirection: 'row', 
      justifyContent: 'space-between' 
  },
  
  circleBtn: { 
      width: 45, 
      height: 45, 
      borderRadius: 25, 
      backgroundColor: colors.card, 
      alignItems: 'center', 
      justifyContent: 'center', 
      shadowColor: "#000", 
      shadowOpacity: 0.2, 
      elevation: 5 
  },
  
  headerImageContainer: { height: 350, width: '100%', position: 'relative' },
  headerImage: { width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' }, 
  titleContainer: { position: 'absolute', bottom: 30, left: 20, right: 20 },
  headerTitle: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 32, color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 10 },
  headerSubtitle: { fontFamily: 'Lato_400Regular', fontSize: 16, color: '#f0f0f0', marginTop: 5 },

  statsRow: { flexDirection: 'row', paddingVertical: 20, backgroundColor: colors.card, marginHorizontal: 20, marginTop: -25, borderRadius: 15, shadowColor: "#000", shadowOpacity: 0.1, elevation: 4, alignItems: 'center', justifyContent: 'space-evenly' },
  statItem: { alignItems: 'center' },
  statVal: { fontFamily: 'Lato_700Bold', fontSize: 24, color: colors.primary },
  statLab: { fontFamily: 'Lato_400Regular', fontSize: 12, color: colors.textSecondary },
  verticalLine: { width: 1, height: 30, backgroundColor: colors.divider },

  sectionTitle: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 22, color: colors.text, marginHorizontal: 20, marginTop: 30, marginBottom: 15 },
  listContainer: { paddingHorizontal: 20 },
  
  visitCard: { backgroundColor: colors.card, borderRadius: 12, padding: 20, marginBottom: 15, borderWidth: 1, borderColor: colors.border },
  visitHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, alignItems:'center' },
  visitDate: { fontFamily: 'Lato_700Bold', fontSize: 16, color: colors.text },
  visitNote: { fontFamily: 'Lato_400Regular', fontSize: 14, color: colors.textSecondary, fontStyle: 'italic', marginBottom: 15 },
  ratingsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  miniRating: { width: '48%', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  miniRatingLabel: { fontSize: 12, color: colors.textSecondary, fontFamily: 'Lato_400Regular' },
  miniRatingValue: { fontSize: 12, fontFamily: 'Lato_700Bold', color: colors.text },
  
  tagBadge: { backgroundColor: colors.tint, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, marginRight: 6, marginBottom: 6 },
  tagText: { fontSize: 11, color: colors.textSecondary, fontFamily: 'Lato_700Bold' },

  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '90%', backgroundColor: colors.card, borderRadius: 20, padding: 20, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontFamily: 'LibreBaskerville_700Bold', marginBottom: 20, color: colors.text },
  modalButtons: { flexDirection: 'row', marginTop: 10, width: '100%', justifyContent: 'space-between' },
  modalBtn: { padding: 15, borderRadius: 10, width: '48%', alignItems: 'center' },
  modalBtnText: { fontFamily: 'Lato_700Bold', color: colors.text },

  cardShare: { width: 300, height: 400, justifyContent: 'space-between', padding: 20, backgroundColor: '#000' },
  cardShareContent: { alignItems: 'center', marginTop: 50 },
  shareRestName: { color: '#fff', fontSize: 26, fontFamily: 'LibreBaskerville_700Bold', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 5 },
  shareRestPlace: { color: '#ddd', fontSize: 16, textAlign: 'center', marginBottom: 20, fontFamily: 'Lato_400Regular' },
  shareDivider: { height: 2, width: 80, backgroundColor: '#FFD700', marginBottom: 30 },
  shareTotalBadge: { backgroundColor: '#FFD700', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  shareTotalLabel: { color: '#000', fontSize: 12, fontWeight: 'bold' },
  shareTotalValue: { color: '#000', fontSize: 32, fontWeight: 'bold' },
  shareFooter: { color: 'rgba(255,255,255,0.6)', fontSize: 12, alignSelf: 'center', fontFamily: 'Lato_400Regular' },
});