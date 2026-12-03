/**
 * ALA-TOO ARCH — Контроллер Личного кабинета, Админ-панели и 3D-мониторинга
 * Работает напрямую через Firebase Auth + Cloud Firestore (v10.14.1).
 */

import {
  subscribeToAuthState,
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  logoutUser,
  fetchOrders,
  createOrder,
  updateOrderRecord,
  fetchLeads,
  formatFirebaseError
} from './data-service.js';
import { Building3DViewport } from './building-3d.js';

const STAGE_INFO = {
  1: {
    name: 'Фундамент и нулевой цикл',
    percent: 25,
    desc: 'Отображается размеченная 3D-площадка участка с золотыми осями координат, котлован и бетонная фундаментная плита со сваями.'
  },
  2: {
    name: 'Монолитный каркас',
    percent: 50,
    desc: 'Возведены вертикальные несущие колонны, межэтажные перекрытия для всех заданных этажей и ядро жесткости.'
  },
  3: {
    name: 'Фасады, стены и остекление',
    percent: 75,
    desc: 'Каркас заполнен стенами цвета натурального травертина, установлены тонированные стеклянные витражи и плоская кровля с парапетами.'
  },
  4: {
    name: 'Готовый объект и архитектурная подсветка',
    percent: 100,
    desc: 'Включена теплая золотистая контурная подсветка фасада (#C5A47E), добавлены террасы, подъездная площадка и зеленые зоны.'
  }
};

function initCabinet() {
  'use strict';

  const authSection = document.getElementById('authSection');
  const dashboardSection = document.getElementById('dashboardSection');
  const authErrorBox = document.getElementById('authErrorBox');
  const loginErrorBox = document.getElementById('loginErrorBox');
  const registerErrorBox = document.getElementById('registerErrorBox');

  // Элементы авторизации
  const tabBtnLogin = document.getElementById('tabBtnLogin');
  const tabBtnRegister = document.getElementById('tabBtnRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const btnGoogleLogin = document.getElementById('btnGoogleLogin');
  const btnLogout = document.getElementById('btnLogout');

  // Элементы кабинета
  const navTabClient = document.getElementById('navTabClient');
  const navTabAdmin = document.getElementById('navTabAdmin');
  const clientWorkspace = document.getElementById('clientWorkspace');
  const adminWorkspace = document.getElementById('adminWorkspace');
  const clientOrdersList = document.getElementById('clientOrdersList');
  const ordersCountLabel = document.getElementById('ordersCountLabel');

  let currentUser = null;
  let allOrders = [];
  let activeOrder = null;
  let viewport3D = null;
  let adminViewport3D = null;
  let adminEditingOrder = null;

  function showBoxError(box, msg) {
    if (!box) return;
    box.textContent = msg;
    box.classList.remove('d-none');
  }

  function clearAllAuthErrors() {
    [authErrorBox, loginErrorBox, registerErrorBox].forEach((box) => {
      if (box) {
        box.textContent = '';
        box.classList.add('d-none');
      }
    });
  }

  function setButtonLoading(btn, isLoading, loadingText, defaultHtml) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.innerHTML = isLoading
      ? `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${loadingText}`
      : defaultHtml;
  }

  // Переключение вкладок «Вход» / «Регистрация»
  function animateTabPanel(panel) {
    if (!panel) return;
    panel.classList.remove('arch-tab-animate');
    void panel.offsetWidth;
    panel.classList.add('arch-tab-animate');
  }

  if (tabBtnLogin && tabBtnRegister && loginForm && registerForm) {
    tabBtnLogin.addEventListener('click', () => {
      tabBtnLogin.classList.add('active');
      tabBtnLogin.setAttribute('aria-selected', 'true');
      tabBtnRegister.classList.remove('active');
      tabBtnRegister.setAttribute('aria-selected', 'false');
      loginForm.classList.remove('d-none');
      registerForm.classList.add('d-none');
      animateTabPanel(loginForm);
      clearAllAuthErrors();
    });

    tabBtnRegister.addEventListener('click', () => {
      console.log('CLICK REGISTER');
      tabBtnRegister.classList.add('active');
      tabBtnRegister.setAttribute('aria-selected', 'true');
      tabBtnLogin.classList.remove('active');
      tabBtnLogin.setAttribute('aria-selected', 'false');
      registerForm.classList.remove('d-none');
      loginForm.classList.add('d-none');
      animateTabPanel(registerForm);
      clearAllAuthErrors();
    });
  }

  // Вход по Email + Пароль
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAllAuthErrors();

      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;

      if (!email || !password) {
        showBoxError(loginErrorBox, 'Введите email и пароль.');
        return;
      }

      const submitBtn = loginForm.querySelector('button[type="submit"]');
      const defaultHtml = submitBtn ? submitBtn.innerHTML : 'Войти в кабинет';
      setButtonLoading(submitBtn, true, 'Вход...', defaultHtml);

      try {
        await loginWithEmail(email, password);
        loginForm.reset();
      } catch (err) {
        const msg = formatFirebaseError(err);
        showBoxError(loginErrorBox, msg);
        alert(msg);
      } finally {
        setButtonLoading(submitBtn, false, '', defaultHtml);
      }
    });
  }

  // Регистрация (createUserWithEmailAndPassword + запись users/{uid} в Firestore)
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      console.log('CLICK REGISTER');
      clearAllAuthErrors();

      const name = document.getElementById('regName').value.trim();
      const phone = document.getElementById('regPhone').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const password = document.getElementById('regPassword').value;

      if (name.length < 2) {
        showBoxError(registerErrorBox, 'Введите имя (минимум 2 символа).');
        return;
      }
      if (!email) {
        showBoxError(registerErrorBox, 'Введите корректный email-адрес.');
        return;
      }
      if (password.length < 6) {
        showBoxError(registerErrorBox, 'Пароль должен содержать минимум 6 символов. (auth/weak-password)');
        return;
      }

      const submitBtn = registerForm.querySelector('button[type="submit"]');
      const defaultHtml = submitBtn ? submitBtn.innerHTML : 'Создать аккаунт';
      setButtonLoading(submitBtn, true, 'Регистрация...', defaultHtml);

      try {
        await registerWithEmail({ name, email, phone, password });
        registerForm.reset();
      } catch (err) {
        const msg = formatFirebaseError(err);
        showBoxError(registerErrorBox, msg);
        alert(msg);
      } finally {
        setButtonLoading(submitBtn, false, '', defaultHtml);
      }
    });
  }

  // Вход через Google (signInWithPopup)
  if (btnGoogleLogin) {
    btnGoogleLogin.addEventListener('click', async () => {
      console.log('CLICK GOOGLE LOGIN');
      clearAllAuthErrors();
      const defaultHtml = btnGoogleLogin.innerHTML;
      setButtonLoading(btnGoogleLogin, true, 'Авторизация Google...', defaultHtml);
      try {
        await loginWithGoogle();
      } catch (err) {
        const msg = formatFirebaseError(err);
        showBoxError(authErrorBox, msg);
        alert(msg);
      } finally {
        setButtonLoading(btnGoogleLogin, false, '', defaultHtml);
      }
    });
  }

  // Выход (signOut)
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      try {
        await logoutUser();
      } catch (err) {
        console.error('Ошибка выхода:', err);
      }
    });
  }

  // Вход в личный кабинет при обнаружении сессии Firebase
  async function enterDashboard(user) {
    currentUser = user;
    clearAllAuthErrors();

    authSection.classList.add('d-none');
    dashboardSection.classList.remove('d-none');

    document.getElementById('dashUserName').textContent = user.name || user.email;
    document.getElementById('dashUserEmail').textContent = user.email;
    document.getElementById('dashUserRoleBadge').textContent =
      user.role === 'admin' ? 'АРХИТЕКТОР / АДМИН' : 'КЛИЕНТ';

    if (user.role === 'admin') {
      navTabAdmin.classList.remove('d-none');
    } else {
      navTabAdmin.classList.add('d-none');
      switchCabinetTab('client');
    }

    if (!viewport3D) {
      viewport3D = new Building3DViewport('building3DCanvasWrap');
    }

    await reloadWorkspaceData();
  }

  function showAuthScreen() {
    currentUser = null;
    allOrders = [];
    activeOrder = null;
    dashboardSection.classList.add('d-none');
    authSection.classList.remove('d-none');
  }

  async function reloadWorkspaceData() {
    if (!currentUser) return;
    try {
      allOrders = await fetchOrders(currentUser);
    } catch (err) {
      allOrders = [];
      if (clientOrdersList) {
        clientOrdersList.innerHTML = `<div class="p-3 border border-danger text-danger small">${formatFirebaseError(err)}</div>`;
      }
      return;
    }

    renderClientOrders();

    if (allOrders.length > 0) {
      const existing = activeOrder ? allOrders.find(o => o.id === activeOrder.id) : null;
      selectActiveOrder(existing || allOrders[0]);
    } else {
      activeOrder = null;
      document.getElementById('activeOrderTitle').textContent = 'Нет активных заказов';
      document.getElementById('activeOrderMeta').textContent = 'СОЗДАЙТЕ НОВЫЙ ЗАКАЗ СЛЕВА';
    }

    if (currentUser.role === 'admin') {
      await renderAdminWorkspace();
    }
  }

  // Переключение вкладок Клиент / Админ
  function switchCabinetTab(tab) {
    if (tab === 'admin' && currentUser?.role === 'admin') {
      navTabAdmin.classList.add('active');
      navTabClient.classList.remove('active');
      clientWorkspace.classList.add('d-none');
      adminWorkspace.classList.remove('d-none');
      animateTabPanel(adminWorkspace);
      if (!adminViewport3D) {
        adminViewport3D = new Building3DViewport('admin3DCanvasWrap');
      }
      if (!adminEditingOrder && allOrders.length > 0) {
        loadOrderIntoAdminEditor(allOrders[0]);
      } else if (adminEditingOrder && adminViewport3D) {
        adminViewport3D.renderOrder(adminEditingOrder);
      }
      setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    } else {
      navTabClient.classList.add('active');
      navTabAdmin.classList.remove('active');
      adminWorkspace.classList.add('d-none');
      clientWorkspace.classList.remove('d-none');
      animateTabPanel(clientWorkspace);
      if (viewport3D) {
        setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
      }
    }
  }

  if (navTabClient) navTabClient.addEventListener('click', () => switchCabinetTab('client'));
  if (navTabAdmin) navTabAdmin.addEventListener('click', () => switchCabinetTab('admin'));

  // Отрисовка списка заказов клиента
  function renderClientOrders() {
    if (!clientOrdersList) return;
    if (ordersCountLabel) ordersCountLabel.textContent = `${allOrders.length} шт.`;

    if (allOrders.length === 0) {
      clientOrdersList.innerHTML = `
        <div class="p-3 border border-arch text-center small text-muted">
          У вас пока нет проектов. Нажмите «+ Новый заказ на проектирование» выше, чтобы создать объект и увидеть его 3D-модель.
        </div>
      `;
      return;
    }

    clientOrdersList.innerHTML = allOrders.map(order => {
      const isSelected = activeOrder && activeOrder.id === order.id;
      return `
        <div class="p-3 border ${isSelected ? 'border-gold bg-arch-card' : 'border-arch'} order-select-item" data-order-id="${order.id}" style="cursor: pointer;">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <span class="small text-gold font-display" style="letter-spacing: 0.1em;">${order.id.slice(0, 12)}</span>
            <span class="small text-white fw-semibold">${order.progress ?? 25}%</span>
          </div>
          <h4 class="h6 mb-1">${order.title}</h4>
          <div class="small text-muted">${order.typeLabel} &bull; ${order.area} м² &bull; ${order.floors} эт.</div>
        </div>
      `;
    }).join('');

    clientOrdersList.querySelectorAll('.order-select-item').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-order-id');
        const found = allOrders.find(o => o.id === id);
        if (found) selectActiveOrder(found);
      });
    });
  }

  // Выбор заказа и обновление 3D-сцены + панели стадии
  function selectActiveOrder(order) {
    activeOrder = order;
    renderClientOrders();

    const stage = Number(order.stage) || 1;
    const stageMeta = STAGE_INFO[stage] || STAGE_INFO[1];
    const progress = order.progress ?? stageMeta.percent;

    document.getElementById('activeOrderMeta').textContent = `${order.typeLabel} • ${order.area} м² • ${order.floors} эт.`;
    document.getElementById('activeOrderTitle').textContent = order.title;

    document.getElementById('stageBadgeTitle').textContent = `СТАДИЯ ${stage} ИЗ 4`;
    document.getElementById('stageNameText').textContent = stageMeta.name;
    document.getElementById('stagePercentText').textContent = `${progress}%`;
    document.getElementById('stageUpdatedDate').textContent = order.updatedAt || 'Сегодня';
    document.getElementById('stageProgressBar').style.width = `${progress}%`;
    document.getElementById('stageDescriptionText').textContent = stageMeta.desc;
    document.getElementById('stageArchitectComment').textContent = order.architectComment || 'Комментариев пока нет.';

    document.querySelectorAll('.stage-step-pill').forEach(pill => {
      const s = parseInt(pill.getAttribute('data-stage'), 10);
      pill.classList.toggle('border-gold', s <= stage);
      pill.classList.toggle('text-gold', s === stage);
      pill.classList.toggle('bg-arch-card', s <= stage);
    });

    const pdfBtn = document.getElementById('btnDownloadPdf');
    if (pdfBtn) {
      if (order.pdfUrl && order.pdfUrl.trim()) {
        pdfBtn.href = order.pdfUrl.trim();
        pdfBtn.classList.remove('d-none');
      } else {
        pdfBtn.classList.add('d-none');
      }
    }

    const approvedBadge = document.getElementById('stageApprovedBadge');
    const approveBtn = document.getElementById('btnApproveStage');
    const isApproved = Number(order.clientApprovedStage) >= stage;
    if (approvedBadge && approveBtn) {
      approvedBadge.classList.toggle('d-none', !isApproved);
      approveBtn.disabled = isApproved;
      approveBtn.innerHTML = isApproved
        ? '<i class="bi bi-check2-all"></i> Этап согласован'
        : '<i class="bi bi-check2-circle"></i> Согласовать текущий этап';
    }

    if (viewport3D) {
      viewport3D.renderOrder(order);
    }
  }

  // Кнопки управления 3D-сценой
  const btnWireframe = document.getElementById('btnToggleWireframe');
  const btnRotate = document.getElementById('btnToggleRotate');
  const btnResetCam = document.getElementById('btnResetCamera');

  if (btnWireframe) {
    btnWireframe.addEventListener('click', () => {
      if (!viewport3D) return;
      const active = viewport3D.toggleWireframe();
      btnWireframe.classList.toggle('btn-arch', active);
      btnWireframe.classList.toggle('btn-arch-outline', !active);
    });
  }
  if (btnRotate) {
    btnRotate.addEventListener('click', () => {
      if (!viewport3D) return;
      const active = viewport3D.toggleAutoRotate();
      btnRotate.classList.toggle('btn-arch', active);
      btnRotate.classList.toggle('btn-arch-outline', !active);
    });
  }
  if (btnResetCam) {
    btnResetCam.addEventListener('click', () => {
      if (viewport3D) viewport3D.resetCamera();
    });
  }

  // Согласование текущего этапа клиентом
  const btnApproveStage = document.getElementById('btnApproveStage');
  if (btnApproveStage) {
    btnApproveStage.addEventListener('click', async () => {
      if (!activeOrder) return;
      try {
        const updated = await updateOrderRecord(activeOrder.id, {
          clientApprovedStage: Number(activeOrder.stage)
        });
        await reloadWorkspaceData();
        selectActiveOrder(updated);
      } catch (err) {
        alert(formatFirebaseError(err));
      }
    });
  }

  // Создание нового заказа из кабинета
  const newOrderForm = document.getElementById('newOrderForm');
  if (newOrderForm) {
    newOrderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser) return;

      const title = document.getElementById('newOrderTitle').value;
      const typeSelect = document.getElementById('newOrderType');
      const type = typeSelect.value;
      const typeLabel = typeSelect.options[typeSelect.selectedIndex].text;
      const area = document.getElementById('newOrderArea').value;
      const floors = document.getElementById('newOrderFloors').value;

      try {
        const created = await createOrder(currentUser, { title, type, typeLabel, area, floors });
        newOrderForm.reset();

        const modalEl = document.getElementById('newOrderModal');
        if (modalEl && typeof bootstrap !== 'undefined') {
          bootstrap.Modal.getInstance(modalEl)?.hide();
        }

        switchCabinetTab('client');
        await reloadWorkspaceData();
        selectActiveOrder(created);
      } catch (err) {
        alert(formatFirebaseError(err));
      }
    });
  }

  // =========================================================================
  // АДМИН-ПАНЕЛЬ: ЖИВОЙ 3D-РЕДАКТОР, ТАБЛИЦА ЗАКАЗОВ И ЗАЯВОК (LEADS)
  // =========================================================================
  const admin3DEditorCard = document.getElementById('admin3DEditorCard');
  const editOrderFloors = document.getElementById('editOrderFloors');
  const editOrderArea = document.getElementById('editOrderArea');
  const editOrderStyle = document.getElementById('editOrderStyle');
  const editOrderRoof = document.getElementById('editOrderRoof');
  const editOrderStage = document.getElementById('editOrderStage');
  const editOrderProgress = document.getElementById('editOrderProgress');
  const editOrderProgressLabel = document.getElementById('editOrderProgressLabel');
  const adminSaveStatus = document.getElementById('adminSaveStatus');

  async function renderAdminWorkspace() {
    const ordersBody = document.getElementById('adminOrdersTableBody');
    const leadsBody = document.getElementById('adminLeadsTableBody');

    if (ordersBody) {
      if (allOrders.length === 0) {
        ordersBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Заказов пока нет.</td></tr>';
        if (admin3DEditorCard) admin3DEditorCard.classList.add('d-none');
      } else {
        ordersBody.innerHTML = allOrders.map(order => `
          <tr>
            <td class="text-gold font-display">${order.id.slice(0, 12)}</td>
            <td>${order.clientName || 'Клиент'}</td>
            <td class="text-white fw-semibold">${order.title}</td>
            <td>${order.typeLabel}<br><span class="text-muted">${order.area} м² &bull; ${order.floors} эт. &bull; ${order.style || 'classic-stone'}</span></td>
            <td>Стадия ${order.stage} / 4</td>
            <td class="text-gold fw-bold">${order.progress}%</td>
            <td>
              <button type="button" class="btn-arch-outline btn-arch-sm btn-admin-edit-order" data-id="${order.id}">
                3D Редактор
              </button>
            </td>
          </tr>
        `).join('');

        ordersBody.querySelectorAll('.btn-admin-edit-order').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const order = allOrders.find(o => o.id === id);
            if (order) {
              loadOrderIntoAdminEditor(order);
              admin3DEditorCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
        });

        if (adminEditingOrder) {
          const refreshed = allOrders.find(o => o.id === adminEditingOrder.id);
          if (refreshed) loadOrderIntoAdminEditor(refreshed);
        } else if (!adminWorkspace.classList.contains('d-none')) {
          loadOrderIntoAdminEditor(allOrders[0]);
        }
      }
    }

    if (leadsBody) {
      try {
        const leads = await fetchLeads();
        if (leads.length === 0) {
          leadsBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Заявок пока нет.</td></tr>';
        } else {
          leadsBody.innerHTML = leads.map(l => `
            <tr>
              <td class="text-gold font-display">${l.id || '—'}</td>
              <td class="text-white">${l.name}</td>
              <td>${l.phone}</td>
              <td>${l.objType || '—'}</td>
              <td style="max-width: 280px;">${l.comment || '—'}</td>
              <td><span class="badge bg-arch-card border border-arch">${l.source || 'site'}</span></td>
              <td class="text-muted">${l.createdAt || '—'}</td>
            </tr>
          `).join('');
        }
      } catch (err) {
        leadsBody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${formatFirebaseError(err)}</td></tr>`;
      }
    }
  }

  function loadOrderIntoAdminEditor(order) {
    if (!order || !admin3DEditorCard) return;
    adminEditingOrder = { ...order };
    admin3DEditorCard.classList.remove('d-none');

    if (!adminViewport3D && !adminWorkspace.classList.contains('d-none')) {
      adminViewport3D = new Building3DViewport('admin3DCanvasWrap');
    }

    document.getElementById('editOrderId').value = order.id;
    document.getElementById('editOrderTitleDisplay').textContent = `${order.title} (${order.clientName || 'Клиент'})`;
    if (editOrderFloors) editOrderFloors.value = String(order.floors || 2);
    if (editOrderArea) editOrderArea.value = String(order.area || 250);
    if (editOrderStyle) editOrderStyle.value = order.style || 'classic-stone';
    if (editOrderRoof) editOrderRoof.value = order.roofType || 'flat';
    if (editOrderStage) editOrderStage.value = String(order.stage || 1);
    const prog = order.progress ?? 25;
    if (editOrderProgress) editOrderProgress.value = String(prog);
    if (editOrderProgressLabel) editOrderProgressLabel.textContent = `${prog}%`;
    document.getElementById('editOrderPdf').value = order.pdfUrl || '';
    document.getElementById('editOrderComment').value = order.architectComment || '';
    if (adminSaveStatus) adminSaveStatus.classList.add('d-none');

    if (adminViewport3D && !adminWorkspace.classList.contains('d-none')) {
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        adminViewport3D.renderOrder(adminEditingOrder, false);
      }, 40);
    }
  }

  // Живое обновление 3D-сцены при изменении любого параметра без перезагрузки
  function previewAdmin3DChanges() {
    if (!adminEditingOrder || !adminViewport3D) return;
    const preview = {
      ...adminEditingOrder,
      floors: Math.max(1, Math.min(5, parseInt(editOrderFloors?.value || '2', 10) || 2)),
      area: Math.max(50, Math.min(2500, parseInt(editOrderArea?.value || '250', 10) || 250)),
      style: editOrderStyle?.value || 'classic-stone',
      roofType: editOrderRoof?.value || 'flat',
      stage: parseInt(editOrderStage?.value || '1', 10),
      progress: parseInt(editOrderProgress?.value || '25', 10)
    };
    if (editOrderProgressLabel) {
      editOrderProgressLabel.textContent = `${preview.progress}%`;
    }
    if (adminSaveStatus) adminSaveStatus.classList.add('d-none');
    adminViewport3D.renderOrder(preview, true);
  }

  if (editOrderStage) {
    editOrderStage.addEventListener('change', () => {
      const s = parseInt(editOrderStage.value, 10);
      if (editOrderProgress && STAGE_INFO[s]) {
        editOrderProgress.value = String(STAGE_INFO[s].percent);
      }
      previewAdmin3DChanges();
    });
  }

  [editOrderFloors, editOrderArea, editOrderStyle, editOrderRoof, editOrderProgress].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', previewAdmin3DChanges);
    el.addEventListener('change', previewAdmin3DChanges);
  });

  // Кнопки управления 3D-вьюпортом админа
  const btnAdminWireframe = document.getElementById('btnAdminWireframe');
  const btnAdminRotate = document.getElementById('btnAdminRotate');
  const btnAdminResetCam = document.getElementById('btnAdminResetCam');

  if (btnAdminWireframe) {
    btnAdminWireframe.addEventListener('click', () => {
      if (!adminViewport3D) return;
      const active = adminViewport3D.toggleWireframe();
      btnAdminWireframe.classList.toggle('btn-arch', active);
      btnAdminWireframe.classList.toggle('btn-arch-outline', !active);
    });
  }
  if (btnAdminRotate) {
    btnAdminRotate.addEventListener('click', () => {
      if (!adminViewport3D) return;
      const active = adminViewport3D.toggleAutoRotate();
      btnAdminRotate.classList.toggle('btn-arch', active);
      btnAdminRotate.classList.toggle('btn-arch-outline', !active);
    });
  }
  if (btnAdminResetCam) {
    btnAdminResetCam.addEventListener('click', () => {
      if (adminViewport3D) adminViewport3D.resetCamera();
    });
  }

  const adminEditOrderForm = document.getElementById('adminEditOrderForm');
  if (adminEditOrderForm) {
    adminEditOrderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('editOrderId').value;
      if (!id) return;

      const floors = Math.max(1, Math.min(5, parseInt(editOrderFloors.value, 10) || 2));
      const area = Math.max(50, Math.min(2500, parseInt(editOrderArea.value, 10) || 250));
      const style = editOrderStyle.value;
      const roofType = editOrderRoof.value;
      const stage = parseInt(editOrderStage.value, 10);
      const progress = parseInt(editOrderProgress.value, 10);
      const pdfUrl = document.getElementById('editOrderPdf').value.trim();
      const architectComment = document.getElementById('editOrderComment').value.trim();

      const saveBtn = document.getElementById('btnAdminSaveOrder');
      const defaultHtml = saveBtn ? saveBtn.innerHTML : 'Сохранить изменения';
      setButtonLoading(saveBtn, true, 'Сохранение...', defaultHtml);

      try {
        const updated = await updateOrderRecord(id, {
          floors,
          area,
          style,
          roofType,
          stage,
          progress,
          pdfUrl,
          architectComment
        });

        adminEditingOrder = updated;
        await reloadWorkspaceData();
        selectActiveOrder(updated);

        if (adminSaveStatus) {
          adminSaveStatus.classList.remove('d-none');
        }
      } catch (err) {
        alert(formatFirebaseError(err));
      } finally {
        setButtonLoading(saveBtn, false, '', defaultHtml);
      }
    });
  }

  // Реактивное отслеживание сессии Firebase Auth
  subscribeToAuthState(async (user) => {
    if (user) {
      await enterDashboard(user);
    } else {
      showAuthScreen();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCabinet);
} else {
  initCabinet();
}
