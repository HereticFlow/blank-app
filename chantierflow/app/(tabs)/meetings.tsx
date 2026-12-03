import { useCallback,useEffect,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert,Text,View,Switch } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { AudioModule,RecordingPresets,setAudioModeAsync,useAudioRecorder,useAudioRecorderState,useAudioPlayer,useAudioPlayerStatus } from 'expo-audio';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Page,Card,Input,Btn,H } from '../../lib/ui';
import { id,stamp } from '../../lib/db';
import { colors } from '../../lib/ui';

const duration=(ms:number)=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};

export default function Meetings(){
 const db=useSQLiteContext();
 const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);
 const player=useAudioPlayer(null,{updateInterval:500});
 const playerStatus=useAudioPlayerStatus(player);
 const [playingId,setPlayingId]=useState('');
 const recState=useAudioRecorderState(recorder);
 const [jobs,setJobs]=useState<any[]>([]);
 const [records,setRecords]=useState<any[]>([]);
 const [voiceNotes,setVoiceNotes]=useState<any[]>([]);
 const [recordingMode,setRecordingMode]=useState<'meeting'|'voice'>('meeting');
 const [chosen,setChosen]=useState('');
 const [title,setTitle]=useState('');
 const [participant,setParticipant]=useState('');
 const [consent,setConsent]=useState(false);
 const [saving,setSaving]=useState(false);
 const load=useCallback(async()=>{
   const js=await db.getAllAsync<any>('SELECT id,title FROM jobs ORDER BY created_at DESC');setJobs(js);
   if(!chosen&&js.length)setChosen(js[0].id);
   setRecords(await db.getAllAsync<any>('SELECT recordings.*,jobs.title job_title FROM recordings LEFT JOIN jobs ON jobs.id=recordings.job_id ORDER BY recordings.created_at DESC'));
   setVoiceNotes(await db.getAllAsync<any>('SELECT voice_notes.*,jobs.title job_title FROM voice_notes LEFT JOIN jobs ON jobs.id=voice_notes.job_id ORDER BY voice_notes.created_at DESC'));
 },[db,chosen]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 useEffect(()=>{setAudioModeAsync({playsInSilentMode:true,allowsRecording:true}).catch(()=>{});},[]);
 async function start(){
   if(recordingMode==='meeting'&&!chosen)return Alert.alert('Chantier requis','Associez le rendez-vous à un chantier.');
   if(!title.trim())return Alert.alert('Objet requis','Donnez un titre à cet enregistrement.');
   if(recordingMode==='meeting'&&!consent)return Alert.alert('Accord requis','Confirmez que les participants ont été informés et ont accepté l’enregistrement.');
   try{
     const permission=await AudioModule.requestRecordingPermissionsAsync();
     if(!permission.granted)return Alert.alert('Microphone non autorisé','Autorisez le microphone dans les réglages du téléphone.');
     await setAudioModeAsync({playsInSilentMode:true,allowsRecording:true});
     await recorder.prepareToRecordAsync();
     recorder.record();
   }catch(e){Alert.alert('Impossible de démarrer',String(e));}
 }
 async function stopAndSave(){
   if(!recState.isRecording)return;
   setSaving(true);
   try{
     const finalDuration=recState.durationMillis;
     await recorder.stop();
     const source=recorder.uri;
     if(!source)throw new Error('Le fichier audio n’a pas été créé.');
     const ext=source.split('.').pop()?.split('?')[0]||'m4a';
     const target=FS.documentDirectory+'meeting-'+id()+'.'+ext;
     await FS.copyAsync({from:source,to:target});
     if(recordingMode==='meeting'){
       await db.runAsync('INSERT INTO recordings(id,job_id,title,participant,audio_uri,duration_ms,consent_confirmed,ai_status,created_at) VALUES(?,?,?,?,?,?,?,?,?)',id(),chosen,title.trim(),participant.trim(),target,finalDuration,1,'À analyser (IA non connectée)',stamp());
     }else{
       await db.runAsync('INSERT INTO voice_notes(id,job_id,title,audio_uri,duration_ms,created_at) VALUES(?,?,?,?,?,?)',id(),chosen||null,title.trim(),target,finalDuration,stamp());
     }
     setTitle('');setParticipant('');setConsent(false);
     await load();
     Alert.alert(recordingMode==='meeting'?'Enregistrement sauvegardé':'Note vocale sauvegardée',recordingMode==='meeting'?'Le fichier audio est conservé localement. La transcription et l’analyse IA ne sont pas encore connectées.':'Votre note vocale est conservée localement sur ce téléphone.');
   }catch(e){Alert.alert('Erreur de sauvegarde',String(e));}
   finally{setSaving(false);}
 }
 async function togglePlayback(r:any){
   try{
     if(playingId===r.id&&playerStatus.playing){player.pause();return;}
     if(playingId!==r.id){player.pause();player.replace(r.audio_uri);setPlayingId(r.id);}
     if(playingId===r.id&&playerStatus.currentTime>=playerStatus.duration&&playerStatus.duration>0)await player.seekTo(0);
     player.play();
   }catch(e){Alert.alert('Lecture impossible',String(e));}
 }
 async function share(r:any){try{await Sharing.shareAsync(r.audio_uri,{dialogTitle:'Partager l’enregistrement'});}catch(e){Alert.alert('Partage impossible',String(e));}}
 return <Page title="Rendez-vous" subtitle="Enregistrez une réunion client, puis transformez-la en compte rendu exploitable.">
  <Card><H>Mode de capture</H><View style={{flexDirection:"row",gap:8}}><View style={{flex:1}}><Btn title="Réunion client" light={recordingMode!=="meeting"} disabled={recState.isRecording} onPress={()=>setRecordingMode("meeting")}/></View><View style={{flex:1}}><Btn title="Note vocale rapide" light={recordingMode!=="voice"} disabled={recState.isRecording} onPress={()=>setRecordingMode("voice")}/></View></View></Card>
  {recordingMode==="meeting"?<Card><H>1. Associer au chantier</H>{jobs.map(j=><Btn key={j.id} title={(chosen===j.id?'✓ ':'')+j.title} light onPress={()=>setChosen(j.id)}/>)}
   {!jobs.length?<Text style={{color:colors.muted}}>Créez d’abord un chantier dans l’onglet Chantiers.</Text>:null}
   <Input value={title} onChangeText={setTitle} placeholder="Objet : visite technique, diagnostic, devis…"/>
   <Input value={participant} onChangeText={setParticipant} placeholder="Nom du client / participant (facultatif)"/>
  </Card>:<Card><H>1. Note vocale</H><Text style={{color:colors.muted}}>Enregistrez une idée, une mesure ou un rappel personnel. Le chantier est facultatif.</Text><Input value={title} onChangeText={setTitle} placeholder="Titre : mesure, rappel, idée…"/><Btn title="Sans chantier" light onPress={()=>setChosen("")}/>{jobs.map(j=><Btn key={j.id} title={(chosen===j.id?"✓ ":"")+j.title} light onPress={()=>setChosen(j.id)}/>)}</Card>}
  <Card><H>2. Enregistrement audio</H>
   <Text style={{color:colors.muted}}>L’enregistrement démarre uniquement après votre action. En mode réunion, informez les personnes présentes et recueillez leur accord. La note vocale rapide est destinée à votre propre mémo.</Text>
   {recordingMode==='meeting'?<View style={{flexDirection:'row',alignItems:'center',gap:10,marginVertical:12}}><Switch value={consent} onValueChange={setConsent} disabled={recState.isRecording}/><Text style={{color:colors.ink,flex:1}}>J’ai informé les participants et obtenu leur accord.</Text></View>:null}
   <Text style={{fontSize:30,fontWeight:'900',textAlign:'center',color:recState.isRecording?'#C0392B':colors.ink,marginVertical:10}}>{duration(recState.durationMillis)}</Text>
   {recState.isRecording?<Btn title="■ Arrêter et sauvegarder" onPress={stopAndSave} disabled={saving}/>:<Btn title="● Démarrer l’enregistrement" onPress={start} disabled={saving}/>}
   {saving?<Text style={{color:colors.muted}}>Sauvegarde du fichier audio…</Text>:null}
  </Card>
  <Card><H>3. Ce que l’IA préparera</H>
   <Text style={{color:colors.muted}}>À partir de la transcription, le module devra proposer :</Text>
   <Text style={{color:colors.ink}}>• Compte rendu structuré du rendez-vous</Text>
   <Text style={{color:colors.ink}}>• Besoins, contraintes et demandes du client</Text>
   <Text style={{color:colors.ink}}>• Travaux, matériel et quantités à chiffrer</Text>
   <Text style={{color:colors.ink}}>• Questions ouvertes, décisions et prochaines actions</Text>
   <Text style={{color:colors.ink}}>• Pré-remplissage du dossier client, chantier et devis, après validation humaine</Text>
   <Text style={{color:colors.muted,marginTop:8}}>État actuel : capture audio locale uniquement. La transcription et l’analyse IA ne sont pas encore connectées ; aucune analyse n’est simulée.</Text>
  </Card>
  {voiceNotes.map(r=><Card key={r.id}><Text style={{fontWeight:"800",color:colors.ink}}>Note vocale · {r.title}</Text><Text style={{color:colors.muted}}>{r.job_title||"Sans chantier"} · {duration(r.duration_ms)} · {new Date(r.created_at).toLocaleString("fr-BE")}</Text><Btn title={playingId===r.id&&playerStatus.playing?"Ⅱ Mettre en pause":"▶ Écouter la note"} light onPress={()=>togglePlayback(r)}/><Btn title="Partager la note vocale" light onPress={()=>share(r)}/></Card>)}
  {records.map(r=><Card key={r.id}><Text style={{fontWeight:'800',color:colors.ink}}>{r.title}</Text><Text style={{color:colors.muted}}>{r.job_title} · {duration(r.duration_ms)} · {new Date(r.created_at).toLocaleString('fr-BE')}</Text><Text style={{color:colors.muted}}>Analyse : {r.ai_status}</Text><Btn title={playingId===r.id&&playerStatus.playing?'Ⅱ Mettre en pause':'▶ Écouter l’enregistrement'} light onPress={()=>togglePlayback(r)}/><Btn title="Partager le fichier audio" light onPress={()=>share(r)}/></Card>)}
 </Page>;
}
