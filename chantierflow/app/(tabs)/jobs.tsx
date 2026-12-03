import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { Page, Card, Input, Btn, H } from '../../lib/ui';
import { id, stamp } from '../../lib/db';
import { colors } from '../../lib/ui';

export default function Jobs() {
  const db = useSQLiteContext();
  const [rows,setRows] = useState<any[]>([]);
  const [clients,setClients] = useState<any[]>([]);
  const [clientId,setClientId] = useState('');
  const [title,setTitle] = useState('');
  const [address,setAddress] = useState('');
  const [notes,setNotes] = useState('');
  const load = useCallback(async () => {
    setClients(await db.getAllAsync('SELECT id,name FROM clients ORDER BY name'));
    setRows(await db.getAllAsync('SELECT jobs.*,clients.name client_name FROM jobs LEFT JOIN clients ON clients.id=jobs.client_id ORDER BY jobs.created_at DESC'));
  },[db]);
  useFocusEffect(useCallback(()=>{load()},[load]));
  async function add() {
    if (!title.trim()) return Alert.alert('Titre requis','Donnez un nom au chantier.');
    const jobId=id();
    await db.runAsync('INSERT INTO jobs(id,client_id,title,address,notes,created_at) VALUES(?,?,?,?,?,?)',jobId,clientId||null,title.trim(),address,notes,stamp());
    setTitle('');setAddress('');setNotes('');setClientId('');load();
  }
  async function cycle(x:any) {
    const next=x.status==='À planifier'?'En cours':x.status==='En cours'?'Terminé':'À planifier';
    await db.runAsync('UPDATE jobs SET status=? WHERE id=?',next,x.id);load();
  }
  return <Page title="Chantiers" subtitle="Chaque projet, son client et son suivi.">
    <Card><H>Nouveau chantier</H>
      <Text style={{color:colors.muted,fontWeight:'700'}}>Associer un client (facultatif)</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>
        <Btn title={clientId?'Client sélectionné ✓':'Sans client'} light onPress={()=>setClientId('')}/>
        {clients.map(c=><Btn key={c.id} title={(clientId===c.id?'✓ ':'')+c.name} light onPress={()=>setClientId(c.id)}/>)}
      </View>
      <Input value={title} onChangeText={setTitle} placeholder="Ex. Installation pompe à chaleur"/>
      <Input value={address} onChangeText={setAddress} placeholder="Adresse du chantier"/>
      <Input value={notes} onChangeText={setNotes} placeholder="Notes / consignes"/>
      <Btn title="Créer le chantier" onPress={add}/>
    </Card>
    {rows.map(x=><Card key={x.id}><Text style={{fontSize:17,fontWeight:'800',color:colors.ink}}>{x.title}</Text><Text style={{color:colors.muted}}>{x.client_name||'Client non associé'} · {x.address||'Adresse à compléter'}</Text><Btn title={'Statut : '+x.status+' · Modifier'} light onPress={()=>cycle(x)}/></Card>)}
    {!rows.length?<Text style={{textAlign:'center',color:colors.muted}}>Aucun chantier. Créez-en un ci-dessus.</Text>:null}
  </Page>;
}