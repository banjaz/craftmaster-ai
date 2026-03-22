import express from 'express';
import cors from 'cors';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import * as admin from 'firebase-admin';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import fs from 'fs';

// Load Firebase Config
let firestoreDb: admin.firestore.Firestore | null = null;
try {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    let credential = admin.credential.applicationDefault();
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      try {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
        credential = admin.credential.cert(serviceAccount);
        console.log('Using FIREBASE_SERVICE_ACCOUNT_KEY for Firebase Admin credentials.');
      } catch (e) {
        console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY. Ensure it is a valid JSON string.', e);
      }
    }

    if (!admin.apps.length) {
      admin.initializeApp({
        projectId: config.projectId,
        credential: credential
      });
    }
    firestoreDb = getFirestore(admin.app(), config.firestoreDatabaseId);
    console.log('Firebase Admin initialized with database:', config.firestoreDatabaseId);
  } else {
    console.warn('firebase-applet-config.json not found. Firebase Admin not initialized.');
  }
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
}

const app = express();
const PORT = 3000;

app.use(cors());

let stripeClient: Stripe | null = null;
function getStripe() {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key) {
      stripeClient = new Stripe(key, { apiVersion: '2026-02-25.clover' });
    }
  }
  return stripeClient;
}

// Webhook endpoint needs raw body
app.post('/api/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    return res.status(400).send('Stripe not configured');
  }

  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    if (endpointSecret && sig) {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } else {
      // Fallback for testing without webhook secret
      event = JSON.parse(req.body.toString());
    }
  } catch (err: any) {
    console.error(`Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId || session.client_reference_id;
    const type = session.metadata?.type;

    if (userId && firestoreDb) {
      try {
        const userRef = firestoreDb.collection('users').doc(userId);
        if (type === 'subscription') {
          await userRef.set({ isPro: true }, { merge: true });
          console.log(`Updated user ${userId} to Pro status.`);
        } else if (type === 'mana_pack') {
          const manaAmount = parseInt(session.metadata?.manaAmount || '100', 10);
          await userRef.set({ mana: FieldValue.increment(manaAmount) }, { merge: true });
          console.log(`Added ${manaAmount} mana to user ${userId}.`);
        }
      } catch (error: any) {
        console.error('Error updating Firestore:', error);
        console.error('Error details:', error?.message, error?.code, error?.stack);
        return res.status(500).json({ error: 'Failed to update user', details: error?.message });
      }
    } else {
      console.warn('Missing userId or firestoreDb not initialized');
    }
  }

  res.json({ received: true });
});

app.use(express.json());

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const stripe = getStripe();
    if (!stripe) {
      return res.status(500).json({ error: 'Stripe não está configurado. Adicione a STRIPE_SECRET_KEY nas variáveis de ambiente.' });
    }

    const { priceId, userId, type, manaAmount } = req.body;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: type === 'subscription' ? 'subscription' : 'payment',
      success_url: `${req.headers.origin}/?success=true&session_id={CHECKOUT_SESSION_ID}&type=${type}`,
      cancel_url: `${req.headers.origin}/?canceled=true`,
      client_reference_id: userId,
      metadata: {
        userId,
        type,
        manaAmount: manaAmount ? manaAmount.toString() : ''
      }
    });

    res.json({ url: session.url });
  } catch (error: any) {
    console.error('Stripe error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
