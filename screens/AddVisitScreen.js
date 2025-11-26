import React, { useState, useContext, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, TextInput, ScrollView, 
  TouchableOpacity, Alert, Platform, Image, Keyboard,
  KeyboardAvoidingView, ActivityIndicator, LayoutAnimation, UIManager, SafeAreaView, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location'; 
import { RestaurantContext } from '../context/RestaurantContext';
import { useTheme } from '../context/ThemeContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI/180);
  const dLon = (lon2 - lon1) * (Math.PI/180);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1*(Math.PI/180)) * Math.cos(lat2*(Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c; 
};

export default function AddVisitScreen({ navigation, route }) {
  const { ristoranti, aggiungiVisita, modificaVisita, listCucina, listOccasioni, listParticolarita, listServizi } = useContext(RestaurantContext);
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const editMode = route.params?.editMode || false;
  const visitaDaModificare = route.params?.visita || null;
  const ristoranteId = route.params?.ristoranteId || null;

  const scrollViewRef = useRef(null);

  const [nome, setNome] = useState('');
  const [luogo, setLuogo] = useState('');
  const [coordinate, setCoordinate] = useState(null);
  const [showAddressField, setShowAddressField] = useState(editMode); 
  const [showAdditionalNotes, setShowAdditionalNotes] = useState(false); 
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggerimentiLocali, setSuggerimentiLocali] = useState([]); 
  const [risultatiWeb, setRisultatiWeb] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const typingTimeout = useRef(null);

  const [tags, setTags] = useState([]); 
  const [occasioni, setOccasioni] = useState([]);
  const [particolarita, setParticolarita] = useState([]); 
  const [servizi, setServizi] = useState([]); 
  const [spesaTotale, setSpesaTotale] = useState('');
  const [persone, setPersone] = useState('1');
  const [note, setNote] = useState('');
  const [dataVisita, setDataVisita] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [immagini, setImmagini] = useState([]);
  const [copertina, setCopertina] = useState(null);
  const [voti, setVoti] = useState({ location: 0, menu: 0, servizio: 0, conto: 0 });

  useEffect(() => { 
    (async () => { 
      let { status } = await Location.requestForegroundPermissionsAsync(); 
      if (status === 'granted') { 
        let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }); 
        setUserLocation(location.coords); 
      } 
    })(); 
  }, []);
  
  useEffect(() => { 
      if (editMode && visitaDaModificare) { 
          setNome(route.params.nomeRistorante); 
          setLuogo(route.params.luogoRistorante); 
          setShowAddressField(true);
          setShowSuggestions(false);
          setNote(visitaDaModificare.note); 
          setVoti(visitaDaModificare.voti); 
          setSpesaTotale(visitaDaModificare.spesaTotale?.toString() || ''); 
          setPersone(visitaDaModificare.persone?.toString() || '1'); 
          if (typeof visitaDaModificare.tags === 'string') setTags([visitaDaModificare.tags]); 
          else if (Array.isArray(visitaDaModificare.tags)) setTags(visitaDaModificare.tags); 
          else if (visitaDaModificare.tag) setTags([visitaDaModificare.tag]); 
          else setTags([]); 
          setOccasioni(visitaDaModificare.occasioni || []); 
          setParticolarita(visitaDaModificare.particolarita || []); 
          setServizi(visitaDaModificare.servizi || []); 
          setImmagini(visitaDaModificare.immagini || []); 
          setCopertina(visitaDaModificare.copertina); 
          const partiData = visitaDaModificare.data.split('/'); 
          const dataOggetto = new Date(partiData[2], partiData[1] - 1, partiData[0]); 
          setDataVisita(dataOggetto); 
      } 
  }, [editMode]);

  const handleInputNomeChange = (text) => {
    setNome(text);
    if (text.length === 0) {
        setShowSuggestions(false);
        setSuggerimentiLocali([]);
        setRisultatiWeb([]);
        setShowAddressField(false);
        return;
    }
    setShowSuggestions(true);
    const matches = ristoranti.filter(r => r.nome.toLowerCase().includes(text.toLowerCase()));
    setSuggerimentiLocali(matches);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    if (text.length > 2) {
        setIsSearching(true);
        typingTimeout.current = setTimeout(async () => {
            try {
                const headers = { 'User-Agent': '4RistorantiApp/1.0', 'Accept': 'application/json' };
                let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&addressdetails=1&limit=15&countrycodes=it&accept-language=it`;
                const response = await fetch(url, { headers });
                let data = await response.json();
                if (userLocation && data.length > 0) {
                    data = data.map(item => ({
                        ...item,
                        distanza: getDistanceFromLatLonInKm(userLocation.latitude, userLocation.longitude, parseFloat(item.lat), parseFloat(item.lon))
                    })).sort((a, b) => (a.distanza || 9999) - (b.distanza || 9999));
                }
                setRisultatiWeb(data);
            } catch (error) { console.log(error); } finally { setIsSearching(false); }
        }, 500);
    } else { setRisultatiWeb([]); setIsSearching(false); }
  };

  const selezionaLocaleEsistente = (item) => {
      Keyboard.dismiss();
      setNome(item.nome);
      setLuogo(item.luogo);
      setCoordinate(item.coordinate);
      setShowSuggestions(false);
      setShowAddressField(true);
  };

  const selezionaLocaleWeb = (item) => {
      Keyboard.dismiss();
      const addr = item.address || {};
      let nomeLocale = item.name || addr.restaurant || addr.bar || addr.cafe || addr.pub || item.display_name.split(',')[0];
      let indirizzoCompleto = "";
      const via = addr.road || addr.pedestrian || addr.footway || addr.square || addr.plaza || "";
      const civico = addr.house_number ? `, ${addr.house_number}` : "";
      const citta = addr.city || addr.town || addr.village || addr.municipality || "";
      if (via) indirizzoCompleto = `${via}${civico}${citta ? ` - ${citta}` : ''}`;
      if (!indirizzoCompleto || indirizzoCompleto.length < 5) indirizzoCompleto = item.display_name.split(',').slice(1).join(',').trim();
      setNome(nomeLocale);
      setLuogo(indirizzoCompleto);
      setCoordinate({ latitude: parseFloat(item.lat), longitude: parseFloat(item.lon) });
      setShowSuggestions(false);
      setShowAddressField(true);
  };

  const handleNomeSubmit = () => { if(nome.trim().length > 0) { setShowSuggestions(false); setShowAddressField(true); } };
  const toggleAdditionalNotes = () => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setShowAdditionalNotes(!showAdditionalNotes); };
  const handleSpesaChange = (text) => { let val = text.replace(',', '.'); if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) setSpesaTotale(val); };
  const handlePersoneChange = (text) => setPersone(text.replace(/[^0-9]/g, ''));
  const calcolaQuota = () => { const t = parseFloat(spesaTotale), p = parseInt(persone); return (t && p) ? (t/p).toFixed(2) : '0.00'; };
  const toggleItem = (item, list, setList) => setList(list.includes(item) ? list.filter(x => x !== item) : [...list, item]);
  
  const handleSalva = async () => { 
      if (!nome.trim() || !luogo.trim()) { Alert.alert("Attenzione", "Inserisci almeno il nome e il luogo."); return; } 
      const pacchettoDati = { 
          idVisita: editMode ? visitaDaModificare.idVisita : Date.now().toString(), 
          data: dataVisita.toLocaleDateString('it-IT'), 
          note, voti, tags, occasioni, particolarita, servizi, 
          spesaTotale, persone, spesaPersona: calcolaQuota(), 
          media: ((voti.location + voti.menu + voti.servizio + voti.conto) / 4).toFixed(1), 
          immagini, copertina 
      }; 
      if (editMode) { modificaVisita(ristoranteId, visitaDaModificare.idVisita, pacchettoDati, nome, luogo, coordinate); } 
      else { aggiungiVisita(nome, luogo, pacchettoDati, coordinate); } 
      navigation.goBack(); 
  };

  const RatingRow = ({ label, valore, categoria }) => ( 
    <View style={styles.ratingRow}>
      <Text style={styles.ratingLabel}>{label}</Text>
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((i) => (
          <TouchableOpacity key={i} onPress={() => {const curr = voti[categoria]; setVoti({...voti, [categoria]: curr === i - 0.5 ? i : i - 0.5});}}>
            <Ionicons name={valore >= i ? "star" : valore >= i - 0.5 ? "star-half" : "star-outline"} size={28} color={colors.primary} />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.singleVoteText}>{valore > 0 ? valore : '-'}</Text>
    </View> 
  );
  
  const SelectorSection = ({ title, data, selected, onSelect }) => ( 
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {data.map(item => {
          const isSelected = selected.includes(item);
          return (
            <TouchableOpacity key={item} style={[styles.tagButton, isSelected && { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={() => onSelect(item)}>
              <Text style={[styles.tagText, isSelected && { color: '#fff' }]}>{item}</Text>
            </TouchableOpacity> 
          );
        })}
      </ScrollView>
    </View> 
  );

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
        {/* Safe Area View personalizzata per gestire la Header su Android */}
        <SafeAreaView style={{backgroundColor: colors.card}}>
            <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={{padding: 5}}>
                    <Text style={{color: colors.primary, fontSize: 16, fontFamily: 'Lato_400Regular'}}>Annulla</Text>
                </TouchableOpacity>
                <Text style={styles.modalTitle}>{editMode ? 'Modifica' : 'Nuova Visita'}</Text>
                <TouchableOpacity onPress={handleSalva} style={{padding: 5}}>
                    <Text style={{color: colors.primary, fontSize: 16, fontFamily: 'Lato_700Bold'}}>Salva</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <ScrollView ref={scrollViewRef} contentContainerStyle={{ padding: 20, paddingBottom: 150 }} keyboardShouldPersistTaps="handled">
                
                <View style={{ zIndex: 100 }}>
                    <Text style={styles.label}>Nome del Locale</Text>
                    <View>
                        <TextInput 
                            style={styles.input} 
                            value={nome} 
                            onChangeText={handleInputNomeChange} 
                            placeholder="Cerca o inserisci nome..." 
                            placeholderTextColor={colors.textSecondary}
                            onSubmitEditing={handleNomeSubmit} 
                        />
                        {isSearching && <View style={{position: 'absolute', right: 10, top: 12}}><ActivityIndicator size="small" color={colors.primary} /></View>}
                    </View>

                    {showSuggestions && (suggerimentiLocali.length > 0 || risultatiWeb.length > 0) && (
                        <View style={styles.suggestionsContainer}>
                            <ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight: 200}}>
                                {suggerimentiLocali.map((item) => (
                                    <TouchableOpacity key={item.id} style={styles.suggestionItem} onPress={() => selezionaLocaleEsistente(item)}>
                                        <View>
                                            <Text style={styles.suggestionTitle}>{item.nome}</Text>
                                            <Text style={[styles.suggestionSub, {color: colors.primary}]}>
                                                Già visitato {item.visite.length} {item.visite.length === 1 ? 'volta' : 'volte'}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                                {risultatiWeb.map((item, idx) => (
                                    <TouchableOpacity key={idx} style={styles.suggestionItem} onPress={() => selezionaLocaleWeb(item)}>
                                        <Text style={styles.suggestionTitle}>{item.name || item.display_name.split(',')[0]}</Text>
                                        <Text style={styles.suggestionSub} numberOfLines={1}>{item.address?.city || ''} {item.address?.road}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}
                </View>

                {showAddressField && (
                    <View style={{marginTop: 15}}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Indirizzo</Text>
                            <TextInput style={styles.input} value={luogo} onChangeText={setLuogo} placeholder="Indirizzo..." placeholderTextColor={colors.textSecondary} />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Data Visita</Text>
                            <TouchableOpacity style={styles.dateButton} onPress={()=>setShowDatePicker(!showDatePicker)}>
                                <Text style={{color: colors.text, fontFamily: 'Lato_700Bold'}}>{dataVisita.toLocaleDateString('it-IT')}</Text>
                                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        {showDatePicker && (<DateTimePicker value={dataVisita} mode="date" display="spinner" onChange={(e,d) => {setShowDatePicker(Platform.OS==='ios'); setDataVisita(d||dataVisita);}} />)}
                        
                        <View style={styles.separator} />
                        
                        <Text style={styles.sectionHeader}>La tua Esperienza</Text>
                        <View style={styles.card}>
                            <RatingRow label="Location" valore={voti.location} categoria="location" />
                            <RatingRow label="Menu" valore={voti.menu} categoria="menu" />
                            <RatingRow label="Servizio" valore={voti.servizio} categoria="servizio" />
                            <RatingRow label="Conto" valore={voti.conto} categoria="conto" />
                        </View>

                        <TouchableOpacity style={styles.toggleButton} onPress={toggleAdditionalNotes}>
                            <Text style={styles.toggleText}>Dettagli & Spesa</Text>
                            <Ionicons name={showAdditionalNotes ? "chevron-up" : "chevron-down"} size={20} color={colors.text} />
                        </TouchableOpacity>

                        {showAdditionalNotes && (
                            <View style={styles.additionalNotesContainer}>
                                <View style={styles.rowInputs}>
                                    <View style={{flex:1}}><Text style={styles.label}>Totale (€)</Text><TextInput style={styles.input} keyboardType="decimal-pad" value={spesaTotale} onChangeText={handleSpesaChange} placeholder="0.00" placeholderTextColor={colors.textSecondary} /></View>
                                    <View style={{flex:0.6, marginLeft:10}}><Text style={styles.label}>Persone</Text><TextInput style={styles.input} keyboardType="number-pad" value={persone} onChangeText={handlePersoneChange} placeholder="1" placeholderTextColor={colors.textSecondary} /></View>
                                </View>
                                <View style={styles.divider} />
                                <SelectorSection title="Cucina" data={listCucina} selected={tags} onSelect={(t) => toggleItem(t, tags, setTags)} />
                                <SelectorSection title="Occasione" data={listOccasioni} selected={occasioni} onSelect={(o) => toggleItem(o, occasioni, setOccasioni)} />
                                <SelectorSection title="Servizi" data={listServizi} selected={servizi} onSelect={(s) => toggleItem(s, servizi, setServizi)} />
                            </View>
                        )}
                        
                        <View style={styles.separator} />
                        
                        <Text style={styles.sectionHeader}>Foto & Note</Text>
                        {immagini.length > 0 && (<ScrollView horizontal style={{marginBottom:10}}>{immagini.map((u,i)=>(<TouchableOpacity key={i} onPress={()=>setCopertina(u)} style={[styles.photoWrapper, copertina===u && {borderColor: colors.primary, borderWidth: 2}]}><Image source={{uri:u}} style={{width:'100%', height:'100%'}} /></TouchableOpacity>))}</ScrollView>)}
                        
                        <TouchableOpacity style={styles.imageButton} onPress={async () => {
                            let r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, quality: 0.7 });
                            if (!r.canceled) { const n = r.assets.map(a=>a.uri); setImmagini([...immagini, ...n]); if(!copertina) setCopertina(n[0]); }
                        }}>
                            <Ionicons name="images-outline" size={24} color={colors.primary} />
                            <Text style={styles.imageButtonText}>Aggiungi Foto</Text>
                        </TouchableOpacity>
                        
                        <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Scrivi i tuoi pensieri..." placeholderTextColor={colors.textSecondary} value={note} onChangeText={setNote} onFocus={() => setTimeout(()=>scrollViewRef.current?.scrollToEnd(), 200)} />
                    </View>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  // Header sistemato per Android e iOS
  modalHeader: { 
      flexDirection: 'row', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      paddingHorizontal: 20, 
      paddingVertical: 15, 
      borderBottomWidth: 1, 
      borderBottomColor: colors.border, 
      backgroundColor: colors.card,
      // Aggiunge spazio extra in alto solo su Android perché SafeAreaView a volte non basta nei modali
      paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 15 
  },
  modalTitle: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 18, color: colors.text },
  
  sectionHeader: { fontFamily: 'LibreBaskerville_700Bold', fontSize: 20, color: colors.text, marginBottom: 15 },
  label: { fontFamily: 'Lato_700Bold', fontSize: 12, color: colors.textSecondary, marginBottom: 5, textTransform: 'uppercase' },
  
  input: { backgroundColor: colors.inputBg, color: colors.text, padding: 15, borderRadius: 12, fontFamily: 'Lato_400Regular', fontSize: 16 },
  inputGroup: { marginBottom: 20 },
  rowInputs: { flexDirection: 'row', marginBottom: 15 },
  
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 15, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, justifyContent: 'space-between' },
  ratingLabel: { fontFamily: 'Lato_400Regular', fontSize: 16, color: colors.text, flex: 1 },
  starsContainer: { flexDirection: 'row', marginRight: 10 },
  singleVoteText: { fontFamily: 'Lato_700Bold', color: colors.primary, width: 25, textAlign: 'right' },
  
  tagButton: { backgroundColor: colors.tint, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: 'transparent' },
  tagText: { fontFamily: 'Lato_400Regular', color: colors.text, fontSize: 13 },
  
  suggestionsContainer: { position: 'absolute', top: 85, left: 0, right: 0, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, zIndex: 1000, elevation: 5 },
  suggestionItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: colors.divider },
  suggestionTitle: { fontFamily: 'Lato_700Bold', color: colors.text },
  suggestionSub: { fontFamily: 'Lato_400Regular', color: colors.textSecondary, fontSize: 12 },
  
  dateButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.inputBg, padding: 15, borderRadius: 12 },
  toggleButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  toggleText: { fontFamily: 'Lato_700Bold', color: colors.text },
  additionalNotesContainer: { marginTop: 10, padding: 15, backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  
  photoWrapper: { width: 70, height: 70, borderRadius: 8, overflow: 'hidden', marginRight: 10 },
  imageButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, borderStyle: 'dashed', marginBottom: 15, backgroundColor: colors.inputBg },
  imageButtonText: { marginLeft: 10, color: colors.primary, fontFamily: 'Lato_700Bold' },
  textArea: { height: 100, textAlignVertical: 'top' },
  separator: { height: 1, backgroundColor: colors.divider, marginVertical: 25 },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: 15 }
});