import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ExpenseRecord, MonthDataset } from '../data/budgetData';
import { db, handleFirestoreError, OperationType } from '../firebase';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
}

export async function ensureUserProfile(
  user: User,
  acceptedTerms = true
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    const providerId =
      user.providerData?.[0]?.providerId?.slice(0, 40) || 'password';
    const displayName =
      (user.displayName || user.email?.split('@')[0] || 'Usuario SAVO')
        .trim()
        .slice(0, 80) || 'Usuario SAVO';
    const email = (user.email || '').trim().slice(0, 160);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        provider: providerId,
        acceptedTerms: Boolean(acceptedTerms),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToMonthBudget(
  userId: string,
  monthId: MonthDataset['id'],
  onUpdate: (monthlyBudget: number | null) => void
): () => void {
  const path = `users/${userId}/budgets/${monthId}`;
  const ref = doc(db, 'users', userId, 'budgets', monthId);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const val = Number(data.monthlyBudget);
        onUpdate(Number.isFinite(val) && val > 0 ? val : null);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToMonthMovements(
  userId: string,
  monthId: MonthDataset['id'],
  onUpdate: (records: ExpenseRecord[]) => void
): () => void {
  const path = `users/${userId}/budgets/${monthId}/movements`;
  const ref = collection(db, 'users', userId, 'budgets', monthId, 'movements');
  const movementsQuery = query(ref, where('userId', '==', userId));

  return onSnapshot(
    movementsQuery,
    (snapshot) => {
      const items: Array<ExpenseRecord & { _createdMillis: number }> = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const createdTs = d.createdAt as Timestamp | undefined;
        items.push({
          id: docSnap.id,
          type: d.type === 'income' ? 'income' : 'expense',
          day: Number(d.day) || 1,
          dateLabel: String(d.dateLabel || ''),
          fullDateLabel: String(d.fullDateLabel || ''),
          category: d.category,
          description: String(d.description || ''),
          shortDescription: String(d.shortDescription || ''),
          amount: Number(d.amount) || 0,
          paymentMethod: d.paymentMethod,
          notes: d.notes,
          dateISO: d.dateISO,
          establishment: d.establishment,
          time: d.time,
          receiptBase64: d.receiptBase64,
          _createdMillis: createdTs?.toMillis?.() ?? 0,
        });
      });

      items.sort((a, b) => {
        if (a.day !== b.day) return a.day - b.day;
        return a._createdMillis - b._createdMillis;
      });

      onUpdate(items.map(({ _createdMillis: _ignored, ...rest }) => rest));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveUserMonthlyBudget(
  user: User,
  monthId: MonthDataset['id'],
  monthlyBudget: number
): Promise<void> {
  const safeBudget = Math.min(1000000000, Math.max(1, Math.round(monthlyBudget)));
  const path = `users/${user.uid}/budgets/${monthId}`;
  const ref = doc(db, 'users', user.uid, 'budgets', monthId);

  try {
    await ensureUserProfile(user, true);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        monthlyBudget: safeBudget,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: user.uid,
        monthId,
        monthlyBudget: safeBudget,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addUserMovement(
  user: User,
  monthId: MonthDataset['id'],
  record: ExpenseRecord
): Promise<void> {
  const movementId = sanitizeId(record.id || `mov-${Date.now()}`);
  const path = `users/${user.uid}/budgets/${monthId}/movements/${movementId}`;
  const ref = doc(
    db,
    'users',
    user.uid,
    'budgets',
    monthId,
    'movements',
    movementId
  );

  try {
    await ensureUserProfile(user, true);
    const payload: Record<string, unknown> = {
      userId: user.uid,
      monthId,
      type: record.type === 'income' ? 'income' : 'expense',
      day: Math.min(31, Math.max(1, Math.round(record.day))),
      dateLabel: record.dateLabel.trim().slice(0, 32) || 'Hoy',
      fullDateLabel: record.fullDateLabel.trim().slice(0, 64) || 'Hoy',
      category: String(record.category).trim().slice(0, 60) || 'Alimentación',
      description: record.description.trim().slice(0, 120) || 'Movimiento',
      shortDescription:
        record.shortDescription.trim().slice(0, 60) || 'Movimiento',
      amount: Math.min(1000000000, Math.max(1, Math.round(record.amount))),
      createdAt: serverTimestamp(),
    };

    if (record.paymentMethod) {
      payload.paymentMethod = String(record.paymentMethod).trim().slice(0, 40);
    }
    if (record.notes && record.notes.trim()) {
      payload.notes = record.notes.trim().slice(0, 300);
    }
    if (record.dateISO && record.dateISO.trim()) {
      payload.dateISO = record.dateISO.trim().slice(0, 20);
    }
    if (record.establishment && record.establishment.trim()) {
      payload.establishment = record.establishment.trim().slice(0, 80);
    }
    if (record.time && record.time.trim()) {
      payload.time = record.time.trim().slice(0, 10);
    }
    if (record.receiptBase64) {
      payload.receiptBase64 = String(record.receiptBase64);
    }

    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserMovement(
  user: User,
  monthId: MonthDataset['id'],
  record: ExpenseRecord
): Promise<void> {
  const movementId = sanitizeId(record.id);
  const path = `users/${user.uid}/budgets/${monthId}/movements/${movementId}`;
  const ref = doc(
    db,
    'users',
    user.uid,
    'budgets',
    monthId,
    'movements',
    movementId
  );

  try {
    await ensureUserProfile(user, true);
    const payload: Record<string, unknown> = {
      day: Math.min(31, Math.max(1, Math.round(record.day))),
      dateLabel: record.dateLabel.trim().slice(0, 32) || 'Hoy',
      fullDateLabel: record.fullDateLabel.trim().slice(0, 64) || 'Hoy',
      category: String(record.category).trim().slice(0, 60) || 'Alimentación',
      description: record.description.trim().slice(0, 120) || 'Movimiento',
      shortDescription:
        record.shortDescription.trim().slice(0, 60) || 'Movimiento',
      amount: Math.min(1000000000, Math.max(1, Math.round(record.amount))),
    };

    if (record.paymentMethod) {
      payload.paymentMethod = String(record.paymentMethod).trim().slice(0, 40);
    }
    if (record.notes && record.notes.trim()) {
      payload.notes = record.notes.trim().slice(0, 300);
    }
    if (record.dateISO && record.dateISO.trim()) {
      payload.dateISO = record.dateISO.trim().slice(0, 20);
    }
    if (record.establishment && record.establishment.trim()) {
      payload.establishment = record.establishment.trim().slice(0, 80);
    }
    if (record.time && record.time.trim()) {
      payload.time = record.time.trim().slice(0, 10);
    }
    if (record.receiptBase64) {
      payload.receiptBase64 = String(record.receiptBase64);
    }

    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserMovement(
  user: User,
  monthId: MonthDataset['id'],
  movementIdRaw: string
): Promise<void> {
  const movementId = sanitizeId(movementIdRaw);
  const path = `users/${user.uid}/budgets/${monthId}/movements/${movementId}`;
  const ref = doc(
    db,
    'users',
    user.uid,
    'budgets',
    monthId,
    'movements',
    movementId
  );

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
