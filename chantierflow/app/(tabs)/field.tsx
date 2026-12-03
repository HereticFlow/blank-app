import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert, Image, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FS from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Page, Card, Input, Btn, H } from '../../lib/ui';
import { id, stamp } from '../../lib/db';
import { colors } from '../../lib/ui';

export default function Field() {
 const db=useSQLiteContext();
 const [jobs,setJobs]=useState<any[]>([]);
 const [chosen,setChosen]=useState('');
 const [interventions,setInterventions]=useState<any[]>([]);
 const [interventionId,setInterventionId]=useState('');
 const [title,setTitle]=useState('');
 const [notes,setNotes]=useState('');
 const [caption,setCaption]=useState('');
 const [photos,setPhotos]=useState<any[]>([]);
 const load=useCallback(async()=>{
   const js=await db.getAllAsync<any>('SELECT id,title FROM jobs ORDER BY created_at DESC');setJobs(js);
   if(!chosen&&js.length)setChosen(js[0].id);
 },[db,chosen]);
 const loadInterventions=useCallback(async()=>{
   if(!chosen){setInterventions([]);return;}
   const a=await db.getAllAsync<any>('SELECT * FROM interventions WHERE job_id=? ORDER BY created_at DESC',chosen);
   setInterventions(a);
   if(interventionId&&!a.some(x=>x.id===interventionId))setInterventionId('');
 },[db,chosen,interventionId]);
 const loadPhotos=useCallback(async()=>{
   if(!chosen){setPhotos([]);return;}
   setPhotos(await db.getAllAsync<any>('SELECT * FROM evidence WHERE job_id=? ORDER BY created_at DESC',chosen));
 },[db,chosen]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 useFocusEffect(useCallback(()=>{loadInterventions();loadPhotos()},[loadInterventions,loadPhotos]));
 async function addIntervention(){
   if(!chosen)return Alert.alert('Aucun chantier','Créez un chantier avant l’intervention.');
   if(!title.trim())return Alert.alert('Titre requis');
   await db.runAsync('INSERT INTO interventions(id,job_id,title,notes,created_at) VALUES(?,?,?,?,?)',id(),chosen,title.trim(),notes,stamp());
   setTitle('');setNotes('');await loadInterventions();
 }
 async function toggle(x:any){
   await db.runAsync('UPDATE interventions SET status=? WHERE id=?',x.status==='À faire'?'Terminée':'À faire',x.id);loadInterventions();
 }
 async function takePhoto(){
   if(!chosen)return Alert.alert('Aucun chantier','Créez un chantier avant.');
   const p=await ImagePicker.requestCameraPermissionsAsync();
   if(!p.granted)return Alert.alert('Autorisation caméra requise');
   const r=await ImagePicker.launchCameraAsync({quality:0.68});
   if(r.canceled)return;
   const a=r.assets[0];const uri=FS.documentDirectory+'evidence-'+id()+'.jpg';
   await FS.copyAsync({from:a.uri,to:uri});
   await db.runAsync('INSERT INTO evidence(id,job_id,intervention_id,uri,caption,created_at) VALUES(?,?,?,?,?,?)',id(),chosen,interventionId||null,uri,caption,stamp());
   setCaption('');await loadPhotos();
 }
 const safe=(s:any)=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
 async function makeReport(){
   if(!chosen)return Alert.alert('Sélectionnez un chantier');
   const job=await db.getFirstAsync<any>('SELECT jobs.*,clients.name client_name,clients.phone client_phone FROM jobs LEFT JOIN clients ON clients.id=jobs.client_id WHERE jobs.id=?',chosen);
   const ints=await db.getAllAsync<any>('SELECT * FROM interventions WHERE job_id=? ORDER BY created_at',chosen);
   const ev=await db.getAllAsync<any>('SELECT * FROM evidence WHERE job_id=? ORDER BY created_at',chosen);
   const imageBlocks:string[]=[];
   for(const p of ev.slice(0,20)){
     try{
       const info=await FS.getInfoAsync(p.uri);
       if(!info.exists)continue;
       const base64=await FS.readAsStringAsync(p.uri,{encoding:FS.EncodingType.Base64});
       imageBlocks.push(`<figure><img src="data:image/jpeg;base64,${base64}"><figcaption>${safe(p.caption||'Photo de chantier')} · ${new Date(p.created_at).toLocaleString('fr-BE')}</figcaption></figure>`);
     }catch(e){ imageBlocks.push(`<p class="muted">Photo non intégrée : ${safe(p.caption||'fichier indisponible')}</p>`); }
   }
   const html=`<html><head><meta charset="utf-8"><style>@page{margin:18mm}body{font-family:Arial;padding:8px;color:#18231e}h1{color:#16866a}h2{margin-top:24px;border-bottom:1px solid #ddd;padding-bottom:7px}.muted{color:#68756e}.item{padding:10px 0;border-bottom:1px solid #eee}.photos{display:flex;flex-wrap:wrap;gap:12px}figure{width:46%;margin:8px 0;break-inside:avoid}img{width:100%;height:180px;object-fit:contain}figcaption{font-size:10px;color:#68756e}</style></head><body><h1>Rapport d’intervention</h1><p class="muted">ChantierFlow · ${new Date().toLocaleString('fr-BE')}</p><h2>${safe(job?.title)}</h2><p>Client : ${safe(job?.client_name||'Non renseigné')}<br>Adresse : ${safe(job?.address||'Non renseignée')}</p><h2>Interventions</h2>${ints.map(x=>`<div class="item"><b>${safe(x.title)}</b> — ${safe(x.status)}<p>${safe(x.notes)}</p></div>`).join('')||'<p>Aucune intervention enregistrée.</p>'}<h2>Preuves photo (${imageBlocks.length})</h2><div class="photos">${imageBlocks.join('')}</div><p class="muted">Document généré depuis les informations saisies dans l’application. À vérifier avant transmission.</p></body></html>`;
   const file=await Print.printToFileAsync({html});
   await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',dialogTitle:'Partager le rapport'});
 }
 return <Page title="Sur le terrain" subtitle="Interventions, notes et preuves conservées sur le téléphone.">
  <Card><H>1. Choisir le chantier</H>{jobs.map(j=><Btn key={j.id} title={(chosen===j.id?'✓ ':'')+j.title} light onPress={()=>{setChosen(j.id);setInterventionId('')}}/>)}{!jobs.length?<Text style={{color:colors.muted}}>Créez d’abord un chantier dans l’onglet Chantiers.</Text>:null}</Card>
  {chosen?<Card><H>2. Intervention</H><Input value={title} onChangeText={setTitle} placeholder="Ex. Dépose de l'ancien équipement"/><Input value={notes} onChangeText={setNotes} placeholder="Travaux réalisés, mesures, réserves…"/><Btn title="Ajouter l’intervention" onPress={addIntervention}/>{interventions.map(x=><View key={x.id} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:colors.line}}><Text style={{fontWeight:'800',color:colors.ink}}>{x.title}</Text><Text style={{color:colors.muted}}>{x.notes||'Sans note'} · {x.status}</Text><Btn title={x.status==='À faire'?'Marquer terminée':'Réouvrir'} light onPress={()=>toggle(x)}/></View>)}</Card>:null}
  {chosen?<Card><H>3. Photos & preuves</H><Text style={{color:colors.muted}}>Les photos sont conservées dans le stockage privé de l’application et intégrées aux rapports PDF (20 photos maximum par rapport).</Text>{interventions.map(x=><Btn key={x.id} title={(interventionId===x.id?'✓ ':'')+x.title} light onPress={()=>setInterventionId(x.id)}/>)}<Input value={caption} onChangeText={setCaption} placeholder="Légende : avant / après / référence matériel…"/><Btn title="Prendre une photo et l’enregistrer" onPress={takePhoto}/>{photos.map(p=><View key={p.id} style={{marginTop:10}}><Image source={{uri:p.uri}} style={{width:'100%',height:180,borderRadius:12}}/><Text style={{color:colors.muted}}>{p.caption||'Photo de chantier'}</Text></View>)}</Card>:null}
  {chosen?<Card><H>4. Rapport PDF</H><Text style={{color:colors.muted}}>Le rapport comprend les informations du chantier, les interventions et les photos intégrées.</Text><Btn title="Générer et partager le rapport PDF" onPress={makeReport}/></Card>:null}
 </Page>;
}
