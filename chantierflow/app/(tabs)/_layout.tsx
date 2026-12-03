import {Tabs} from 'expo-router'; import {Ionicons} from '@expo/vector-icons';
export default function TabsLayout(){return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:'#16866A',tabBarStyle:{height:65,paddingBottom:8,paddingTop:6}}}>
<Tabs.Screen name="index" options={{title:'Accueil',tabBarIcon:({color,size})=><Ionicons name="home-outline" color={color} size={size}/>}}/>
<Tabs.Screen name="clients" options={{title:'Clients',tabBarIcon:({color,size})=><Ionicons name="people-outline" color={color} size={size}/>}}/>
<Tabs.Screen name="jobs" options={{title:'Chantiers',tabBarIcon:({color,size})=><Ionicons name="construct-outline" color={color} size={size}/>}}/>
<Tabs.Screen name="field" options={{title:'Terrain',tabBarIcon:({color,size})=><Ionicons name="camera-outline" color={color} size={size}/>}}/>
<Tabs.Screen name="meetings" options={{title:'Rendez-vous',tabBarIcon:({color,size})=><Ionicons name="mic-outline" color={color} size={size}/>}}/>
<Tabs.Screen name="business" options={{title:'Documents',tabBarIcon:({color,size})=><Ionicons name="receipt-outline" color={color} size={size}/>}}/>
</Tabs>}