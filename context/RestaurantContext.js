import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

export const RestaurantContext = createContext();

// LISTE DI DEFAULT
const DEFAULT_CUCINA = ['Pizza', 'Pasta', 'Carne', 'Pesce', 'Sushi', 'Burger', 'Vegano', 'Etnico', 'Dolce', 'Bar'];
const DEFAULT_OCCASIONI = ['Colazione', 'Pranzo', 'Aperitivo', 'Cena', 'Brunch'];
const DEFAULT_PARTICOLARITA = ['Romantico', 'Vista Panoramica', 'Musica dal Vivo', 'Intimo', 'Caotico', 'Lussuoso', 'Economico'];
const DEFAULT_SERVIZI = ['Parcheggio', 'Accesso Disabili', 'Animali Ammessi', 'Wi-Fi', 'Area Bimbi', 'Tavoli all\'aperto'];

export const RestaurantProvider = ({ children }) => {
  const [ristoranti, setRistoranti] = useState([]);
  
  const [listCucina, setListCucina] = useState(DEFAULT_CUCINA);
  const [listOccasioni, setListOccasioni] = useState(DEFAULT_OCCASIONI);
  const [listParticolarita, setListParticolarita] = useState(DEFAULT_PARTICOLARITA);
  const [listServizi, setListServizi] = useState(DEFAULT_SERVIZI);

  useEffect(() => { caricaDati(); }, []);
  useEffect(() => { salvaDati(); }, [ristoranti, listCucina, listOccasioni, listParticolarita, listServizi]);

  const caricaDati = async () => {
    try {
      const datiSalvati = await AsyncStorage.getItem('db_ristoranti_v2');
      if (datiSalvati) setRistoranti(JSON.parse(datiSalvati));

      const savedCucina = await AsyncStorage.getItem('tags_cucina');
      if (savedCucina) setListCucina(JSON.parse(savedCucina));
      const savedOccasioni = await AsyncStorage.getItem('tags_occasioni');
      if (savedOccasioni) setListOccasioni(JSON.parse(savedOccasioni));
      const savedPart = await AsyncStorage.getItem('tags_particolarita');
      if (savedPart) setListParticolarita(JSON.parse(savedPart));
      const savedServizi = await AsyncStorage.getItem('tags_servizi');
      if (savedServizi) setListServizi(JSON.parse(savedServizi));
    } catch (e) { console.error(e); }
  };

  const salvaDati = async () => {
    try {
      await AsyncStorage.setItem('db_ristoranti_v2', JSON.stringify(ristoranti));
      await AsyncStorage.setItem('tags_cucina', JSON.stringify(listCucina));
      await AsyncStorage.setItem('tags_occasioni', JSON.stringify(listOccasioni));
      await AsyncStorage.setItem('tags_particolarita', JSON.stringify(listParticolarita));
      await AsyncStorage.setItem('tags_servizi', JSON.stringify(listServizi));
    } catch (e) { console.error(e); }
  };

  const gestisciTag = (tipoLista, azione, valore) => {
    let setter;
    let listaAttuale;
    switch(tipoLista) {
        case 'cucina': setter = setListCucina; listaAttuale = listCucina; break;
        case 'occasioni': setter = setListOccasioni; listaAttuale = listOccasioni; break;
        case 'particolarita': setter = setListParticolarita; listaAttuale = listParticolarita; break;
        case 'servizi': setter = setListServizi; listaAttuale = listServizi; break;
        default: return;
    }
    if (azione === 'add') { if (!listaAttuale.includes(valore)) setter([...listaAttuale, valore]); } 
    else if (azione === 'remove') { setter(listaAttuale.filter(item => item !== valore)); }
  };

  const importaDati = async (jsonString) => {
    try {
      const backup = JSON.parse(jsonString);
      if (Array.isArray(backup)) { setRistoranti(backup); } 
      else if (backup.ristoranti) {
          setRistoranti(backup.ristoranti);
          if(backup.tags) {
              if(backup.tags.cucina) setListCucina(backup.tags.cucina);
              if(backup.tags.occasioni) setListOccasioni(backup.tags.occasioni);
              if(backup.tags.particolarita) setListParticolarita(backup.tags.particolarita);
              if(backup.tags.servizi) setListServizi(backup.tags.servizi);
          }
      }
      return true;
    } catch (e) { return false; }
  };

  const getDatiCompleti = () => {
      return { ristoranti, tags: { cucina: listCucina, occasioni: listOccasioni, particolarita: listParticolarita, servizi: listServizi } };
  };

  const aggiungiVisita = (nome, luogo, datiVisita, coordinate = null) => {
    const nomeNormalizzato = nome.trim();
    setRistoranti(prev => {
      const esiste = prev.findIndex(r => r.nome.toLowerCase() === nomeNormalizzato.toLowerCase());
      if (esiste >= 0) {
        const aggiornati = [...prev];
        aggiornati[esiste].visite.unshift(datiVisita);
        aggiornati[esiste].luogo = luogo;
        if (coordinate) aggiornati[esiste].coordinate = coordinate;
        return aggiornati;
      } else {
        const nuovo = { id: Date.now().toString(), nome: nomeNormalizzato, luogo: luogo, coordinate: coordinate, visite: [datiVisita] };
        return [nuovo, ...prev];
      }
    });
  };

  const modificaVisita = (idVecchioRistorante, idVisita, datiVisitaAggiornati, nuovoNome, nuovoLuogo, nuoveCoordinate = null) => {
    setRistoranti(prev => {
      let lista = [...prev];
      const indiceVecchio = lista.findIndex(r => r.id === idVecchioRistorante);
      if (indiceVecchio === -1) return prev;
      const vecchioRistorante = lista[indiceVecchio];

      if (vecchioRistorante.nome.toLowerCase() === nuovoNome.trim().toLowerCase()) {
        const visiteAggiornate = vecchioRistorante.visite.map(v => v.idVisita === idVisita ? { ...v, ...datiVisitaAggiornati } : v);
        const coordinateFinali = nuoveCoordinate || vecchioRistorante.coordinate;
        lista[indiceVecchio] = { ...vecchioRistorante, luogo: nuovoLuogo, coordinate: coordinateFinali, visite: visiteAggiornate };
        return lista;
      }

      const visiteDepurate = vecchioRistorante.visite.filter(v => v.idVisita !== idVisita);
      if (visiteDepurate.length === 0) lista.splice(indiceVecchio, 1);
      else lista[indiceVecchio] = { ...vecchioRistorante, visite: visiteDepurate };

      const nomeTarget = nuovoNome.trim();
      const indiceNuovo = lista.findIndex(r => r.nome.toLowerCase() === nomeTarget.toLowerCase());

      if (indiceNuovo >= 0) {
        lista[indiceNuovo].visite.unshift(datiVisitaAggiornati);
        lista[indiceNuovo].luogo = nuovoLuogo;
        if (nuoveCoordinate) lista[indiceNuovo].coordinate = nuoveCoordinate;
      } else {
        const nuovoRistorante = { id: Date.now().toString(), nome: nomeTarget, luogo: nuovoLuogo, coordinate: nuoveCoordinate, visite: [datiVisitaAggiornati] };
        lista.unshift(nuovoRistorante);
      }
      return lista;
    });
  };

  const eliminaVisita = (ristoranteId, visitaId) => {
    setRistoranti(prev => prev.map(r => {
        if (r.id === ristoranteId) { const nuoveVisite = r.visite.filter(v => v.idVisita !== visitaId); return { ...r, visite: nuoveVisite }; }
        return r;
      }).filter(r => r.visite.length > 0));
  };

  // --- NUOVA: ELIMINA L'INTERO RISTORANTE ---
  const eliminaRistorante = (ristoranteId) => {
      setRistoranti(prev => prev.filter(r => r.id !== ristoranteId));
  };

  const getMediaRistorante = (visite) => {
    if (!visite || visite.length === 0) return 0;
    const somma = visite.reduce((acc, curr) => acc + parseFloat(curr.media), 0);
    return (somma / visite.length).toFixed(1);
  };

  const cancellaTutto = async () => {
    try { 
        await AsyncStorage.multiRemove(['db_ristoranti_v2', 'tags_cucina', 'tags_occasioni', 'tags_particolarita', 'tags_servizi']); 
        setRistoranti([]); 
        setListCucina(DEFAULT_CUCINA);
        setListOccasioni(DEFAULT_OCCASIONI);
        setListParticolarita(DEFAULT_PARTICOLARITA);
        setListServizi(DEFAULT_SERVIZI);
    } catch(e){}
  };

  return (
    <RestaurantContext.Provider value={{ 
        ristoranti, aggiungiVisita, modificaVisita, eliminaVisita, eliminaRistorante, getMediaRistorante, cancellaTutto, importaDati, getDatiCompleti,
        listCucina, listOccasioni, listParticolarita, listServizi, gestisciTag 
    }}>
      {children}
    </RestaurantContext.Provider>
  );
};