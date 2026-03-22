/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { AuthView } from './components/AuthView';
import { CraftMaster } from './components/CraftMaster';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

import { getDefaultChallenges } from './utils/challenges';

export default function App() {
  const [user, loading, error] = useAuthState(auth);
  const [theme, setTheme] = React.useState<string>('dark');

  useEffect(() => {
    if (user) {
      const userRef = doc(db, 'users', user.uid);
      getDoc(userRef).then((docSnap) => {
        if (!docSnap.exists()) {
          setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            createdAt: new Date().toISOString(),
            role: 'user',
            mana: 50,
            xp: 0,
            isPro: false,
            challenges: getDefaultChallenges(),
            lastChallengeReset: new Date().toISOString().split('T')[0],
            manaConsumption: {}
          });
        }
      });
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900">
        <Loader2 className="w-12 h-12 animate-spin text-ai-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-900 text-white p-6">
        <div className="mc-panel p-8 max-w-md w-full text-center">
          <h2 className="text-2xl font-pixel text-red-500 mb-4">Auth Error</h2>
          <p className="text-zinc-300 mb-6 font-sans">{error.message}</p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-3 mc-button text-white font-pixel text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {user ? (
        user.emailVerified ? (
          <CraftMaster theme={theme} setTheme={setTheme} />
        ) : (
          <div className="min-h-screen flex items-center justify-center bg-zinc-900 text-white p-6">
            <div className="mc-panel p-8 max-w-md w-full text-center">
              <h2 className="text-2xl font-pixel text-amber-500 mb-4">Verifique seu Email</h2>
              <p className="text-zinc-300 mb-6 font-sans">
                Enviamos um link de confirmação para <strong>{user.email}</strong>. 
                Por favor, verifique sua caixa de entrada e spam.
              </p>
              <button 
                onClick={() => auth.signOut()}
                className="w-full py-3 mc-button text-white font-pixel text-sm"
              >
                Voltar para o Login
              </button>
            </div>
          </div>
        )
      ) : (
        <AuthView />
      )}
    </ErrorBoundary>
  );
}
