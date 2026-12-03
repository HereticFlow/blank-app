import { useSQLiteContext } from 'expo-sqlite';
import { useCallback,useMemo,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert,Text,View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Page,Card,Input,Btn,H } from '../../lib/ui';
import { id,stamp } from '../../lib/db';
import { colors } from '../../lib/ui';

type Line={id:string,description:string,quantity:string,unitPrice:string,vat:string};
const newLine=():Line=>({id:id(),description:'',quantity:'1',unitPrice:'0',vat:'21'});
const esc=(s:any)=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] as string));
const num=(s:string)=>{const n=Number(String(s).replace(',','.'));return Number.isFinite(n)&&n>=0?n:0;};

export default function Business(){
 const db=useSQLiteContext();const [jobs,setJobs]=useState<any[]>([]);const [docs,setDocs]=useState<any[]>([]);
 const [chosen,setChosen]=useState('');const [kind,setKind]=useState('Devis');const [title,setTitle]=useState('');const [lines,setLines]=useState<Line[]>([newLine()]);const [region,setRegion]=useState('Flandre');const [work,setWork]=useState('Pompe à chaleur');const [grants,setGrants]=useState<any[]>([]);
 const load=useCallback(async()=>{setJobs(await db.getAllAsync<any>('SELECT id,title FROM jobs ORDER BY created_at DESC'));setDocs(await db.getAllAsync<any>('SELECT documents.*,jobs.title job_title FROM documents LEFT JOIN jobs ON jobs.id=documents.job_id ORDER BY documents.created_at DESC'));setGrants(await db.getAllAsync<any>('SELECT grants.*,jobs.title job_title FROM grants LEFT JOIN jobs ON jobs.id=grants.job_id ORDER BY grants.created_at DESC'))},[db]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const totals=useMemo(()=>lines.reduce((a,l)=>{const base=num(l.quantity)*num(l.unitPrice);const vat=base*num(l.vat)/100;a.subtotal+=base;a.vat+=vat;return a;},{subtotal:0,vat:0}),[lines]);
 const total=totals.subtotal+totals.vat;
 const money=(n:number)=>n.toLocaleString('fr-BE',{style:'currency',currency:'EUR'});
 function patchLine(lineId:string,patch:Partial<Line>){setLines(prev=>prev.map(l=>l.id===lineId?{...l,...patch}:l));}
 async function createDoc(){
  if(!chosen)return Alert.alert('Chantier requis','Créez ou sélectionnez un chantier.');
  if(!title.trim())return Alert.alert('Titre requis');
  if(!lines.some(l=>l.description.trim()))return Alert.alert('Ligne requise','Ajoutez au moins une prestation ou un matériel.');
  if(lines.some(l=>l.description.trim()&&num(l.quantity)<=0))return Alert.alert('Quantité invalide','Chaque ligne doit avoir une quantité supérieure à zéro.');
  const saved=lines.filter(l=>l.description.trim()).map(l=>({...l,quantity:num(l.quantity),unitPrice:num(l.unitPrice),vat:num(l.vat),lineTotal:num(l.quantity)*num(l.unitPrice)*(1+num(l.vat)/100)}));
  const docId=id();const job=jobs.find(j=>j.id===chosen);
  await db.runAsync('INSERT INTO documents(id,job_id,kind,title,amount,status,created_at,line_items) VALUES(?,?,?,?,?,?,?,?)',docId,chosen,kind,title.trim(),total,'Brouillon',stamp(),JSON.stringify(saved));
  const rows=saved.map(l=>`<tr><td>${esc(l.description)}</td><td class="r">${l.quantity}</td><td class="r">${money(l.unitPrice)}</td><td class="r">${l.vat}%</td><td class="r">${money(l.quantity*l.unitPrice)}</td></tr>`).join('');
  const html=`<html><head><meta charset="utf-8"><style>body{font-family:Arial;padding:30px;color:#18231e}h1{color:#16866a}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{padding:10px 7px;border-bottom:1px solid #ddd;text-align:left;font-size:12px}.r{text-align:right}.totals{margin:24px 0 0 auto;width:240px}.totals div{display:flex;justify-content:space-between;padding:5px}.grand{font-size:18px;font-weight:bold;border-top:2px solid #16866a;margin-top:8px;padding-top:10px}small{color:#68756e}</style></head><body><h1>${kind}</h1><small>ChantierFlow · ${new Date().toLocaleDateString('fr-BE')}</small><h2>${esc(title)}</h2><p>Chantier : ${esc(job?.title||'')}</p><table><thead><tr><th>Description</th><th class="r">Qté</th><th class="r">Prix unitaire</th><th class="r">TVA</th><th class="r">HT</th></tr></thead><tbody>${rows}</tbody></table><div class="totals"><div><span>Sous-total HT</span><b>${money(totals.subtotal)}</b></div><div><span>TVA</span><b>${money(totals.vat)}</b></div><div class="grand"><span>Total TVAC</span><b>${money(total)}</b></div></div><p style="margin-top:40px"><small>Document préparatoire. Les coordonnées de l’entreprise, numéros légaux, conditions, échéances et mentions fiscales doivent être vérifiés avant émission officielle. Ce PDF n’est pas une facture électronique Peppol.</small></p></body></html>`;
  const pdf=await Print.printToFileAsync({html});await db.runAsync('UPDATE documents SET local_uri=? WHERE id=?',pdf.uri,docId);await Sharing.shareAsync(pdf.uri,{mimeType:'application/pdf',dialogTitle:'Partager '+kind});setTitle('');setLines([newLine()]);load();
 }
 async function shareDoc(d:any){if(d.local_uri)return Sharing.shareAsync(d.local_uri,{mimeType:'application/pdf'});Alert.alert('PDF indisponible','Ce document a été créé avant la génération PDF de cette version.');}
 async function createGrant(){if(!chosen)return Alert.alert('Chantier requis');const checklist=region==='Flandre'?['Facture finale détaillée','Attestation entrepreneur applicable','Photos des travaux','Preuve de paiement','Données du bâtiment et du demandeur']:['Vérifier le régime régional en vigueur','Factures et preuves de paiement','Attestations techniques applicables','Photos et données du bâtiment'];await db.runAsync('INSERT INTO grants(id,job_id,region,work_type,status,checklist,created_at) VALUES(?,?,?,?,?,?,?)',id(),chosen,region,work,'À préparer',JSON.stringify(checklist),stamp());load();}
 return <Page title="Documents & primes" subtitle="Devis détaillés, factures préparatoires et dossiers de prime.">
  <Card><H>1. Devis ou facture</H><Text style={{color:colors.muted}}>Chantier associé</Text>{jobs.map(j=><Btn key={j.id} title={(chosen===j.id?'✓ ':'')+j.title} light onPress={()=>setChosen(j.id)}/>)}
   <Btn title={'Type : '+kind+' · Basculer'} light onPress={()=>setKind(kind==='Devis'?'Facture':'Devis')}/>
   <Input value={title} onChangeText={setTitle} placeholder="Objet du document"/>
   <H>Lignes de travaux et matériel</H>
   {lines.map((l,i)=><View key={l.id} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.line,gap:7}}>
    <Text style={{fontWeight:'800',color:colors.ink}}>Ligne {i+1}</Text>
    <Input value={l.description} onChangeText={v=>patchLine(l.id,{description:v})} placeholder="Description (main-d’œuvre, matériel…)"/>
    <View style={{flexDirection:'row',gap:8}}><View style={{flex:1}}><Input value={l.quantity} onChangeText={v=>patchLine(l.id,{quantity:v})} placeholder="Quantité"/></View><View style={{flex:1}}><Input value={l.unitPrice} onChangeText={v=>patchLine(l.id,{unitPrice:v})} placeholder="Prix unitaire HT €"/></View></View>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{flex:1}}><Input value={l.vat} onChangeText={v=>patchLine(l.id,{vat:v})} placeholder="TVA %"/></View><Text style={{color:colors.muted,flex:1}}>HT : {money(num(l.quantity)*num(l.unitPrice))}</Text><Btn title="Supprimer" light onPress={()=>setLines(prev=>prev.length>1?prev.filter(x=>x.id!==l.id):prev)}/></View>
   </View>)}
   <Btn title="+ Ajouter une ligne" light onPress={()=>setLines(prev=>[...prev,newLine()])}/>
   <View style={{paddingTop:12,gap:5}}><Text style={{color:colors.muted}}>Sous-total HT : {money(totals.subtotal)}</Text><Text style={{color:colors.muted}}>TVA calculée : {money(totals.vat)}</Text><Text style={{fontSize:18,fontWeight:'900',color:colors.ink}}>Total TVAC : {money(total)}</Text></View>
   <Btn title="Créer le PDF et partager" onPress={createDoc}/>
  </Card>
  {docs.map(d=><Card key={d.id}><Text style={{fontWeight:'800',color:colors.ink}}>{d.kind} · {d.title}</Text><Text style={{color:colors.muted}}>{d.job_title} · {money(Number(d.amount)||0)} · {d.status}</Text><Btn title="Partager le PDF" light onPress={()=>shareDoc(d)}/></Card>)}
  <Card><H>2. Dossier de prime</H><Text style={{color:colors.muted}}>Checklist de préparation indicative, à vérifier selon les règles officielles en vigueur. Aucune décision d’éligibilité n’est rendue par l’application.</Text><Btn title={'Région : '+region+' · Changer'} light onPress={()=>setRegion(region==='Flandre'?'Wallonie':region==='Wallonie'?'Bruxelles':'Flandre')}/><Input value={work} onChangeText={setWork} placeholder="Type de travaux"/><Btn title="Créer le dossier pour le chantier" onPress={createGrant}/></Card>
  {grants.map(g=><Card key={g.id}><Text style={{fontWeight:'800',color:colors.ink}}>{g.work_type} · {g.region}</Text><Text style={{color:colors.muted}}>{g.job_title} · {g.status}</Text>{JSON.parse(g.checklist).map((x:any,i:number)=><Text key={i} style={{color:colors.muted}}>☐ {typeof x==='string'?x:x.label}</Text>)}</Card>)}
 </Page>;
}
