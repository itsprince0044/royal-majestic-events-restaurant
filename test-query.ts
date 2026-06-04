import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import config from './firebase-applet-config.json' assert { type: "json" };
const app = initializeApp(config);
const db = getFirestore(app);
async function test() {
  try {
    const snap = await getDocs(collection(db, 'menu/items/data'));
    console.log("Success, docs:", snap.docs.length);
  } catch (e: any) {
    console.log("Error:", e.message);
  }
}
test();
