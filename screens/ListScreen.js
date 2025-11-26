import React, { useContext } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, StatusBar, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { RestaurantContext } from '../context/RestaurantContext';

export default function ListScreen({ route, navigation }) {
  const { title, filtri } = route.params; // Recuperiamo i filtri passati dalla Home
  const { ristoranti, getMediaRistorante } = useContext(RestaurantContext);
  const { colors, isDark } = useTheme();

  // 1. APPLICAZIONE DELLO STESSO FILTRO DELLA HOME
  let data = ristoranti.filter(item => {
      // Se non ci sono filtri (undefined), mostra tutto
      if (!filtri) return true;

      const { searchText, filtroTag, filtroOccasione } = filtri;

      const matchTesto = item.nome.toLowerCase().includes(searchText.toLowerCase()) ||
                         item.luogo.toLowerCase().includes(searchText.toLowerCase());
      
      let matchTag = filtroTag === 'Tutti' ? true : item.visite.some(v => (Array.isArray(v.tags) ? v.tags.includes(filtroTag) : v.tag === filtroTag));
      let matchOccasione = filtroOccasione === 'Tutte' ? true : item.visite.some(v => v.occasioni && v.occasioni.includes(filtroOccasione));

      return matchTesto && matchTag && matchOccasione;
  });

  // 2. ORDINAMENTO IN BASE AL TITOLO DELLA SEZIONE
  if (title === 'Migliori') {
      data.sort((a, b) => parseFloat(getMediaRistorante(b.visite)) - parseFloat(getMediaRistorante(a.visite)));
  } else if (title === 'Più Visitati') {
      data.sort((a, b) => b.visite.length - a.visite.length);
  }
  // Se è "Recenti", l'array filtrato mantiene l'ordine originale (che di solito è per inserimento o data)

  const renderItem = ({ item }) => {
    const media = getMediaRistorante(item.visite);
    const copertina = item.visite[0]?.copertina;
    const luogo = item.luogo;

    return (
      <TouchableOpacity 
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => navigation.navigate('RestaurantDetail', { ristoranteId: item.id })}
      >
        <View style={styles.imageContainer}>
             {copertina ? (
              <Image source={{ uri: copertina }} style={styles.image} />
            ) : (
              <View style={[styles.image, { backgroundColor: colors.tint, alignItems:'center', justifyContent:'center' }]}>
                 <Ionicons name="restaurant" size={30} color={colors.textSecondary} />
              </View>
            )}
        </View>
        <View style={styles.infoContainer}>
            <View style={{flexDirection:'row', justifyContent:'space-between'}}>
                <Text style={[styles.name, { color: colors.text }]}>{item.nome}</Text>
                <View style={{flexDirection:'row', alignItems:'center'}}>
                    <Text style={[styles.rating, { color: colors.text }]}>{media}</Text>
                    <Ionicons name="star" size={14} color={colors.primary} style={{marginLeft:2}} />
                </View>
            </View>
            <Text style={[styles.location, { color: colors.textSecondary }]}>{luogo}</Text>
            <Text style={{fontSize: 12, color: colors.primary, fontFamily: 'Lato_400Regular', marginTop: 5}}>
                {item.visite.length} {item.visite.length === 1 ? 'visita' : 'visite'}
            </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <View style={{width: 24}} /> 
      </View>
      
      {data.length === 0 ? (
          <View style={{flex:1, alignItems:'center', justifyContent:'center'}}>
              <Text style={{color: colors.textSecondary, fontFamily: 'Lato_400Regular'}}>Nessun ristorante trovato con questi filtri.</Text>
          </View>
      ) : (
          <FlatList
            data={data}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 20 }}
          />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, elevation: 0 },
  title: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 20 },
  card: { flexDirection: 'row', marginBottom: 15, borderRadius: 12, overflow: 'hidden', borderWidth: 1, elevation: 2 },
  imageContainer: { width: 100, height: 100 },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  infoContainer: { flex: 1, padding: 10, justifyContent: 'center' },
  name: { fontFamily: 'Lato_700Bold', fontSize: 16, marginBottom: 5 },
  location: { fontFamily: 'Lato_400Regular', fontSize: 13 },
  rating: { fontFamily: 'Lato_700Bold', fontSize: 14 }
});