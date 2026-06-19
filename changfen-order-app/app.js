const defaultMenu = [
  {
    id: crypto.randomUUID(),
    name: '蛋肉肠粉',
    price: 6,
    desc: '宏记招牌，现蒸现做',
    extras: [
      { name: '加蛋', price: 1 },
      { name: '加肉', price: 2 },
      { name: '加腊肠', price: 2 },
      { name: '加腐竹', price: 1 },
      { name: '加油条', price: 1 },
      { name: '加菜', price: 1 },
    ],
  },
  {
    id: crypto.randomUUID(),
    name: '炒粉',
    price: 10,
    desc: '现炒热腾腾，香气足',
    extras: [
      { name: '加蛋', price: 1 },
      { name: '加肉', price: 4 },
      { name: '加腊肠', price: 2 },
      { name: '加腐竹', price: 1 },
      { name: '加油条', price: 1 },
      { name: '加菜', price: 1 },
    ],
  },
  {
    id: crypto.randomUUID(),
    name: '汤粉',
    price: 10,
    desc: '热汤现煮，早餐很舒服',
    extras: [
      { name: '加蛋', price: 1 },
      { name: '加肉', price: 2 },
      { name: '加腊肠', price: 2 },
      { name: '加腐竹', price: 1 },
      { name: '加油条', price: 1 },
      { name: '加菜', price: 1 },
    ],
  },
];

const storageKeys = {
  menu: 'changfen-pro-menu',
  orders: 'changfen-pro-orders',
  voice: 'changfen-pro-voice',
};

const state = {
  menu: load(storageKeys.menu, defaultMenu),
  cart: {},
  orders: load(storageKeys.orders, []),
  voiceEnabled: load(storageKeys.voice, false),
  adminMode: false,
};

const el = {
  customerView: document.getElementById('customerView'),
  adminView: document.getElementById('adminView'),
  switchViewBtn: document.getElementById('switchViewBtn'),
  backToCustomerBtn: document.getElementById('backToCustomerBtn'),
  voiceToggle: document.getElementById('voiceToggle'),
  menuList: document.getElementById('menuList'),
  cartItems: document.getElementById('cartItems'),
  cartCount: document.getElementById('cartCount'),
  totalPrice: document.getElementById('totalPrice'),
  customerName: document.getElementById('customerName'),
  customerPhone: document.getElementById('customerPhone'),
  orderNote: document.getElementById('orderNote'),
  pickupType: document.getElementById('pickupType'),
  paymentPhone: document.getElementById('paymentPhone'),
  payQrImage: document.getElementById('payQrImage'),
  payQrHint: document.getElementById('payQrHint'),
  submitOrderBtn: document.getElementById('submitOrderBtn'),
  ordersList: document.getElementById('ordersList'),
  clearOrdersBtn: document.getElementById('clearOrdersBtn'),
  statOrders: document.getElementById('statOrders'),
  statPending: document.getElementById('statPending'),
  statRevenue: document.getElementById('statRevenue'),
  openAddDishBtn: document.getElementById('openAddDishBtn'),
  dishDialog: document.getElementById('dishDialog'),
  dishForm: document.getElementById('dishForm'),
  cancelDishDialogBtn: document.getElementById('cancelDishDialogBtn'),
  menuItemTemplate: document.getElementById('menuItemTemplate'),
};

const paymentOptions = {
  微信支付: {
    image: 'alipay-pay.jpg',
    hint: '请使用微信扫码支付，支付完成后填写支付手机号用于店里核对。',
  },
  支付宝: {
    image: 'wechat-pay.jpg',
    hint: '请使用支付宝扫码支付，支付完成后填写支付手机号用于店里核对。',
  },
};

bindEvents();
renderAll();

function bindEvents() {
  el.switchViewBtn.addEventListener('click', () => setAdminMode(true));
  el.backToCustomerBtn.addEventListener('click', () => setAdminMode(false));
  el.voiceToggle.addEventListener('click', toggleVoice);
  el.submitOrderBtn.addEventListener('click', submitOrder);
  el.clearOrdersBtn.addEventListener('click', clearOrders);
  el.openAddDishBtn.addEventListener('click', () => el.dishDialog.showModal());
  el.cancelDishDialogBtn.addEventListener('click', () => el.dishDialog.close());
  el.dishForm.addEventListener('submit', addDish);
  document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener('change', renderPaymentMethod);
  });
}

function setAdminMode(enabled) {
  state.adminMode = enabled;
  el.customerView.classList.toggle('active', !enabled);
  el.adminView.classList.toggle('active', enabled);
}

function renderAll() {
  renderMenu();
  renderCart();
  renderOrders();
  renderStats();
  renderVoiceButton();
  renderPaymentMethod();
}

function renderMenu() {
  el.menuList.innerHTML = '';
  state.menu.forEach((dish) => {
    const node = el.menuItemTemplate.content.cloneNode(true);
    node.querySelector('.menu-name').textContent = dish.name;
    node.querySelector('.menu-price').textContent = `¥${dish.price}`;
    node.querySelector('.menu-desc').textContent = dish.desc || '新鲜现做';
    node.querySelector('.qty').textContent = getDishQty(dish.id);

    const extrasBox = node.querySelector('.extras-list');
    if (dish.extras.length) {
      dish.extras.forEach((extra) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = `${extra.name} +¥${extra.price}`;
        extrasBox.appendChild(tag);
      });
    } else {
      extrasBox.remove();
    }

    node.querySelector('.plus-btn').addEventListener('click', () => openDishOptions(dish));
    node.querySelector('.minus-btn').addEventListener('click', () => decreaseDish(dish.id));
    el.menuList.appendChild(node);
  });
}

function openDishOptions(dish) {
  const chosenExtras = [];
  if (dish.extras.length) {
    const answer = prompt(`为“${dish.name}”添加配料：\n可选：${dish.extras.map((item) => `${item.name}+${item.price}`).join('，')}\n输入名称，用逗号分隔；直接确定表示不加料。`);
    if (answer) {
      answer.split('，').join(',').split(',').map((part) => part.trim()).filter(Boolean).forEach((name) => {
        const matched = dish.extras.find((extra) => extra.name === name);
        if (matched) chosenExtras.push(matched);
      });
    }
  }
  addToCart(dish, chosenExtras);
}

function addToCart(dish, extras) {
  const key = buildCartKey(dish.id, extras);
  if (!state.cart[key]) {
    state.cart[key] = {
      dishId: dish.id,
      dishName: dish.name,
      basePrice: dish.price,
      extras,
      qty: 0,
    };
  }
  state.cart[key].qty += 1;
  renderMenu();
  renderCart();
}

function decreaseDish(dishId) {
  const cartKey = Object.keys(state.cart).find((key) => state.cart[key].dishId === dishId);
  if (!cartKey) return;
  state.cart[cartKey].qty -= 1;
  if (state.cart[cartKey].qty <= 0) delete state.cart[cartKey];
  renderMenu();
  renderCart();
}

function renderCart() {
  const items = Object.values(state.cart);
  if (!items.length) {
    el.cartItems.className = 'cart-items empty';
    el.cartItems.textContent = '请先选择想吃的餐品';
    el.totalPrice.textContent = '¥0';
    el.cartCount.textContent = '0 份';
    return;
  }

  el.cartItems.className = 'cart-items';
  el.cartItems.innerHTML = '';
  let total = 0;
  let qtySum = 0;

  items.forEach((item) => {
    const extrasPrice = item.extras.reduce((sum, extra) => sum + extra.price, 0);
    const unitPrice = item.basePrice + extrasPrice;
    const lineTotal = unitPrice * item.qty;
    total += lineTotal;
    qtySum += item.qty;

    const line = document.createElement('div');
    line.className = 'cart-line';
    line.innerHTML = `
      <div>
        <strong>${item.dishName}</strong>
        <br />
        <small>${item.extras.map((extra) => extra.name).join('、') || '标准做法'} ｜ ¥${unitPrice} × ${item.qty}</small>
      </div>
      <strong>¥${lineTotal}</strong>
    `;
    el.cartItems.appendChild(line);
  });

  el.totalPrice.textContent = `¥${total}`;
  el.cartCount.textContent = `${qtySum} 份`;
}

function submitOrder() {
  const cartItems = Object.values(state.cart);
  if (!cartItems.length) {
    alert('请先选择餐品');
    return;
  }

  const order = {
    id: crypto.randomUUID(),
    orderNo: buildOrderNo(),
    customerName: el.customerName.value.trim() || '未填写',
    customerPhone: el.customerPhone.value.trim() || '未填写',
    paymentPhone: el.paymentPhone.value.trim(),
    paymentMethod: getSelectedPaymentMethod(),
    paymentStatus: '待核对',
    note: el.orderNote.value.trim() || '无备注',
    pickupType: el.pickupType.value,
    items: cartItems.map((item) => ({ ...item })),
    total: cartItems.reduce((sum, item) => sum + (item.basePrice + item.extras.reduce((acc, extra) => acc + extra.price, 0)) * item.qty, 0),
    status: '待制作',
    createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
  };

  const totalQty = cartItems.reduce((sum, item) => sum + item.qty, 0);
  if (order.pickupType === '外卖' && totalQty < 4) {
    alert('外卖 4 份起送，请继续加购后再下单。');
    return;
  }

  if (!order.paymentPhone) {
    alert('请在支付完成后填写支付手机号，方便店里核对。');
    return;
  }

  state.orders.unshift(order);
  save(storageKeys.orders, state.orders);
  state.cart = {};
  el.customerName.value = '';
  el.customerPhone.value = '';
  el.paymentPhone.value = '';
  el.orderNote.value = '';
  el.pickupType.value = '堂食';
  renderAll();
  announceOrder(order);
  alert('下单成功，店里已收到订单。');
}

function renderOrders() {
  if (!state.orders.length) {
    el.ordersList.className = 'orders-list empty';
    el.ordersList.textContent = '暂时还没有订单';
    return;
  }

  el.ordersList.className = 'orders-list';
  el.ordersList.innerHTML = '';
  state.orders.forEach((order) => {
    const card = document.createElement('article');
    card.className = 'order-card';
    const statusClass = order.status === '已完成' ? 'success' : 'pending';
    card.innerHTML = `
      <div class="order-top">
        <strong>${order.customerName}</strong>
        <span class="tag">订单号 ${order.orderNo}</span>
        <span class="tag ${statusClass}">${order.status}</span>
        <strong>¥${order.total}</strong>
      </div>
      <p class="order-meta">${order.pickupType} ｜ 电话：${order.customerPhone} ｜ ${order.createdAt}</p>
      <p class="order-meta">支付：${order.paymentMethod} ｜ 支付手机号：${order.paymentPhone} ｜ 支付状态：${order.paymentStatus}</p>
      <div class="order-items">
        ${order.items.map((item) => `<span class="tag">${item.dishName} × ${item.qty}${item.extras.length ? ` ｜ ${item.extras.map((extra) => extra.name).join('、')}` : ''}</span>`).join('')}
      </div>
      <p class="order-meta">备注：${order.note}</p>
      <div class="order-bottom">
        <button class="secondary-btn small confirm-payment-btn">确认收款</button>
        <button class="ghost-btn small toggle-status-btn">切换状态</button>
        <button class="danger-btn small remove-order-btn">删除订单</button>
      </div>
    `;

    card.querySelector('.confirm-payment-btn').addEventListener('click', () => confirmPayment(order.id));
    card.querySelector('.toggle-status-btn').addEventListener('click', () => toggleOrderStatus(order.id));
    card.querySelector('.remove-order-btn').addEventListener('click', () => removeOrder(order.id));
    el.ordersList.appendChild(card);
  });
}

function confirmPayment(orderId) {
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return;
  order.paymentStatus = order.paymentStatus === '已支付' ? '待核对' : '已支付';
  save(storageKeys.orders, state.orders);
  renderAll();
}

function toggleOrderStatus(orderId) {
  const order = state.orders.find((item) => item.id === orderId);
  if (!order) return;
  order.status = order.status === '待制作' ? '已完成' : '待制作';
  save(storageKeys.orders, state.orders);
  renderAll();
}

function removeOrder(orderId) {
  state.orders = state.orders.filter((order) => order.id !== orderId);
  save(storageKeys.orders, state.orders);
  renderAll();
}

function clearOrders() {
  if (!confirm('确定清空所有订单吗？')) return;
  state.orders = [];
  save(storageKeys.orders, state.orders);
  renderAll();
}

function renderStats() {
  const totalOrders = state.orders.length;
  const pendingOrders = state.orders.filter((order) => order.status === '待制作').length;
  const revenue = state.orders.reduce((sum, order) => sum + order.total, 0);
  el.statOrders.textContent = totalOrders;
  el.statPending.textContent = pendingOrders;
  el.statRevenue.textContent = `¥${revenue}`;
}

function addDish(event) {
  event.preventDefault();
  const name = document.getElementById('dishName').value.trim();
  const price = Number(document.getElementById('dishPrice').value);
  const desc = document.getElementById('dishDesc').value.trim();
  const extrasInput = document.getElementById('dishExtras').value.trim();

  if (!name || Number.isNaN(price)) {
    alert('请填写完整菜品信息');
    return;
  }

  const extras = extrasInput
    ? extrasInput.split(',').map((part) => part.trim()).filter(Boolean).map((pair) => {
        const [extraName, extraPrice] = pair.split(':').map((text) => text.trim());
        return { name: extraName, price: Number(extraPrice || 0) };
      }).filter((item) => item.name)
    : [];

  state.menu.push({ id: crypto.randomUUID(), name, price, desc, extras });
  save(storageKeys.menu, state.menu);
  el.dishForm.reset();
  el.dishDialog.close();
  renderMenu();
}

function toggleVoice() {
  state.voiceEnabled = !state.voiceEnabled;
  save(storageKeys.voice, state.voiceEnabled);
  renderVoiceButton();
  if (state.voiceEnabled) speak('语音播报已开启，收到新订单会自动提醒。');
}

function renderVoiceButton() {
  el.voiceToggle.textContent = state.voiceEnabled ? '关闭语音播报' : '开启语音播报';
}

function renderPaymentMethod() {
  const method = getSelectedPaymentMethod();
  const config = paymentOptions[method];
  if (!config) return;
  el.payQrImage.src = config.image;
  el.payQrImage.alt = `${method}收款码`;
  el.payQrHint.textContent = config.hint;
}

function getSelectedPaymentMethod() {
  const checked = document.querySelector('input[name="paymentMethod"]:checked');
  return checked ? checked.value : '微信支付';
}

function buildOrderNo() {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const seq = String(state.orders.length + 1).padStart(3, '0');
  return `HJ${date}${seq}`;
}

function announceOrder(order) {
  if (!state.voiceEnabled) return;
  const summary = order.items.map((item) => `${item.dishName}${item.qty}份`).join('，');
  speak(`收到新订单。${order.customerName}${order.pickupType}，${summary}，合计${order.total}元。`);
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}

function buildCartKey(dishId, extras) {
  return `${dishId}__${extras.map((item) => item.name).sort().join('_')}`;
}

function getDishQty(dishId) {
  return Object.values(state.cart)
    .filter((item) => item.dishId === dishId)
    .reduce((sum, item) => sum + item.qty, 0);
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function load(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
