import React, { useContext, useState, useEffect } from 'react';
import { View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { RestaurantContext } from '../context/RestaurantContext';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Image as SvgImage, Defs, ClipPath, Polygon } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

export default function MapScreen({ navigation }) {
  const { ristoranti } = useContext(RestaurantContext);
  const { colors, isDark } = useTheme();
  const [markers, setMarkers] = useState([]);

  useEffect(() => {
    const validi = ristoranti.filter(r => r.coordinate && r.coordinate.latitude);
    setMarkers(validi);
  }, [ristoranti]);

  const initialRegion = { latitude: 41.8719, longitude: 12.5674, latitudeDelta: 8, longitudeDelta: 8 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MapView 
        style={{ width: '100%', height: '100%' }} 
        initialRegion={initialRegion}
        showsUserLocation={true}
        userInterfaceStyle={isDark ? 'dark' : 'light'}
      >
        {markers.map((ristorante) => {
          const copertina = ristorante.visite[0]?.copertina;
          const markerKey = `${ristorante.id}-${copertina ? 'img' : 'icon'}`;

          return (
            <Marker
              key={markerKey}
              coordinate={ristorante.coordinate}
              onPress={() => navigation.navigate('RestaurantDetail', { ristoranteId: ristorante.id })}
              centerOffset={{ x: 0, y: -35 }}
              tracksViewChanges={true}
            >
              {copertina ? (
                <View style={{ width: 60, height: 70, alignItems: 'center', justifyContent: 'flex-start' }}>
                    <Svg width={60} height={70}>
                        <Defs><ClipPath id="clip"><Circle cx={30} cy={30} r={26} /></ClipPath></Defs>
                        <Polygon points="30,70 20,50 40,50" fill="white" />
                        <Circle cx={30} cy={30} r={30} fill="white" />
                        <SvgImage x={4} y={4} width={52} height={52} href={{ uri: copertina }} preserveAspectRatio="xMidYMid slice" clipPath="url(#clip)" />
                    </Svg>
                </View>
              ) : (
                <View style={{ alignItems: 'center', width: 60, height: 70 }}>
                   <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="restaurant" size={24} color="#fff" />
                   </View>
                   <View style={{ width: 0, height: 0, marginTop: -2, borderStyle: 'solid', borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 0, borderTopWidth: 12, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: 'transparent', borderTopColor: '#fff' }} />
                </View>
              )}
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
}