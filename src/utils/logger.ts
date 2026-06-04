import { addDoc, collection } from 'firebase/firestore';
import { db, auth } from '../firebase';

export async function logSystemActivity(
  actionType: string,
  targetResource: string,
  details: string,
  result: 'SUCCESS' | 'FAILURE',
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' = 'INFO'
) {
  try {
    const user = auth.currentUser;
    // Mocking an IP address for the front-end simulation
    const mockIp = `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

    await addDoc(collection(db, 'activity'), {
      timestamp: new Date().toISOString(),
      action: actionType,
      targetResource,
      details,
      result,
      level,
      userId: user?.uid || 'guest',
      userEmail: user?.email || 'guest@majestic.com',
      ipAddress: mockIp
    });
  } catch (error) {
    console.error('Failed to log system activity:', error);
  }
}
