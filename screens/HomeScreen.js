import React, { useContext, useState, useMemo } from 'react';
import { 
  StyleSheet, Text, View, TextInput, ScrollView, 
  FlatList, TouchableOpacity, SafeAreaView, StatusBar, Image, Platform, Dimensions 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RestaurantContext } from '../context/RestaurantContext';
import { useTheme } from '../context/ThemeContext'; 

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.75; 

export default function HomeScreen({ navigation }) {
  const { ristoranti, getMediaRistorante, listCucina, listOccasioni } = useContext(RestaurantContext);
  const { colors, isDark } = useTheme(); 
  
  const [searchText, setSearchText] = useState('');
  const [filtroTag, setFiltroTag] = useState('Tutti');
  const [filtroOccasione, setFiltroOccasione] = useState('Tutte');

  const styles = getStyles(colors, isDark);

  // --- OTTIMIZZAZIONE FILTRI (useMemo) ---
  // Questo impedisce ricalcoli inutili quando si naviga tra le schermate, riducendo i "flash" visivi
  const datiFiltrati = useMemo(() => {
      return ristoranti.filter(item => {
        const matchTesto = item.nome.toLowerCase().includes(searchText.toLowerCase()) ||
                           item.luogo.toLowerCase().includes(searchText.toLowerCase());
        
        let matchTag = filtroTag === 'Tutti' ? true : item.visite.some(v => (Array.isArray(v.tags) ? v.tags.includes(filtroTag) : v.tag === filtroTag));
        let matchOccasione = filtroOccasione === 'Tutte' ? true : item.visite.some(v => v.occasioni && v.occasioni.includes(filtroOccasione));

        return matchTesto && matchTag && matchOccasione;
      });
  }, [ristoranti, searchText, filtroTag, filtroOccasione]);

  // --- COMPONENTE CARD ---
  const DiaryCard = ({ item }) => {
    const mediaTotale = parseFloat(getMediaRistorante(item.visite));
    const ultimaVisita = item.visite[0];
    const copertina = ultimaVisita.copertina; 
    
    // Calcolo Spesa Media
    const visiteConSpesa = item.visite.filter(v => v.spesaPersona || v.spesa);
    let spesaMedia = null;
    if (visiteConSpesa.length > 0) {
        const tot = visiteConSpesa.reduce((acc, v) => acc + parseFloat(v.spesaPersona || v.spesa), 0);
        spesaMedia = (tot / visiteConSpesa.length).toFixed(0);
    }

    // Estrazione e unione di tutti i Tag univoci
    const allTags = [...new Set(item.visite.flatMap(v => [
        ...(Array.isArray(v.tags) ? v.tags : (v.tag ? [v.tag] : [])),
        ...(v.occasioni || [])
    ]))];

    // Logica visualizzazione Tag (Max 2 + indicatore)
    const MAX_TAGS = 2;
    const tagsDisplay = allTags.slice(0, MAX_TAGS);
    const remainingTags = allTags.length - MAX_TAGS;

    return (
      <TouchableOpacity 
        style={styles.cardContainer}
        onPress={() => navigation.navigate('RestaurantDetail', { ristoranteId: item.id })}
        activeOpacity={0.9}
      >
        {/* Immagine Copertina */}
        <View style={styles.cardImageWrapper}>
            {copertina ? (
              <Image source={{ uri: copertina }} style={styles.cardImage} />
            ) : (
              <View style={[styles.cardImage, { backgroundColor: colors.tint, alignItems:'center', justifyContent:'center' }]}>
                 <Ionicons name="restaurant" size={40} color={colors.textSecondary} />
              </View>
            )}
            
            {/* BADGE VOTO (In alto a destra sull'immagine) */}
            <View style={styles.ratingBadge}>
                <Text style={styles.ratingBadgeText}>{mediaTotale}</Text>
                <Ionicons name="star" size={10} color="#FFF" style={{marginLeft: 2}} />
            </View>
        </View>

        {/* Info Ristorante */}
        <View style={styles.cardInfo}>
            <View style={{flexDirection: 'row', justifyContent:'space-between', alignItems:'center'}}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.nome}</Text>
                
                {/* PREZZO (Accanto al nome) */}
                {spesaMedia && (
                    <Text style={styles.priceText}>€ {spesaMedia}</Text>
                )}
            </View>

            <Text style={styles.cardLocation} numberOfLines={1}>{item.luogo}</Text>
            
            {/* RIGA DEI TAG */}
            <View style={styles.tagsRow}>
                {tagsDisplay.map(t => (
                    <Text key={t} style={styles.miniTag}>#{t}</Text>
                ))}
                {/* Indicatore "+ altri" se superano il limite */}
                {remainingTags > 0 && (
                    <Text style={[styles.miniTag, {color: colors.textSecondary}]}>+{remainingTags} altri</Text>
                )}
            </View>
        </View>
      </TouchableOpacity>
    );
  };

  // --- COMPONENTE SEZIONE ORIZZONTALE ---
  const Section = ({ title, data }) => {
    if (data.length === 0) return null;
    return (
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
            {/* Navigazione a ListScreen passando Titolo e Filtri attivi */}
            <TouchableOpacity onPress={() => navigation.navigate('ListScreen', { title, filtri: { searchText, filtroTag, filtroOccasione } })}>
                <Text style={styles.seeAllText}>Vedi tutti</Text>
            </TouchableOpacity>
        </View>
        <FlatList
          data={data}
          renderItem={({ item }) => <DiaryCard item={item} />}
          keyExtractor={item => item.id}
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20 }}
          snapToInterval={CARD_WIDTH + 20} 
          decelerationRate="fast"
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
          
          {/* HEADER: Titolo + Settings */}
          <View style={styles.header}>
              <Text style={styles.appTitle}>4 Ristoranti</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
                  <Ionicons name="settings-outline" size={28} color={colors.text} />
              </TouchableOpacity>
          </View>

          {/* BARRA RICERCA */}
          <View style={styles.searchWrapper}>
              <Ionicons name="search" size={20} color={colors.textSecondary} style={{marginRight: 10}} />
              <TextInput 
                  placeholder="Cerca ristorante o luogo..." 
                  placeholderTextColor={colors.textSecondary}
                  style={styles.searchInput}
                  value={searchText}
                  onChangeText={setSearchText}
              />
          </View>

          {/* RIGA 1: FILTRI CUCINA */}
          <View style={{ marginBottom: 15 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScroll}>
                <TouchableOpacity style={[styles.chip, filtroTag === 'Tutti' && styles.chipActive]} onPress={() => setFiltroTag('Tutti')}>
                    <Text style={[styles.chipText, filtroTag === 'Tutti' && styles.chipTextActive]}>Tutti</Text>
                </TouchableOpacity>
                {listCucina.map((cat) => (
                    <TouchableOpacity key={cat} style={[styles.chip, filtroTag === cat && styles.chipActive]} onPress={() => setFiltroTag(cat)}>
                        <Text style={[styles.chipText, filtroTag === cat && styles.chipTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
          </View>

          {/* RIGA 2: FILTRI OCCASIONI */}
          <View style={{ marginBottom: 10 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScroll}>
                <TouchableOpacity style={[styles.chip, filtroOccasione === 'Tutte' && styles.chipActive]} onPress={() => setFiltroOccasione('Tutte')}>
                    <Text style={[styles.chipText, filtroOccasione === 'Tutte' && styles.chipTextActive]}>Tutte</Text>
                </TouchableOpacity>
                {listOccasioni.map((occ) => (
                    <TouchableOpacity key={occ} style={[styles.chip, filtroOccasione === occ && styles.chipActive]} onPress={() => setFiltroOccasione(occ)}>
                        <Text style={[styles.chipText, filtroOccasione === occ && styles.chipTextActive]}>{occ}</Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
          </View>

          {/* CONTENUTO PRINCIPALE */}
          {datiFiltrati.length === 0 ? (
              <View style={styles.emptyState}>
                  <Text style={{color: colors.textSecondary, fontFamily: 'Lato_400Regular'}}>Nessun risultato.</Text>
              </View>
          ) : (
              <>
                  <Section title="Recenti" data={datiFiltrati} />
                  <Section title="Migliori" data={[...datiFiltrati].sort((a, b) => parseFloat(getMediaRistorante(b.visite)) - parseFloat(getMediaRistorante(a.visite)))} />
                  <Section title="Più Visitati" data={[...datiFiltrati].sort((a, b) => b.visite.length - a.visite.length)} />
              </>
          )}

      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (colors, isDark) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 
  },
  
  // Header
  header: {
      paddingHorizontal: 20,
      paddingVertical: 20,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
  },
  appTitle: {
      fontFamily: 'LibreBaskerville_700Bold', 
      fontSize: 32,
      color: colors.text,
  },

  // Search
  searchWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBg,
      marginHorizontal: 20,
      paddingHorizontal: 15,
      height: 50,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border
  },
  searchInput: {
      flex: 1,
      fontFamily: 'Lato_400Regular',
      fontSize: 16,
      color: colors.text
  },

  // Filtri Chips
  filtersScroll: { paddingHorizontal: 20 },
  chip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.card,
      marginRight: 8,
      borderWidth: 1,
      borderColor: colors.border
  },
  chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary
  },
  chipText: {
      fontFamily: 'Lato_700Bold',
      fontSize: 13,
      color: colors.textSecondary,
  },
  chipTextActive: {
      color: '#FFF',
  },

  // Sezioni
  sectionContainer: { marginBottom: 30, marginTop: 10 },
  sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      paddingHorizontal: 20,
      marginBottom: 15,
  },
  sectionTitle: {
      fontFamily: 'LibreBaskerville_700Bold',
      fontSize: 22,
      color: colors.text,
  },
  seeAllText: {
      fontFamily: 'Lato_700Bold',
      fontSize: 14,
      color: colors.primary,
  },

  // Card Stile
  cardContainer: {
      width: CARD_WIDTH,
      marginRight: 20,
      backgroundColor: colors.card, 
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      paddingBottom: 15,
      elevation: 2,
      shadowColor: "#000", shadowOffset: {width:0, height:2}, shadowOpacity: 0.1, shadowRadius: 4
  },
  cardImageWrapper: {
      width: '100%',
      height: 160,
      borderTopLeftRadius: 15,
      borderTopRightRadius: 15,
      overflow: 'hidden',
      marginBottom: 10,
      backgroundColor: colors.tint,
      position: 'relative'
  },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  
  // Badge Voto (Top Right)
  ratingBadge: {
      position: 'absolute',
      top: 10, right: 10,
      backgroundColor: colors.primary, 
      paddingHorizontal: 8, paddingVertical: 4,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center'
  },
  ratingBadgeText: { color: '#fff', fontSize: 12, fontFamily: 'Lato_700Bold' },

  // Info Card
  cardInfo: { paddingHorizontal: 12 },
  cardTitle: { fontFamily: 'Lato_700Bold', fontSize: 18, color: colors.text, flex: 1, marginRight: 5 },
  priceText: { fontFamily: 'Lato_700Bold', fontSize: 14, color: colors.text },
  cardLocation: { fontFamily: 'Lato_400Regular', fontSize: 13, color: colors.textSecondary, marginTop: 2, marginBottom: 8 },
  
  // Tags
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  miniTag: { fontSize: 11, color: colors.primary, fontFamily: 'Lato_400Regular', marginRight: 8 },

  emptyState: { alignItems:'center', marginTop: 50 },
});