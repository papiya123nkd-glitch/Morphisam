import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query as firestoreQuery, 
  orderBy, 
  serverTimestamp as firestoreTimestamp,
  getDocFromServer,
  where,
  runTransaction
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile, Transaction, Product, Customer, Banner, RawMaterial } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to remove undefined values for Firebase
const sanitizeData = (data: any): any => {
  if (data === null || data === undefined) return null;
  if (Array.isArray(data)) {
    return data.map(sanitizeData).filter(v => v !== undefined);
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const sanitized: any = {};
    for (const key in data) {
      if (data[key] !== undefined) {
        sanitized[key] = sanitizeData(data[key]);
      }
    }
    return sanitized;
  }
  return data;
};

export const dataService = {
  // Connection Test
  async testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      console.log("Firestore: Connection test successful (or at least reached the server).");
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration. The client appears to be offline.");
      }
      // Skip logging for other errors during test
    }
  },

  // User Profile
  async getProfile(uid: string): Promise<UserProfile | null> {
    const path = `users/${uid}`;
    try {
      const docSnap = await getDoc(doc(db, 'users', uid));
      return docSnap.exists() ? docSnap.data() as UserProfile : null;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
      return null;
    }
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    const path = `users/${profile.uid}`;
    try {
      const userRef = doc(db, 'users', profile.uid);
      const sanitizedProfile = sanitizeData(profile);
      await setDoc(userRef, {
        ...sanitizedProfile,
        updatedAt: firestoreTimestamp()
      }, { merge: true });

      // Admin tracking moved to separate logic or handled via Cloud Functions/Triggers in a real app
      // For this applet, we'll try to update admin stats directly if allowed
      try {
        const statsRef = doc(db, 'admin', 'settings');
        await runTransaction(db, async (transaction) => {
          const statsDoc = await transaction.get(statsRef);
          if (!statsDoc.exists()) {
            transaction.set(statsRef, { totalUsers: 1, lastUpdated: firestoreTimestamp() });
          } else {
            transaction.update(statsRef, {
              totalUsers: (statsDoc.data().totalUsers || 0) + 1,
              lastUpdated: firestoreTimestamp()
            });
          }
        });
      } catch (e) {
        // Silently fail if not admin
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // Transactions
  subscribeTransactions(uid: string, callback: (transactions: Transaction[]) => void) {
    const path = `users/${uid}/transactions`;
    const transactionsRef = collection(db, 'users', uid, 'transactions');
    const q = firestoreQuery(transactionsRef, orderBy('date', 'desc'));
    
    const unsub = onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Transaction[];
      callback(txs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });
    return unsub;
  },

  async addTransaction(tx: Transaction): Promise<void> {
    const path = `users/${tx.userId}/transactions/${tx.id}`;
    try {
      const sanitizedTx = sanitizeData(tx);
      await setDoc(doc(db, 'users', tx.userId, 'transactions', tx.id), {
        ...sanitizedTx,
        createdAt: firestoreTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async updateTransaction(tx: Transaction): Promise<void> {
    const path = `users/${tx.userId}/transactions/${tx.id}`;
    try {
      const sanitizedTx = sanitizeData(tx);
      await updateDoc(doc(db, 'users', tx.userId, 'transactions', tx.id), { ...sanitizedTx });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  // Products
  subscribeProducts(uid: string, callback: (products: Product[]) => void) {
    const path = `users/${uid}/products`;
    const productsRef = collection(db, 'users', uid, 'products');
    
    const unsub = onSnapshot(productsRef, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Product[];
      callback(items);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });
    return unsub;
  },

  async saveProduct(product: Product): Promise<void> {
    const path = `users/${product.userId}/products/${product.id}`;
    try {
      const sanitizedProduct = sanitizeData(product);
      await setDoc(doc(db, 'users', product.userId, 'products', product.id), {
        ...sanitizedProduct,
        updatedAt: firestoreTimestamp()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteProduct(uid: string, id: string): Promise<void> {
    const path = `users/${uid}/products/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'products', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // Customers
  subscribeCustomers(uid: string, callback: (customers: Customer[]) => void) {
    const path = `users/${uid}/customers`;
    const customersRef = collection(db, 'users', uid, 'customers');
    
    const unsub = onSnapshot(customersRef, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Customer[];
      callback(items);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });
    return unsub;
  },

  async saveCustomer(customer: Customer): Promise<void> {
    const path = `users/${customer.userId}/customers/${customer.id}`;
    try {
      const sanitizedCustomer = sanitizeData(customer);
      await setDoc(doc(db, 'users', customer.userId, 'customers', customer.id), {
        ...sanitizedCustomer,
        updatedAt: firestoreTimestamp()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  // Banners
  subscribeBanners(callback: (banners: Banner[]) => void) {
    const path = 'banners';
    const bannersRef = collection(db, path);
    const q = firestoreQuery(bannersRef, orderBy('createdAt', 'desc'));
    
    const unsub = onSnapshot(q, (snapshot) => {
      const banners = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Banner[];
      callback(banners);
    }, (err) => {
      console.error("Banners subscription error:", err);
      callback([]);
    });
    return unsub;
  },

  async saveBanner(banner: Banner): Promise<void> {
    const path = 'banners';
    try {
      await setDoc(doc(db, path, banner.id), {
        ...banner,
        createdAt: banner.createdAt || firestoreTimestamp()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteBanner(id: string): Promise<void> {
    const path = 'banners';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  // Admin Data
  subscribeAdminUsers(callback: (users: any[]) => void) {
    const path = 'admin_users';
    const unsub = onSnapshot(collection(db, path), (snapshot) => {
      callback(snapshot.docs.map(doc => doc.data()));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });
    return unsub;
  },

  subscribeAdminSettings(callback: (settings: any) => void) {
    const path = 'admin';
    const unsub = onSnapshot(doc(db, 'admin', 'settings'), (snapshot) => {
      callback(snapshot.data());
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    });
    return unsub;
  },

  async resetData(uid: string): Promise<void> {
    // Note: Firestore doesn't support recursive delete easily from client
    // For this applet, we'll just log or implement if critical
    console.warn("Reset data called - client side recursive delete not implemented for safety.");
  },

  // Raw Materials
  subscribeRawMaterials(uid: string, callback: (materials: RawMaterial[]) => void) {
    const path = `users/${uid}/raw_materials`;
    const materialsRef = collection(db, 'users', uid, 'raw_materials');
    
    const unsub = onSnapshot(materialsRef, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as RawMaterial[];
      callback(items);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    });
    return unsub;
  },

  async saveRawMaterial(material: RawMaterial): Promise<void> {
    const path = `users/${material.userId}/raw_materials/${material.id}`;
    try {
      const sanitized = sanitizeData(material);
      await setDoc(doc(db, 'users', material.userId, 'raw_materials', material.id), {
        ...sanitized,
        updatedAt: firestoreTimestamp()
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteRawMaterial(uid: string, id: string): Promise<void> {
    const path = `users/${uid}/raw_materials/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'raw_materials', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
};
