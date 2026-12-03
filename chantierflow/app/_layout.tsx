import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { migrate } from '../lib/db';
export default function Layout(){return <SQLiteProvider databaseName="chantierflow.db" onInit={migrate}><Stack screenOptions={{headerShown:false}}/></SQLiteProvider>}