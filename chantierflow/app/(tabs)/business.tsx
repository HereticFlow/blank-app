import { useSQLiteContext } from 'expo-sqlite';
import { useCallback,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert,Text,View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Page,Card,Input,Btn,H } from '../../lib/ui';
import { id,stamp } from '../../lib/db';
import { colors } from '../../lib/ui';

export default function Business(){
 const db=useSQLiteContext();const [jobs,setJobs]=useState<any[]>([]);const [docs,setDocs]=useState<any[]>([]);
 const [chosen,setChosen]=useState('');const [kind,setKind]=useState('Devis');const [title,setTitle]=useState('');const [amount,setAmount]=useState('');const [details,setDetails]=useState('');const [region,setRegion]=useState('Flandre');const [work,setWork]=useState('Pompe à chaleur');const [grants,setGrants]=useState<any[]>([]);
 const load=useCallback(async()=>{setJobs(await db.getAllAsync<any>('SELECT id,title FROM jobs ORDER BY created_at DESC'));setDocs(await db.getAllAsync<any>('SELECT documents.*,jobs.title job_title FROM documents LEFT JOIN jobs ON jobs.id=documents.job_id ORDER BY documents.created_at DESC'));setGrants(await db.getAllAsync<any>('SELECT grants.*,jobs.title job_title FROM grants LEFT JOIN jobs ON jobs.id=grants.job_id ORDER BY grants.created_at DESC'))},[db]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 async function createDoc(){
  if(!chosen)return Alert.alert('Chantier requis','Créez ou sélectionnez un chantier.');
  if(!title.trim())return Alert.alert('Titre requis');
  const val=Number(amount.replace(',','.'));if(!Number.isFinite(val)||val<0)return Alert.alert('Montant invalide');
  const docId=id();await db.runAsync('INSERT INTO documents(id,job_id,kind,title,amount,status,created_at) VALUES(?,?,?,?,?,?,?)',docId,chosen,kind,title.trim(),val,'Brouillon',stamp());
  const job=jobs.find(j=>j.id===chosen);const html=`<html><head><meta charset="utf-8"><style>body{font-family:Arial;padding:32px;color:#18231e}h1{color:#16866a}.total{font-size:24px;font-weight:bold;margin-top:30px}small{color:#68756e}</style></head><body><h1>${kind}</h1><small>ChantierFlow · ${new Date().toLocaleDateString('fr-BE')}</small><h2>${title.replace(/[&<>"]/g,'')}</h2><p>Chantier : ${(job?.title||'').replace(/[&<>"]/g,'')}</p><p>${details.replace(/[&<>"]/g,'').replace(/\n/g,'<br>')}</p><div class="total">Total : ${val.toFixed(2)} €</div><p><small>Document préparatoire. Vérifier les mentions légales et fiscales applicables avant émission officielle.</small></p></body></html>`;
  const pdf=await Print.printToFileAsync({html});await db.runAsync('UPDATE documents SET local_uri=? WHERE id=?',pdf.uri,docId);await Sharing.shareAsync(pdf.uri,{mimeType:'application/pdf',dialogTitle:'Partager '+kind});setTitle('');setAmount('');setDetails('');load();
 }
 async function shareDoc(d:any){if(d.local_uri)return Sharing.shareAsync(d.local_uri,{mimeType:'application/pdf'});Alert.alert('PDF indisponible','Ce document a été créé avant la génération PDF de cette version.');}
 async function createGrant(){if(!chosen)return Alert.alert('Chantier requis');const checklist=region==='Flandre'?['Facture finale détaillée','Attestation entrepreneur applicable','Photos des travaux','Preuve de paiement','Données du bâtiment et du demandeur']:['Vérifier le régime régional en vigueur','Factures et preuves de paiement','Attestations techniques applicables','Photos et données du bâtiment'];await db.runAsync('INSERT INTO grants(id,job_id,region,work_type,status,checklist,created_at) VALUES(?,?,?,?,?,?,?)',id(),chosen,region,work,'À préparer',JSON.stringify(checklist),stamp());load();}
 async function toggleCheck(g:any,item:string){const list=JSON.parse(g.checklist);const next=list.map((x:any)=>typeof x==='string'?x:{...x});const updated=next.map((x:any)=>x===item?{label:x,done:true}:x);await db.runAsync('UPDATE grants SET checklist=? WHERE id=?',JSON.stringify(updated),g.id);load();}
 return <Page title="Documents & primes" subtitle="Préparez vos documents depuis les données du chantier.">
  <Card><H>1. Devis ou facture</H><Text style={{color:colors.muted}}>Chantier associé</Text>{jobs.map(j=><Btn key={j.id} title={(chosen===j.id?'✓ ':'')+j.title} light onPress={()=>setChosen(j.id)}/>)}
   <Btn title={'Type : '+kind+' · Basculer'} light onPress={()=>setKind(kind==='Devis'?'Facture':'Devis')}/>
   <Input value={title} onChangeText={setTitle} placeholder="Objet du document"/>
   <Input value={amount} onChangeText={setAmount} placeholder="Montant total en €" />
   <Input value={details} onChangeText={setDetails} placeholder="Détail des travaux / conditions" />
   <Btn title="Créer le PDF et partager" onPress={createDoc}/>
  </Card>
  {docs.map(d=><Card key={d.id}><Text style={{fontWeight:'800',color:colors.ink}}>{d.kind} · {d.title}</Text><Text style={{color:colors.muted}}>{d.job_title} · {Number(d.amount).toFixed(2)} € · {d.status}</Text><Btn title="Partager le PDF" light onPress={()=>shareDoc(d)}/></Card>)}
  <Card><H>2. Dossier de prime</H><Text style={{color:colors.muted}}>Checklist de préparation indicative, à vérifier selon les règles officielles en vigueur. Aucune décision d’éligibilité n’est rendue par l’application.</Text>
   <Btn title={'Région : '+region+' · Changer'} light onPress={()=>setRegion(region==='Flandre'?'Wallonie':region==='Wallonie'?'Bruxelles':'Flandre')}/>
   <Input value={work} onChangeText={setWork} placeholder="Type de travaux"/>
   <Btn title="Créer le dossier pour le chantier" onPress={createGrant}/>
  </Card>
  {grants.map(g=><Card key={g.id}><Text style={{fontWeight:'800',color:colors.ink}}>{g.work_type} · {g.region}</Text><Text style={{color:colors.muted}}>{g.job_title} · {g.status}</Text>{JSON.parse(g.checklist).map((x:any,i:number)=><Text key={i} style={{color:colors.muted}}>☐ {typeof x==='string'?x:x.label}</Text>)}</Card>)}
 </Page>;
}