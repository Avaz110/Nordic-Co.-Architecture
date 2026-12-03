/**
 * ALA-TOO ARCH — Сервис работы с Firebase Auth & Cloud Firestore (v10.14.1)
 * Проект: secretanddata
 */

import {
  auth,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  updateProfile,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from './firebase-config.js';

/**
 * Преобразует коды ошибок Firebase Auth / Firestore в понятный русский текст для UI.
 */
export function formatFirebaseError(err) {
  const code = err?.code || '';
  const suffix = code ? ` (${code})` : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return `Неверный email или пароль. Проверьте данные и попробуйте снова.${suffix}`;
    case 'auth/email-already-in-use':
      return `Этот email уже зарегистрирован. Перейдите во вкладку «Вход».${suffix}`;
    case 'auth/weak-password':
      return `Слишком слабый пароль. Используйте минимум 6 символов.${suffix}`;
    case 'auth/invalid-email':
      return `Некорректный формат email-адреса.${suffix}`;
    case 'auth/too-many-requests':
      return `Слишком много попыток входа. Повторите попытку позже.${suffix}`;
    case 'auth/popup-closed-by-user':
      return `Окно входа через Google было закрыто до завершения авторизации.${suffix}`;
    case 'auth/popup-blocked':
      return `Браузер заблокировал всплывающее окно Google. Разрешите pop-up для этого сайта.${suffix}`;
    case 'auth/unauthorized-domain':
      return `Текущий домен не добавлен в Firebase Console (Authentication → Settings → Authorized domains).${suffix}`;
    case 'auth/operation-not-allowed':
      return `Данный способ входа (Email/Password или Google) не включен в настройках Firebase Authentication.${suffix}`;
    case 'auth/network-request-failed':
      return `Ошибка сети. Проверьте подключение к интернету.${suffix}`;
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return `Неверный API-ключ Firebase. Укажите актуальный apiKey проекта «secretanddata» в js/firebase-config.js.${suffix}`;
    case 'permission-denied':
      return `Недостаточно прав доступа в правилах Cloud Firestore (Firestore Rules).${suffix}`;
    default:
      return err?.message ? `Ошибка: ${err.message}${suffix}` : 'Произошла неизвестная ошибка. Попробуйте еще раз.';
  }
}

/**
 * Загружает профиль пользователя из Firestore users/{uid}.
 */
export async function getUserProfile(fbUser) {
  if (!fbUser) return null;
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid));
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: fbUser.uid,
        email: data.email || fbUser.email,
        name: data.name || fbUser.displayName || fbUser.email,
        phone: data.phone || '',
        role: data.role || 'client'
      };
    }
  } catch (err) {
    console.warn('Не удалось прочитать профиль из Firestore:', err);
  }
  return {
    uid: fbUser.uid,
    email: fbUser.email,
    name: fbUser.displayName || fbUser.email,
    phone: '',
    role: 'client'
  };
}

/**
 * Подписка на изменение состояния авторизации Firebase.
 */
export function subscribeToAuthState(callback) {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      updateHeaderCabinetButton(null);
      await callback(null);
      return;
    }
    const profile = await getUserProfile(fbUser);
    updateHeaderCabinetButton(profile);
    await callback(profile);
  });
}

/**
 * Вход по Email и паролю.
 */
export async function loginWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getUserProfile(cred.user);
  updateHeaderCabinetButton(profile);
  return profile;
}

/**
 * Регистрация нового клиента и создание документа users/{uid} в Firestore.
 */
export async function registerWithEmail({ name, email, phone, password }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });

  const userDoc = {
    email: cred.user.email,
    name,
    phone: phone || '',
    role: 'client',
    createdAt: serverTimestamp()
  };

  await setDoc(doc(db, 'users', cred.user.uid), userDoc);

  const profile = {
    uid: cred.user.uid,
    email: cred.user.email,
    name,
    phone: phone || '',
    role: 'client'
  };
  updateHeaderCabinetButton(profile);
  return profile;
}

/**
 * Вход через Google (GoogleAuthProvider + signInWithPopup) и запись в users/{uid} при первом входе.
 */
export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const userRef = doc(db, 'users', cred.user.uid);
  const snap = await getDoc(userRef);

  let role = 'client';
  let phone = '';
  if (!snap.exists()) {
    await setDoc(userRef, {
      email: cred.user.email,
      name: cred.user.displayName || cred.user.email,
      phone: '',
      role: 'client',
      createdAt: serverTimestamp()
    });
  } else {
    const data = snap.data();
    role = data.role || 'client';
    phone = data.phone || '';
  }

  const profile = {
    uid: cred.user.uid,
    email: cred.user.email,
    name: cred.user.displayName || cred.user.email,
    phone,
    role
  };
  updateHeaderCabinetButton(profile);
  return profile;
}

/**
 * Выход из аккаунта Firebase.
 */
export async function logoutUser() {
  await signOut(auth);
  updateHeaderCabinetButton(null);
}

/**
 * Получение заказов из коллекции orders в Firestore.
 */
export async function fetchOrders(user) {
  if (!user) return [];
  const ordersRef = collection(db, 'orders');
  const q = user.role === 'admin'
    ? ordersRef
    : query(ordersRef, where('userId', '==', user.uid));

  const snap = await getDocs(q);
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  return list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

/**
 * Создание нового заказа в Firestore.
 */
export async function createOrder(user, { title, type, typeLabel, area, floors }) {
  const todayStr = new Date().toISOString().split('T')[0];
  const orderPayload = {
    userId: user.uid,
    clientName: user.name || user.email,
    title: title.trim(),
    type,
    typeLabel,
    area: Number(area),
    floors: Number(floors),
    style: type === 'commercial' ? 'modern-glass' : type === 'cottage' ? 'wood-chalet' : 'classic-stone',
    roofType: type === 'cottage' ? 'pitched' : 'flat',
    stage: 1,
    progress: 25,
    pdfUrl: '',
    architectComment: 'Заказ принят в работу. Ведется геодезическая привязка участка и разработка фундаментной плиты.',
    clientApprovedStage: 0,
    updatedAt: todayStr,
    createdAt: serverTimestamp()
  };

  const docRef = await addDoc(collection(db, 'orders'), orderPayload);
  return { id: docRef.id, ...orderPayload };
}

/**
 * Обновление заказа в Firestore.
 */
export async function updateOrderRecord(orderId, updates) {
  const todayStr = new Date().toISOString().split('T')[0];
  const patch = { ...updates, updatedAt: todayStr };
  const ref = doc(db, 'orders', orderId);
  await updateDoc(ref, patch);
  const updatedSnap = await getDoc(ref);
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

/**
 * Сохранение заявки с любой страницы сайта в коллекцию leads в Firestore.
 */
export async function submitLeadToDatabase({ name, phone, objType = 'Не указан', comment = '', source = 'website' }) {
  const ticketNum = 'ARCH-2026-' + Math.floor(1000 + Math.random() * 9000);
  const nowStr = new Date().toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  const leadPayload = {
    id: ticketNum,
    name: name.trim(),
    phone: phone.trim(),
    objType,
    comment: comment.trim(),
    source,
    createdAt: nowStr,
    serverCreatedAt: serverTimestamp()
  };

  await addDoc(collection(db, 'leads'), leadPayload);
  return leadPayload;
}

/**
 * Получение всех заявок из коллекции leads (для админ-панели).
 */
export async function fetchLeads() {
  const snap = await getDocs(collection(db, 'leads'));
  return snap.docs.map(d => ({ docId: d.id, ...d.data() }));
}

/**
 * Обновление кнопки «Личный кабинет» в шапке всех страниц.
 */
export function updateHeaderCabinetButton(user) {
  const btn = document.getElementById('headerCabinetBtn');
  if (!btn) return;
  const labelSpan = btn.querySelector('.cabinet-btn-label');
  if (!labelSpan) return;

  if (user) {
    const shortName = (user.name || user.email || 'Кабинет').split(' ')[0];
    labelSpan.textContent = shortName;
    btn.title = `Личный кабинет: ${user.name || user.email}`;
  } else {
    labelSpan.textContent = 'Личный кабинет';
    btn.title = 'Войти в Личный кабинет';
  }
}

// Автоматическая синхронизация кнопки шапки на всех страницах сайта
onAuthStateChanged(auth, async (fbUser) => {
  if (!fbUser) {
    updateHeaderCabinetButton(null);
    return;
  }
  const profile = await getUserProfile(fbUser);
  updateHeaderCabinetButton(profile);
});

// Экспорт в window для классического js/script.js
window.AlaTooDB = {
  submitLeadToDatabase,
  updateHeaderCabinetButton
};
