import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const app = initializeApp({
  apiKey: 'AIzaSyB_EHrziSB571jBBdJBuYlHXJV-u2BJU5I',
  authDomain: 'ai-mock-interview-6d22d.firebaseapp.com',
  projectId: 'ai-mock-interview-6d22d',
  storageBucket: 'ai-mock-interview-6d22d.firebasestorage.app',
  messagingSenderId: '267673456650',
  appId: '1:267673456650:web:00b64dae6edebe3623cff3',
})

export const auth = getAuth(app)
