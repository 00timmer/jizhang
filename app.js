/* ============================================================
   极简记账 - app.js
   完整应用逻辑，使用 localStorage 持久化数据
   ============================================================ */

(function () {
  'use strict';

  // ============================================================
  // 常量与默认数据
  // ============================================================

  const STORAGE_KEY = 'jizhang_data';
  const SESSION_VIEW_KEY = 'jizhang_last_view';

  const DEFAULT_CATEGORIES = [
    { id: 1, name: '餐饮', icon: '🍚', color: '#FF6B6B', type: 'expense', sortOrder: 0, isDefault: true, isDeleted: false },
    { id: 2, name: '交通', icon: '🚗', color: '#4ECDC4', type: 'expense', sortOrder: 1, isDefault: true, isDeleted: false },
    { id: 3, name: '购物', icon: '🛒', color: '#FFE66D', type: 'expense', sortOrder: 2, isDefault: true, isDeleted: false },
    { id: 4, name: '娱乐', icon: '🎮', color: '#A78BFA', type: 'expense', sortOrder: 3, isDefault: true, isDeleted: false },
    { id: 5, name: '住房', icon: '🏠', color: '#F97316', type: 'expense', sortOrder: 4, isDefault: true, isDeleted: false },
    { id: 6, name: '医疗', icon: '💊', color: '#22D3EE', type: 'expense', sortOrder: 5, isDefault: true, isDeleted: false },
    { id: 7, name: '教育', icon: '📚', color: '#34D399', type: 'expense', sortOrder: 6, isDefault: true, isDeleted: false },
    { id: 8, name: '其他', icon: '📌', color: '#94A3B8', type: 'expense', sortOrder: 7, isDefault: true, isDeleted: false },
    { id: 9, name: '工资', icon: '💰', color: '#F59E0B', type: 'income', sortOrder: 0, isDefault: true, isDeleted: false },
    { id: 10, name: '兼职', icon: '💼', color: '#8B5CF6', type: 'income', sortOrder: 1, isDefault: true, isDeleted: false },
    { id: 11, name: '理财', icon: '📈', color: '#10B981', type: 'income', sortOrder: 2, isDefault: true, isDeleted: false },
    { id: 12, name: '其他', icon: '📌', color: '#94A3B8', type: 'income', sortOrder: 3, isDefault: true, isDeleted: false }
  ];

  const DEFAULT_ACCOUNTS = [
    { id: 1, name: '现金', type: 'cash', icon: '💵', sortOrder: 0, isDefault: true, includeInTotal: true },
    { id: 2, name: '银行卡', type: 'bank', icon: '🏦', sortOrder: 1, isDefault: false, includeInTotal: true },
    { id: 3, name: '信用卡', type: 'credit', icon: '💳', sortOrder: 2, isDefault: false, includeInTotal: true },
    { id: 4, name: '微信', type: 'ewallet', icon: '💬', sortOrder: 3, isDefault: false, includeInTotal: true },
    { id: 5, name: '支付宝', type: 'ewallet', icon: '💙', sortOrder: 4, isDefault: false, includeInTotal: true }
  ];

  const DEFAULT_SETTINGS = {
    currency: 'CNY',
    currencySymbol: '¥',
    reminderEnabled: true,
    reminderTime: '21:00'
  };

  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  // ============================================================
  // 应用状态
  // ============================================================

  let data = null; // 全局数据对象

  let state = {
    currentView: 'record',
    record: {
      amount: '',
      type: 'expense',
      categoryId: null,
      accountId: null,
      note: '',
      date: formatDate(new Date())
    },
    billsMonth: new Date(),
    statsMonth: new Date(),
    billsFilter: { categoryName: 'all', type: 'all' },
    editingTransactionId: null,
    editCategoryType: 'expense',
    editCategoryId: null,
    editAccountId: null,
    manageCategoryType: 'expense',
    modalCategoryType: 'expense' // 分类选择弹窗中的当前类型tab
  };

  // ============================================================
  // 工具函数
  // ============================================================

  function formatDate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatMonth(d) {
    return `${d.getFullYear()}年${d.getMonth() + 1}月`;
  }

  function formatMonthKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function formatAmount(num) {
    const sym = data.settings.currencySymbol || '¥';
    return sym + Number(num).toFixed(2);
  }

  function getWeekday(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return WEEKDAYS[d.getDay()];
  }

  function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
  }

  function vibrate() {
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
  }

  // ============================================================
  // 数据持久化
  // ============================================================

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('保存数据失败:', e);
    }
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // 合并默认值，防止字段缺失
        data = {
          transactions: parsed.transactions || [],
          categories: parsed.categories || JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
          accounts: parsed.accounts || JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS)),
          budgets: parsed.budgets || {},
          settings: Object.assign({}, DEFAULT_SETTINGS, parsed.settings || {})
        };
      } else {
        data = {
          transactions: [],
          categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
          accounts: JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS)),
          budgets: {},
          settings: Object.assign({}, DEFAULT_SETTINGS)
        };
        saveData();
      }
    } catch (e) {
      console.error('加载数据失败:', e);
      data = {
        transactions: [],
        categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
        accounts: JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS)),
        budgets: {},
        settings: Object.assign({}, DEFAULT_SETTINGS)
      };
    }
  }

  // ============================================================
  // Toast 提示
  // ============================================================

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 1800);
  }

  // ============================================================
  // 确认对话框
  // ============================================================

  let confirmCallback = null;
  function showConfirm(title, msg, onYes) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = msg;
    confirmCallback = onYes;
    const dialog = document.getElementById('modal-confirm');
    dialog.classList.add('show');
  }

  function hideConfirm() {
    document.getElementById('modal-confirm').classList.remove('show');
    confirmCallback = null;
  }

  // ============================================================
  // 弹窗管理
  // ============================================================

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('show');
    // 强制回流以触发动画
    void el.offsetHeight;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('show');
  }

  // ============================================================
  // 导航切换
  // ============================================================

  function switchView(view) {
    state.currentView = view;
    sessionStorage.setItem(SESSION_VIEW_KEY, view);

    const views = ['record', 'bills', 'stats', 'settings'];
    views.forEach(function (v) {
      const el = document.getElementById('view-' + v);
      if (v === view) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    // 导航高亮
    document.getElementById('nav-bills').classList.toggle('active', view === 'bills');
    document.getElementById('nav-stats').classList.toggle('active', view === 'stats');
    document.getElementById('nav-settings').classList.toggle('active', view === 'settings');

    // 切换到对应页面时刷新
    if (view === 'bills') renderBills();
    if (view === 'stats') renderStats();
    if (view === 'settings') renderSettings();
    if (view === 'record') renderRecord();
  }

  // ============================================================
  // 连续打卡天数
  // ============================================================

  function getStreak() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let streak = 0;
    let checkDate = new Date(today);

    while (true) {
      const dateStr = formatDate(checkDate);
      const hasTransaction = data.transactions.some(function (t) {
        return t.date === dateStr;
      });
      if (hasTransaction) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function hasTodayTransaction() {
    const today = formatDate(new Date());
    return data.transactions.some(function (t) {
      return t.date === today;
    });
  }

  // ============================================================
  // 智能分类推荐
  // ============================================================

  function getSmartCategory(type) {
    const hour = new Date().getHours();
    // 餐饮时段优先推荐餐饮
    if (type === 'expense') {
      if ((hour >= 6 && hour < 9) || (hour >= 11 && hour < 13) || (hour >= 17 && hour < 19)) {
        const dining = data.categories.find(function (c) {
          return c.name === '餐饮' && c.type === 'expense' && !c.isDeleted;
        });
        if (dining) return dining.id;
      }
    }
    return null;
  }

  function getRecentCategories(type, limit) {
    limit = limit || 4;
    // 获取该类型最近使用的分类ID
    const typeTxns = data.transactions
      .filter(function (t) { return t.type === type; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });

    const seen = {};
    const recentIds = [];
    for (var i = 0; i < typeTxns.length && recentIds.length < limit; i++) {
      var cid = typeTxns[i].categoryId;
      if (!seen[cid]) {
        // 确保分类未删除
        var cat = data.categories.find(function (c) { return c.id === cid && !c.isDeleted; });
        if (cat) {
          seen[cid] = true;
          recentIds.push(cid);
        }
      }
    }

    // 如果不够，用默认分类补充
    if (recentIds.length < limit) {
      var defaults = data.categories
        .filter(function (c) { return c.type === type && !c.isDeleted; })
        .sort(function (a, b) { return a.sortOrder - b.sortOrder; });
      for (var j = 0; j < defaults.length && recentIds.length < limit; j++) {
        if (!seen[defaults[j].id]) {
          seen[defaults[j].id] = true;
          recentIds.push(defaults[j].id);
        }
      }
    }

    // 智能推荐：将时段分类放到第一位
    var smartId = getSmartCategory(type);
    if (smartId && !seen[smartId]) {
      recentIds.unshift(smartId);
      if (recentIds.length > limit) recentIds.pop();
    } else if (smartId) {
      // 已在列表中，移到第一位
      var idx = recentIds.indexOf(smartId);
      if (idx > 0) {
        recentIds.splice(idx, 1);
        recentIds.unshift(smartId);
      }
    }

    return recentIds;
  }

  // 智能备注推荐
  function getSmartNote() {
    var hour = new Date().getHours();
    // 仅当分类是餐饮时触发
    var cat = data.categories.find(function (c) { return c.id === state.record.categoryId; });
    if (!cat || cat.name !== '餐饮') return null;
    if (hour >= 6 && hour < 9) return '早餐';
    if (hour >= 11 && hour < 13) return '午餐';
    if (hour >= 17 && hour < 19) return '晚餐';
    return null;
  }

  // ============================================================
  // 获取默认账户
  // ============================================================

  function getDefaultAccountId() {
    // 优先取最近使用的
    if (data.transactions.length > 0) {
      var lastTxn = data.transactions.slice().sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      })[0];
      return lastTxn.accountId;
    }
    var defAcct = data.accounts.find(function (a) { return a.isDefault; });
    return defAcct ? defAcct.id : data.accounts[0].id;
  }

  function getCategoryById(id) {
    return data.categories.find(function (c) { return c.id === id; });
  }

  function getAccountById(id) {
    return data.accounts.find(function (a) { return a.id === id; });
  }

  // ============================================================
  // 记账页渲染
  // ============================================================

  function renderRecord() {
    // 连续打卡
    var streak = getStreak();
    document.getElementById('streak-count').textContent = streak;
    document.getElementById('today-status').textContent =
      hasTodayTransaction() ? '今日已记账 ✓' : '今日未记账';

    // 金额显示
    renderAmountDisplay();

    // 类型切换
    var expBtn = document.getElementById('type-expense');
    var incBtn = document.getElementById('type-income');
    if (state.record.type === 'expense') {
      expBtn.classList.add('active', 'expense-active');
      expBtn.classList.remove('income-active');
      incBtn.classList.remove('active', 'income-active', 'expense-active');
    } else {
      incBtn.classList.add('active', 'income-active');
      incBtn.classList.remove('expense-active');
      expBtn.classList.remove('active', 'expense-active', 'income-active');
    }

    // 常用分类
    renderRecentCategories();

    // 账户
    renderCurrentAccount();

    // 快捷备注
    renderQuickNotes();
  }

  function renderAmountDisplay() {
    var sym = data.settings.currencySymbol || '¥';
    var amt = state.record.amount;
    var display = amt === '' ? sym + '0' : sym + amt;
    document.getElementById('amount-display').textContent = display;
  }

  function renderRecentCategories() {
    var container = document.getElementById('recent-categories');
    var ids = getRecentCategories(state.record.type, 4);
    var html = '';

    ids.forEach(function (catId) {
      var cat = getCategoryById(catId);
      if (!cat) return;
      var isActive = state.record.categoryId === catId;
      html += '<div class="category-pill' + (isActive ? ' active' : '') +
        '" data-cat-id="' + catId + '">' +
        '<span class="cat-icon">' + cat.icon + '</span>' +
        '<span>' + cat.name + '</span></div>';
    });

    // "更多"按钮
    html += '<div class="category-pill category-pill-more" id="btn-more-categories">更多</div>';
    container.innerHTML = html;

    // 如果还没选择分类，默认选第一个
    if (!state.record.categoryId && ids.length > 0) {
      state.record.categoryId = ids[0];
      renderRecentCategories();
      // 智能备注
      applySmartNote();
      return;
    }

    // 绑定事件
    container.querySelectorAll('.category-pill[data-cat-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        state.record.categoryId = parseInt(el.dataset.catId);
        renderRecentCategories();
        applySmartNote();
      });
    });

    var moreBtn = document.getElementById('btn-more-categories');
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        openCategoryPickerModal();
      });
    }
  }

  function applySmartNote() {
    var note = getSmartNote();
    if (note && state.record.note === '') {
      state.record.note = note;
      document.getElementById('note-input').value = note;
      // 同步快捷标签高亮
      renderQuickNotes();
    }
  }

  function renderCurrentAccount() {
    if (!state.record.accountId) {
      state.record.accountId = getDefaultAccountId();
    }
    var acct = getAccountById(state.record.accountId);
    var el = document.getElementById('current-account');
    if (acct) {
      el.textContent = acct.icon + ' ' + acct.name;
    }
  }

  function renderQuickNotes() {
    var tags = document.querySelectorAll('#quick-notes .quick-tag');
    tags.forEach(function (tag) {
      var noteVal = tag.dataset.note;
      tag.classList.toggle('active', state.record.note === noteVal);
    });
  }

  // ============================================================
  // 键盘输入处理
  // ============================================================

  function handleKeypad(key) {
    var amt = state.record.amount;

    if (key >= '0' && key <= '9') {
      // 数字输入
      if (amt === '0') {
        // 替换前导零（除非接下来是小数点）
        amt = key;
      } else {
        // 检查小数位限制
        var dotIndex = amt.indexOf('.');
        if (dotIndex >= 0 && amt.length - dotIndex > 2) return;
        // 检查最大值
        if (amt.replace('.', '').length >= 8) return;
        amt += key;
      }
      // 限制最大金额
      if (parseFloat(amt) > 999999.99) return;
      state.record.amount = amt;

    } else if (key === '.') {
      if (amt.indexOf('.') >= 0) return; // 已有小数点
      if (amt === '') amt = '0';
      amt += '.';
      state.record.amount = amt;

    } else if (key === 'backspace') {
      if (amt.length > 0) {
        amt = amt.slice(0, -1);
      }
      state.record.amount = amt;

    } else if (key === 'date') {
      openDatePickerModal();
      return;

    } else if (key === 'confirm') {
      confirmRecord();
      return;
    }

    renderAmountDisplay();
  }

  // ============================================================
  // 确认记账
  // ============================================================

  function confirmRecord() {
    var amtStr = state.record.amount;
    var amt = parseFloat(amtStr);
    if (!amt || amt <= 0) {
      showToast('请输入金额');
      return;
    }

    if (!state.record.categoryId) {
      showToast('请选择分类');
      return;
    }

    var now = new Date().toISOString();
    var txn = {
      id: generateId(),
      amount: Math.round(amt * 100) / 100,
      type: state.record.type,
      categoryId: state.record.categoryId,
      accountId: state.record.accountId || getDefaultAccountId(),
      note: state.record.note,
      date: state.record.date,
      createdAt: now,
      updatedAt: now
    };

    data.transactions.push(txn);
    saveData();

    // 成功反馈
    vibrate();
    var amountEl = document.getElementById('amount-display');
    amountEl.classList.add('fly-in');
    setTimeout(function () { amountEl.classList.remove('fly-in'); }, 400);
    showToast('记录成功');

    // 重置表单
    resetRecordForm();
    renderRecord();
  }

  function resetRecordForm() {
    state.record.amount = '';
    state.record.note = '';
    state.record.date = formatDate(new Date());
    // 保留类型和分类，方便连续记账
    // 但重置分类选中（让智能推荐生效）
    state.record.categoryId = null;
    document.getElementById('note-input').value = '';
  }

  // ============================================================
  // 分类选择弹窗
  // ============================================================

  function openCategoryPickerModal() {
    state.modalCategoryType = state.record.type;
    renderCategoryPickerModal();
    openModal('modal-categories');
  }

  function renderCategoryPickerModal() {
    var type = state.modalCategoryType;
    var cats = data.categories
      .filter(function (c) { return c.type === type && !c.isDeleted; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder; });

    var grid = document.getElementById('modal-category-grid');
    var html = '';
    cats.forEach(function (cat) {
      var isActive = state.record.categoryId === cat.id && state.record.type === type;
      html += '<div class="category-grid-item' + (isActive ? ' active' : '') +
        '" data-cat-id="' + cat.id + '" data-cat-type="' + type + '">' +
        '<div class="cg-icon" style="background:' + cat.color + '20">' + cat.icon + '</div>' +
        '<div class="cg-name">' + cat.name + '</div></div>';
    });
    grid.innerHTML = html;

    // 更新tab
    document.querySelectorAll('#modal-categories .modal-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.modalTab === type);
    });

    // 绑定点击
    grid.querySelectorAll('.category-grid-item').forEach(function (el) {
      el.addEventListener('click', function () {
        var catId = parseInt(el.dataset.catId);
        var catType = el.dataset.catType;
        state.record.type = catType;
        state.record.categoryId = catId;
        closeModal('modal-categories');
        renderRecord();
        applySmartNote();
      });
    });
  }

  // ============================================================
  // 账户选择弹窗
  // ============================================================

  function openAccountPickerModal() {
    renderAccountPickerModal();
    openModal('modal-accounts');
  }

  function renderAccountPickerModal() {
    var list = document.getElementById('modal-account-list');
    var html = '';
    data.accounts.forEach(function (acct) {
      var selected = state.record.accountId === acct.id;
      html += '<div class="account-list-item' + (selected ? ' selected' : '') +
        '" data-acct-id="' + acct.id + '">' +
        '<span class="al-icon">' + acct.icon + '</span>' +
        '<span class="al-name">' + acct.name + '</span>' +
        '<span class="al-check">✓</span></div>';
    });
    list.innerHTML = html;

    list.querySelectorAll('.account-list-item').forEach(function (el) {
      el.addEventListener('click', function () {
        state.record.accountId = parseInt(el.dataset.acctId);
        closeModal('modal-accounts');
        renderCurrentAccount();
      });
    });
  }

  // ============================================================
  // 日期选择弹窗
  // ============================================================

  function openDatePickerModal() {
    document.getElementById('date-picker-input').value = state.record.date;
    openModal('modal-date');
  }

  // ============================================================
  // 账单页渲染
  // ============================================================

  function renderBills() {
    var month = state.billsMonth;
    document.getElementById('bills-month-display').textContent = formatMonth(month);

    var monthKey = formatMonthKey(month);
    var year = month.getFullYear();
    var mon = month.getMonth();

    // 获取本月交易
    var allTxns = data.transactions.filter(function (t) {
      var d = new Date(t.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === mon;
    });

    // 计算汇总
    var totalExpense = 0, totalIncome = 0;
    allTxns.forEach(function (t) {
      if (t.type === 'expense') totalExpense += t.amount;
      else totalIncome += t.amount;
    });
    var balance = totalIncome - totalExpense;

    var sym = data.settings.currencySymbol || '¥';
    document.getElementById('bills-summary-expense').textContent = sym + totalExpense.toFixed(2);
    document.getElementById('bills-summary-income').textContent = sym + totalIncome.toFixed(2);
    document.getElementById('bills-summary-balance').textContent = sym + balance.toFixed(2);

    // 预算进度
    var budgetEl = document.getElementById('budget-progress');
    var budget = data.budgets[monthKey];
    if (budget && budget.limitAmount > 0) {
      budgetEl.classList.add('show');
      var pct = Math.min((totalExpense / budget.limitAmount) * 100, 100);
      var bar = document.getElementById('budget-progress-bar');
      bar.style.width = pct + '%';
      // 颜色
      bar.classList.remove('over-budget');
      if (pct >= 100) {
        bar.style.background = 'var(--expense)';
        bar.classList.add('over-budget');
      } else if (pct >= 80) {
        bar.style.background = 'var(--warning)';
      } else {
        bar.style.background = 'var(--accent)';
      }
      document.getElementById('budget-progress-text').textContent =
        '已用 ' + sym + totalExpense.toFixed(2) + ' / ' + sym + budget.limitAmount.toFixed(2);
    } else {
      budgetEl.classList.remove('show');
    }

    // 过滤
    var filtered = allTxns;
    if (state.billsFilter.type !== 'all') {
      filtered = filtered.filter(function (t) { return t.type === state.billsFilter.type; });
    }
    if (state.billsFilter.categoryName !== 'all') {
      filtered = filtered.filter(function (t) {
        var cat = getCategoryById(t.categoryId);
        return cat && cat.name === state.billsFilter.categoryName;
      });
    }

    // 更新筛选栏高亮
    renderBillsFilters();

    // 按日期分组（降序）
    var grouped = {};
    filtered.forEach(function (t) {
      if (!grouped[t.date]) grouped[t.date] = [];
      grouped[t.date].push(t);
    });
    var dates = Object.keys(grouped).sort().reverse();

    var listEl = document.getElementById('bills-list');
    if (dates.length === 0) {
      listEl.innerHTML = '<div class="empty-state">' +
        '<div class="empty-icon">📋</div>' +
        '<div class="empty-text">暂无记录</div></div>';
      return;
    }

    var html = '';
    dates.forEach(function (dateStr) {
      var dayTxns = grouped[dateStr].sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      var dayExpense = 0, dayIncome = 0;
      dayTxns.forEach(function (t) {
        if (t.type === 'expense') dayExpense += t.amount;
        else dayIncome += t.amount;
      });
      var subtotal = '';
      if (dayExpense > 0) subtotal += '支出 ' + sym + dayExpense.toFixed(2);
      if (dayIncome > 0) subtotal += (subtotal ? '  ' : '') + '收入 ' + sym + dayIncome.toFixed(2);

      var dateDisplay = dateStr.substring(5).replace('-', '/') + ' ' + getWeekday(dateStr);
      // 今天
      if (dateStr === formatDate(new Date())) dateDisplay = '今天 ' + getWeekday(dateStr);

      html += '<div class="bill-date-group">';
      html += '<div class="bill-date-header"><span class="date-text">' + dateDisplay +
        '</span><span class="date-subtotal">' + subtotal + '</span></div>';

      dayTxns.forEach(function (t) {
        var cat = getCategoryById(t.categoryId) || { icon: '📌', name: '未知', color: '#94A3B8' };
        var amtClass = t.type === 'expense' ? 'expense' : 'income';
        var amtPrefix = t.type === 'expense' ? '-' : '+';

        html += '<div class="bill-item-wrapper" data-txn-id="' + t.id + '">';
        html += '<div class="swipe-actions">';
        html += '<button class="btn-edit" data-txn-id="' + t.id + '">编辑</button>';
        html += '<button class="btn-delete" data-txn-id="' + t.id + '">删除</button>';
        html += '</div>';
        html += '<div class="bill-item">';
        html += '<div class="cat-circle" style="background:' + cat.color + '20">' + cat.icon + '</div>';
        html += '<div class="bill-info">';
        html += '<div class="bill-cat-name">' + cat.name + '</div>';
        if (t.note) html += '<div class="bill-note">' + t.note + '</div>';
        html += '</div>';
        html += '<div class="bill-amount ' + amtClass + '">' + amtPrefix + sym + t.amount.toFixed(2) + '</div>';
        html += '</div></div>';
      });

      html += '</div>';
    });

    listEl.innerHTML = html;

    // 绑定滑动事件
    bindSwipeEvents();
  }

  function renderBillsFilters() {
    // 分类筛选
    document.querySelectorAll('#bills-filter-category .filter-pill').forEach(function (pill) {
      pill.classList.toggle('active', pill.dataset.cat === state.billsFilter.categoryName);
    });
    // 类型筛选
    document.querySelectorAll('#bills-filter-type .filter-pill').forEach(function (pill) {
      pill.classList.toggle('active', pill.dataset.type === state.billsFilter.type);
    });
  }

  // ============================================================
  // 滑动删除/编辑
  // ============================================================

  function bindSwipeEvents() {
    var wrappers = document.querySelectorAll('#bills-list .bill-item-wrapper');
    wrappers.forEach(function (wrapper) {
      var item = wrapper.querySelector('.bill-item');
      var startX = 0, currentX = 0, swiped = false;

      function onStart(e) {
        var touch = e.touches ? e.touches[0] : e;
        startX = touch.clientX;
        currentX = startX;
        item.style.transition = 'none';
      }

      function onMove(e) {
        if (!startX) return;
        var touch = e.touches ? e.touches[0] : e;
        currentX = touch.clientX;
        var diff = currentX - startX;
        if (swiped) diff -= 130;
        // 仅允许左滑
        diff = Math.min(0, Math.max(-130, diff));
        item.style.transform = 'translateX(' + diff + 'px)';
      }

      function onEnd() {
        item.style.transition = 'transform 0.25s ease';
        var diff = currentX - startX;
        if (swiped) diff -= 130;
        if (diff < -50) {
          // 展开
          item.style.transform = 'translateX(-130px)';
          item.classList.add('swiped');
          swiped = true;
        } else {
          // 收回
          item.style.transform = 'translateX(0)';
          item.classList.remove('swiped');
          swiped = false;
        }
        startX = 0;
      }

      item.addEventListener('touchstart', onStart, { passive: true });
      item.addEventListener('touchmove', onMove, { passive: true });
      item.addEventListener('touchend', onEnd);
      item.addEventListener('mousedown', onStart);
      item.addEventListener('mousemove', onMove);
      item.addEventListener('mouseup', onEnd);
      item.addEventListener('mouseleave', onEnd);

      // 编辑按钮
      var editBtn = wrapper.querySelector('.btn-edit');
      if (editBtn) {
        editBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          openEditModal(parseInt(editBtn.dataset.txnId));
        });
      }
      // 删除按钮
      var deleteBtn = wrapper.querySelector('.btn-delete');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var txnId = parseInt(deleteBtn.dataset.txnId);
          showConfirm('删除记录', '确定要删除这条记录吗？', function () {
            data.transactions = data.transactions.filter(function (t) { return t.id !== txnId; });
            saveData();
            renderBills();
            showToast('已删除');
          });
        });
      }
    });
  }

  // ============================================================
  // 编辑交易弹窗
  // ============================================================

  function openEditModal(txnId) {
    var txn = data.transactions.find(function (t) { return t.id === txnId; });
    if (!txn) return;

    state.editingTransactionId = txnId;
    state.editCategoryType = txn.type;
    state.editCategoryId = txn.categoryId;
    state.editAccountId = txn.accountId;

    document.getElementById('edit-amount').value = txn.amount;
    document.getElementById('edit-type').textContent = txn.type === 'expense' ? '支出' : '收入';
    var cat = getCategoryById(txn.categoryId);
    document.getElementById('edit-category').textContent = cat ? cat.icon + ' ' + cat.name : '未知';
    var acct = getAccountById(txn.accountId);
    document.getElementById('edit-account').textContent = acct ? acct.icon + ' ' + acct.name : '未知';
    document.getElementById('edit-date').value = txn.date;
    document.getElementById('edit-note').value = txn.note || '';

    openModal('modal-edit');
  }

  function saveEditTransaction() {
    var txnId = state.editingTransactionId;
    var txn = data.transactions.find(function (t) { return t.id === txnId; });
    if (!txn) return;

    var newAmount = parseFloat(document.getElementById('edit-amount').value);
    if (!newAmount || newAmount <= 0) {
      showToast('请输入有效金额');
      return;
    }

    txn.amount = Math.round(newAmount * 100) / 100;
    txn.type = state.editCategoryType;
    txn.categoryId = state.editCategoryId;
    txn.accountId = state.editAccountId;
    txn.date = document.getElementById('edit-date').value;
    txn.note = document.getElementById('edit-note').value;
    txn.updatedAt = new Date().toISOString();

    saveData();
    closeModal('modal-edit');
    renderBills();
    showToast('已保存');
  }

  // ============================================================
  // 统计页渲染
  // ============================================================

  function renderStats() {
    var month = state.statsMonth;
    document.getElementById('stats-month-display').textContent = formatMonth(month);

    var year = month.getFullYear();
    var mon = month.getMonth();
    var sym = data.settings.currencySymbol || '¥';

    // 本月支出交易
    var monthTxns = data.transactions.filter(function (t) {
      var d = new Date(t.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === mon && t.type === 'expense';
    });

    var totalExpense = monthTxns.reduce(function (s, t) { return s + t.amount; }, 0);

    // 上月支出
    var lastMonth = new Date(year, mon - 1, 1);
    var lastMonthTxns = data.transactions.filter(function (t) {
      var d = new Date(t.date + 'T00:00:00');
      return d.getFullYear() === lastMonth.getFullYear() && d.getMonth() === lastMonth.getMonth() && t.type === 'expense';
    });
    var lastMonthTotal = lastMonthTxns.reduce(function (s, t) { return s + t.amount; }, 0);

    // 汇总卡片
    document.getElementById('stats-total-expense').textContent = sym + totalExpense.toFixed(2);

    var vsEl = document.getElementById('stats-vs-last-month');
    if (lastMonthTotal > 0) {
      var change = ((totalExpense - lastMonthTotal) / lastMonthTotal * 100).toFixed(1);
      if (totalExpense > lastMonthTotal) {
        vsEl.textContent = '对比上月 ↑' + Math.abs(change) + '%';
        vsEl.className = 'stat-sub up';
      } else if (totalExpense < lastMonthTotal) {
        vsEl.textContent = '对比上月 ↓' + Math.abs(change) + '%';
        vsEl.className = 'stat-sub down';
      } else {
        vsEl.textContent = '对比上月 持平';
        vsEl.className = 'stat-sub';
      }
    } else {
      vsEl.textContent = '对比上月 --';
      vsEl.className = 'stat-sub';
    }

    // 日均支出
    var today = new Date();
    var daysElapsed;
    if (year === today.getFullYear() && mon === today.getMonth()) {
      daysElapsed = today.getDate();
    } else {
      daysElapsed = new Date(year, mon + 1, 0).getDate();
    }
    var dailyAvg = daysElapsed > 0 ? totalExpense / daysElapsed : 0;
    document.getElementById('stats-daily-avg').textContent = sym + dailyAvg.toFixed(2);

    // 最大单笔
    var maxSingle = monthTxns.length > 0 ? Math.max.apply(null, monthTxns.map(function (t) { return t.amount; })) : 0;
    document.getElementById('stats-max-single').textContent = sym + maxSingle.toFixed(2);

    // 按分类聚合
    var categoryMap = {};
    monthTxns.forEach(function (t) {
      if (!categoryMap[t.categoryId]) categoryMap[t.categoryId] = 0;
      categoryMap[t.categoryId] += t.amount;
    });

    var pieData = [];
    Object.keys(categoryMap).forEach(function (catIdStr) {
      var catId = parseInt(catIdStr);
      var cat = getCategoryById(catId);
      pieData.push({
        label: cat ? cat.name : '未知',
        value: categoryMap[catId],
        color: cat ? cat.color : '#94A3B8',
        icon: cat ? cat.icon : '📌'
      });
    });
    pieData.sort(function (a, b) { return b.value - a.value; });

    // 饼图
    drawPieChart(document.getElementById('chart-pie'), pieData, totalExpense, sym);

    // 图例
    var legendEl = document.getElementById('stats-legend');
    var legendHtml = '';
    pieData.forEach(function (item) {
      var pct = totalExpense > 0 ? (item.value / totalExpense * 100).toFixed(1) : '0.0';
      legendHtml += '<div class="legend-item">' +
        '<div class="legend-dot" style="background:' + item.color + '"></div>' +
        '<span class="legend-name">' + item.icon + ' ' + item.label + '</span>' +
        '<span class="legend-amount">' + sym + item.value.toFixed(2) + '</span>' +
        '<span class="legend-pct">' + pct + '%</span></div>';
    });
    legendEl.innerHTML = legendHtml;

    // 每日趋势（折线图）
    var daysInMonth = new Date(year, mon + 1, 0).getDate();
    var dailyData = [];
    for (var d = 1; d <= daysInMonth; d++) {
      var dateStr = year + '-' + String(mon + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      var dayTotal = monthTxns
        .filter(function (t) { return t.date === dateStr; })
        .reduce(function (s, t) { return s + t.amount; }, 0);
      dailyData.push({ day: d, amount: dayTotal });
    }
    drawLineChart(document.getElementById('chart-line'), dailyData, sym);

    // 分类排行
    renderStatsRanking(pieData, sym);
  }

  function renderStatsRanking(pieData, sym) {
    var container = document.getElementById('stats-ranking');
    if (pieData.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-text">暂无数据</div></div>';
      return;
    }
    var maxVal = pieData[0].value;
    var html = '';
    pieData.forEach(function (item, idx) {
      var pct = maxVal > 0 ? (item.value / maxVal * 100) : 0;
      html += '<div class="ranking-item">' +
        '<div class="ranking-info"><span>' + item.icon + ' ' + item.label +
        '</span><span>' + sym + item.value.toFixed(2) + '</span></div>' +
        '<div class="ranking-bar"><div class="ranking-bar-fill" style="width:' + pct +
        '%;background:' + item.color + '"></div></div></div>';
    });
    container.innerHTML = html;
  }

  // ============================================================
  // Canvas 饼图
  // ============================================================

  function drawPieChart(canvas, pieData, total, sym) {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.parentElement.getBoundingClientRect();
    var size = Math.min(rect.width - 32, 300);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2;
    var cy = size / 2;
    var radius = size / 2 - 10;
    var innerRadius = radius * 0.55;

    if (pieData.length === 0 || total <= 0) {
      // 空状态
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#F0F0F0';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.fillStyle = '#999';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('暂无数据', cx, cy);
      return;
    }

    var startAngle = -Math.PI / 2;
    pieData.forEach(function (item) {
      var sliceAngle = (item.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = item.color;
      ctx.fill();
      startAngle += sliceAngle;
    });

    // 内圆（甜甜圈效果）
    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // 中心文字
    ctx.fillStyle = '#1A1A1A';
    ctx.font = 'bold ' + Math.round(size * 0.07) + 'px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym + total.toFixed(2), cx, cy - 6);
    ctx.fillStyle = '#999';
    ctx.font = Math.round(size * 0.04) + 'px -apple-system, sans-serif';
    ctx.fillText('总支出', cx, cy + 14);
  }

  // ============================================================
  // Canvas 折线图
  // ============================================================

  function drawLineChart(canvas, dailyData, sym) {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.parentElement.getBoundingClientRect();
    var width = rect.width - 32;
    var height = 180;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    var padding = { top: 20, right: 10, bottom: 30, left: 40 };
    var chartW = width - padding.left - padding.right;
    var chartH = height - padding.top - padding.bottom;

    var maxAmount = Math.max.apply(null, dailyData.map(function (d) { return d.amount; }));
    if (maxAmount <= 0) maxAmount = 100;
    // 留一些上方空间
    maxAmount = maxAmount * 1.1;

    var numDays = dailyData.length;
    var stepX = numDays > 1 ? chartW / (numDays - 1) : chartW;

    function getX(i) { return padding.left + i * stepX; }
    function getY(val) { return padding.top + chartH - (val / maxAmount * chartH); }

    // 网格线
    ctx.strokeStyle = '#F0F0F0';
    ctx.lineWidth = 1;
    var gridLines = 4;
    for (var g = 0; g <= gridLines; g++) {
      var gy = padding.top + (chartH / gridLines) * g;
      ctx.beginPath();
      ctx.moveTo(padding.left, gy);
      ctx.lineTo(padding.left + chartW, gy);
      ctx.stroke();

      // Y轴标签
      var yVal = maxAmount - (maxAmount / gridLines) * g;
      ctx.fillStyle = '#999';
      ctx.font = '10px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(yVal), padding.left - 5, gy);
    }

    // X轴标签（每隔几天显示一个）
    var labelStep = Math.ceil(numDays / 7);
    ctx.fillStyle = '#999';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var xi = 0; xi < numDays; xi += labelStep) {
      ctx.fillText(dailyData[xi].day, getX(xi), padding.top + chartH + 8);
    }
    // 最后一天
    if ((numDays - 1) % labelStep !== 0) {
      ctx.fillText(dailyData[numDays - 1].day, getX(numDays - 1), padding.top + chartH + 8);
    }

    // 检查是否有数据
    var hasData = dailyData.some(function (d) { return d.amount > 0; });
    if (!hasData) {
      ctx.fillStyle = '#999';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('暂无数据', width / 2, height / 2);
      return;
    }

    // 渐变填充
    var gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, 'rgba(74, 144, 217, 0.3)');
    gradient.addColorStop(1, 'rgba(74, 144, 217, 0.02)');

    ctx.beginPath();
    ctx.moveTo(getX(0), getY(dailyData[0].amount));
    for (var li = 1; li < numDays; li++) {
      ctx.lineTo(getX(li), getY(dailyData[li].amount));
    }
    // 闭合填充区域
    ctx.lineTo(getX(numDays - 1), padding.top + chartH);
    ctx.lineTo(getX(0), padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // 线条
    ctx.beginPath();
    ctx.moveTo(getX(0), getY(dailyData[0].amount));
    for (var lj = 1; lj < numDays; lj++) {
      ctx.lineTo(getX(lj), getY(dailyData[lj].amount));
    }
    ctx.strokeStyle = '#4A90D9';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // 数据点
    dailyData.forEach(function (d, i) {
      if (d.amount > 0) {
        ctx.beginPath();
        ctx.arc(getX(i), getY(d.amount), 3, 0, Math.PI * 2);
        ctx.fillStyle = '#4A90D9';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });
  }

  // ============================================================
  // 设置页渲染
  // ============================================================

  function renderSettings() {
    // 预算
    var monthKey = formatMonthKey(new Date());
    var budget = data.budgets[monthKey];
    var sym = data.settings.currencySymbol || '¥';
    document.getElementById('setting-budget-value').textContent =
      budget && budget.limitAmount > 0 ? sym + budget.limitAmount.toFixed(2) : '未设置';

    // 提醒
    var toggleEl = document.getElementById('setting-reminder-toggle');
    toggleEl.classList.toggle('on', data.settings.reminderEnabled);
    document.getElementById('setting-reminder-time').textContent = data.settings.reminderTime;

    // 货币
    document.getElementById('setting-currency-value').textContent = data.settings.currencySymbol;
  }

  // ============================================================
  // 分类管理弹窗
  // ============================================================

  function openManageCategoriesModal(type) {
    state.manageCategoryType = type;
    renderManageCategoriesModal();
    openModal('modal-manage-categories');
  }

  function renderManageCategoriesModal() {
    var type = state.manageCategoryType;
    var cats = data.categories
      .filter(function (c) { return c.type === type && !c.isDeleted; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder; });

    // 更新tab
    document.querySelectorAll('#modal-manage-categories .modal-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.manageTab === type);
    });

    var container = document.getElementById('manage-category-list');
    var html = '';
    cats.forEach(function (cat) {
      html += '<div class="manage-cat-item" data-cat-id="' + cat.id + '">' +
        '<span class="mc-icon">' + cat.icon + '</span>' +
        '<span class="mc-name">' + cat.name + '</span>' +
        '<span class="mc-actions">' +
        '<button class="edit-cat-btn" data-cat-id="' + cat.id + '" title="编辑">✏️</button>' +
        '<button class="delete-btn delete-cat-btn" data-cat-id="' + cat.id + '" title="删除">🗑️</button>' +
        '</span></div>';
    });
    html += '<div class="add-cat-btn" id="add-category-btn">+ 添加分类</div>';
    container.innerHTML = html;

    // 绑定事件
    container.querySelectorAll('.edit-cat-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var catId = parseInt(btn.dataset.catId);
        editCategoryPrompt(catId);
      });
    });

    container.querySelectorAll('.delete-cat-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var catId = parseInt(btn.dataset.catId);
        deleteCategoryConfirm(catId);
      });
    });

    var addBtn = document.getElementById('add-category-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        addCategoryPrompt();
      });
    }
  }

  function editCategoryPrompt(catId) {
    var cat = getCategoryById(catId);
    if (!cat) return;
    var newName = prompt('分类名称:', cat.name);
    if (newName === null) return;
    newName = newName.trim();
    if (!newName) { showToast('名称不能为空'); return; }

    var newIcon = prompt('图标 (表情符号):', cat.icon);
    if (newIcon === null) return;
    newIcon = newIcon.trim() || cat.icon;

    cat.name = newName;
    cat.icon = newIcon;
    saveData();
    renderManageCategoriesModal();
    showToast('已更新');
  }

  function deleteCategoryConfirm(catId) {
    var cat = getCategoryById(catId);
    if (!cat) return;

    // 检查是否有关联交易
    var hasTxns = data.transactions.some(function (t) { return t.categoryId === catId; });
    if (hasTxns && cat.isDefault) {
      showToast('该分类已有记录，无法删除');
      return;
    }

    showConfirm('删除分类', '确定要删除"' + cat.name + '"吗？', function () {
      cat.isDeleted = true;
      saveData();
      renderManageCategoriesModal();
      showToast('已删除');
    });
  }

  function addCategoryPrompt() {
    var name = prompt('分类名称:');
    if (name === null) return;
    name = name.trim();
    if (!name) { showToast('名称不能为空'); return; }

    var icon = prompt('图标 (表情符号):', '📌');
    if (icon === null) return;
    icon = icon.trim() || '📌';

    var colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#F97316', '#22D3EE', '#34D399', '#94A3B8'];
    var color = colors[Math.floor(Math.random() * colors.length)];

    var maxId = data.categories.reduce(function (max, c) { return Math.max(max, c.id); }, 0);
    var maxSort = data.categories
      .filter(function (c) { return c.type === state.manageCategoryType; })
      .reduce(function (max, c) { return Math.max(max, c.sortOrder); }, -1);

    data.categories.push({
      id: maxId + 1,
      name: name,
      icon: icon,
      color: color,
      type: state.manageCategoryType,
      sortOrder: maxSort + 1,
      isDefault: false,
      isDeleted: false
    });
    saveData();
    renderManageCategoriesModal();
    showToast('已添加');
  }

  // ============================================================
  // 账户管理弹窗
  // ============================================================

  function openManageAccountsModal() {
    renderManageAccountsModal();
    openModal('modal-manage-accounts');
  }

  function renderManageAccountsModal() {
    var container = document.getElementById('manage-account-list');
    var html = '';
    data.accounts.forEach(function (acct) {
      html += '<div class="manage-cat-item" data-acct-id="' + acct.id + '">' +
        '<span class="mc-icon">' + acct.icon + '</span>' +
        '<span class="mc-name">' + acct.name +
        (acct.isDefault ? ' <span style="color:var(--accent);font-size:12px">默认</span>' : '') +
        '</span>' +
        '<span class="mc-actions">' +
        '<button class="set-default-acct-btn" data-acct-id="' + acct.id + '" title="设为默认">⭐</button>' +
        '<button class="edit-acct-btn" data-acct-id="' + acct.id + '" title="编辑">✏️</button>' +
        '<button class="delete-btn delete-acct-btn" data-acct-id="' + acct.id + '" title="删除">🗑️</button>' +
        '</span></div>';
    });
    html += '<div class="add-cat-btn" id="add-account-btn">+ 添加账户</div>';
    container.innerHTML = html;

    container.querySelectorAll('.set-default-acct-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var acctId = parseInt(btn.dataset.acctId);
        data.accounts.forEach(function (a) { a.isDefault = a.id === acctId; });
        saveData();
        renderManageAccountsModal();
        showToast('已设为默认');
      });
    });

    container.querySelectorAll('.edit-acct-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var acctId = parseInt(btn.dataset.acctId);
        var acct = getAccountById(acctId);
        if (!acct) return;
        var newName = prompt('账户名称:', acct.name);
        if (newName === null) return;
        newName = newName.trim();
        if (!newName) { showToast('名称不能为空'); return; }
        acct.name = newName;
        saveData();
        renderManageAccountsModal();
        showToast('已更新');
      });
    });

    container.querySelectorAll('.delete-acct-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var acctId = parseInt(btn.dataset.acctId);
        if (data.accounts.length <= 1) {
          showToast('至少保留一个账户');
          return;
        }
        var acct = getAccountById(acctId);
        showConfirm('删除账户', '确定要删除"' + acct.name + '"吗？', function () {
          data.accounts = data.accounts.filter(function (a) { return a.id !== acctId; });
          // 如果删的是默认账户，把第一个设为默认
          if (acct.isDefault && data.accounts.length > 0) {
            data.accounts[0].isDefault = true;
          }
          saveData();
          renderManageAccountsModal();
          showToast('已删除');
        });
      });
    });

    var addBtn = document.getElementById('add-account-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var name = prompt('账户名称:');
        if (name === null) return;
        name = name.trim();
        if (!name) { showToast('名称不能为空'); return; }
        var icon = prompt('图标 (表情符号):', '💰');
        if (icon === null) return;
        icon = icon.trim() || '💰';
        var maxId = data.accounts.reduce(function (max, a) { return Math.max(max, a.id); }, 0);
        var maxSort = data.accounts.reduce(function (max, a) { return Math.max(max, a.sortOrder); }, -1);
        data.accounts.push({
          id: maxId + 1,
          name: name,
          type: 'other',
          icon: icon,
          sortOrder: maxSort + 1,
          isDefault: false,
          includeInTotal: true
        });
        saveData();
        renderManageAccountsModal();
        showToast('已添加');
      });
    }
  }

  // ============================================================
  // 预算弹窗
  // ============================================================

  function openBudgetModal() {
    var monthKey = formatMonthKey(new Date());
    var budget = data.budgets[monthKey];
    document.getElementById('budget-amount-input').value =
      budget && budget.limitAmount > 0 ? budget.limitAmount : '';
    openModal('modal-budget');
  }

  function saveBudget() {
    var val = parseFloat(document.getElementById('budget-amount-input').value);
    var monthKey = formatMonthKey(new Date());
    if (val && val > 0) {
      data.budgets[monthKey] = { limitAmount: Math.round(val * 100) / 100 };
    } else {
      delete data.budgets[monthKey];
    }
    saveData();
    closeModal('modal-budget');
    renderSettings();
    showToast('已保存');
  }

  // ============================================================
  // 导出数据
  // ============================================================

  function exportData() {
    if (data.transactions.length === 0) {
      showToast('暂无数据可导出');
      return;
    }

    var sym = data.settings.currencySymbol || '¥';
    var rows = [['日期', '类型', '分类', '金额', '账户', '备注']];
    data.transactions
      .slice()
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
      .forEach(function (t) {
        var cat = getCategoryById(t.categoryId);
        var acct = getAccountById(t.accountId);
        rows.push([
          t.date,
          t.type === 'expense' ? '支出' : '收入',
          cat ? cat.name : '未知',
          t.amount.toFixed(2),
          acct ? acct.name : '未知',
          t.note || ''
        ]);
      });

    // BOM for UTF-8 Excel compatibility
    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\n');

    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '记账数据_' + formatDate(new Date()) + '.csv';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('导出成功');
  }

  // ============================================================
  // 清除数据
  // ============================================================

  function clearAllData() {
    showConfirm('清除所有数据', '此操作不可恢复，确定要清除吗？', function () {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(SESSION_VIEW_KEY);
      location.reload();
    });
  }

  // ============================================================
  // 编辑弹窗内的分类/类型/账户切换
  // ============================================================

  function cycleEditType() {
    state.editCategoryType = state.editCategoryType === 'expense' ? 'income' : 'expense';
    document.getElementById('edit-type').textContent =
      state.editCategoryType === 'expense' ? '支出' : '收入';
    // 重置分类到该类型的第一个
    var firstCat = data.categories.find(function (c) {
      return c.type === state.editCategoryType && !c.isDeleted;
    });
    if (firstCat) {
      state.editCategoryId = firstCat.id;
      document.getElementById('edit-category').textContent = firstCat.icon + ' ' + firstCat.name;
    }
  }

  function cycleEditCategory() {
    var cats = data.categories
      .filter(function (c) { return c.type === state.editCategoryType && !c.isDeleted; })
      .sort(function (a, b) { return a.sortOrder - b.sortOrder; });
    if (cats.length === 0) return;
    var idx = cats.findIndex(function (c) { return c.id === state.editCategoryId; });
    idx = (idx + 1) % cats.length;
    state.editCategoryId = cats[idx].id;
    document.getElementById('edit-category').textContent = cats[idx].icon + ' ' + cats[idx].name;
  }

  function cycleEditAccount() {
    if (data.accounts.length === 0) return;
    var idx = data.accounts.findIndex(function (a) { return a.id === state.editAccountId; });
    idx = (idx + 1) % data.accounts.length;
    state.editAccountId = data.accounts[idx].id;
    document.getElementById('edit-account').textContent =
      data.accounts[idx].icon + ' ' + data.accounts[idx].name;
  }

  // ============================================================
  // 事件绑定
  // ============================================================

  function bindEvents() {
    // 导航
    document.getElementById('nav-bills').addEventListener('click', function () { switchView('bills'); });
    document.getElementById('nav-stats').addEventListener('click', function () { switchView('stats'); });
    document.getElementById('nav-settings').addEventListener('click', function () { switchView('settings'); });
    document.getElementById('fab-record').addEventListener('click', function () { switchView('record'); });

    // 类型切换
    document.getElementById('type-expense').addEventListener('click', function () {
      if (state.record.type === 'expense') return;
      state.record.type = 'expense';
      state.record.categoryId = null;
      renderRecord();
    });
    document.getElementById('type-income').addEventListener('click', function () {
      if (state.record.type === 'income') return;
      state.record.type = 'income';
      state.record.categoryId = null;
      renderRecord();
    });

    // 账户选择
    document.getElementById('account-selector').addEventListener('click', function () {
      openAccountPickerModal();
    });

    // 快捷备注
    document.getElementById('quick-notes').addEventListener('click', function (e) {
      var tag = e.target.closest('.quick-tag');
      if (!tag) return;
      var noteVal = tag.dataset.note;
      if (state.record.note === noteVal) {
        // 取消选择
        state.record.note = '';
        document.getElementById('note-input').value = '';
      } else {
        state.record.note = noteVal;
        document.getElementById('note-input').value = noteVal;
      }
      renderQuickNotes();
    });

    // 备注输入
    document.getElementById('note-input').addEventListener('input', function (e) {
      state.record.note = e.target.value;
      renderQuickNotes();
    });

    // 防止 note-input 获得焦点时弹出系统键盘后被键盘挡住
    document.getElementById('note-input').addEventListener('focus', function () {
      // 让 record-body 滚动到底部
      var body = document.querySelector('.record-body');
      if (body) {
        setTimeout(function () { body.scrollTop = body.scrollHeight; }, 300);
      }
    });

    // 键盘按键 — 同时绑定 click 和 touchend，防止移动端不响应
    var keypadEl = document.getElementById('keypad');
    var keypadHandler = function (e) {
      var btn = e.target.closest('.key');
      if (!btn) return;
      var key = btn.dataset.key;
      if (key === undefined || key === '') return;
      e.preventDefault();
      handleKeypad(key);
    };
    keypadEl.addEventListener('click', keypadHandler);
    keypadEl.addEventListener('touchend', keypadHandler);

    // 账单月份导航
    document.getElementById('bills-month-prev').addEventListener('click', function () {
      state.billsMonth = new Date(state.billsMonth.getFullYear(), state.billsMonth.getMonth() - 1, 1);
      renderBills();
    });
    document.getElementById('bills-month-next').addEventListener('click', function () {
      state.billsMonth = new Date(state.billsMonth.getFullYear(), state.billsMonth.getMonth() + 1, 1);
      renderBills();
    });

    // 账单分类筛选
    document.getElementById('bills-filter-category').addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.billsFilter.categoryName = pill.dataset.cat;
      renderBills();
    });

    // 账单类型筛选
    document.getElementById('bills-filter-type').addEventListener('click', function (e) {
      var pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.billsFilter.type = pill.dataset.type;
      renderBills();
    });

    // 统计月份导航
    document.getElementById('stats-month-prev').addEventListener('click', function () {
      state.statsMonth = new Date(state.statsMonth.getFullYear(), state.statsMonth.getMonth() - 1, 1);
      renderStats();
    });
    document.getElementById('stats-month-next').addEventListener('click', function () {
      state.statsMonth = new Date(state.statsMonth.getFullYear(), state.statsMonth.getMonth() + 1, 1);
      renderStats();
    });

    // 分类选择弹窗tab切换
    document.querySelectorAll('#modal-categories .modal-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.modalCategoryType = tab.dataset.modalTab;
        renderCategoryPickerModal();
      });
    });

    // 日期选择确认
    document.getElementById('date-picker-confirm').addEventListener('click', function () {
      var val = document.getElementById('date-picker-input').value;
      if (val) {
        state.record.date = val;
      }
      closeModal('modal-date');
    });

    // 编辑弹窗
    document.getElementById('edit-type').addEventListener('click', cycleEditType);
    document.getElementById('edit-category').addEventListener('click', cycleEditCategory);
    document.getElementById('edit-account').addEventListener('click', cycleEditAccount);
    document.getElementById('edit-save').addEventListener('click', saveEditTransaction);
    document.getElementById('edit-cancel').addEventListener('click', function () {
      closeModal('modal-edit');
    });

    // 分类管理弹窗tab
    document.querySelectorAll('#modal-manage-categories .modal-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.manageCategoryType = tab.dataset.manageTab;
        renderManageCategoriesModal();
      });
    });

    // 设置页
    document.getElementById('setting-expense-categories').addEventListener('click', function () {
      openManageCategoriesModal('expense');
    });
    document.getElementById('setting-income-categories').addEventListener('click', function () {
      openManageCategoriesModal('income');
    });
    document.getElementById('setting-manage-accounts').addEventListener('click', function () {
      openManageAccountsModal();
    });
    document.getElementById('setting-budget').addEventListener('click', function () {
      openBudgetModal();
    });

    // 预算保存
    document.getElementById('budget-save').addEventListener('click', saveBudget);
    document.getElementById('budget-cancel').addEventListener('click', function () {
      closeModal('modal-budget');
    });

    // 提醒开关
    document.getElementById('setting-reminder-toggle').addEventListener('click', function () {
      data.settings.reminderEnabled = !data.settings.reminderEnabled;
      saveData();
      renderSettings();

      // 请求通知权限
      if (data.settings.reminderEnabled && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
    });

    // 提醒时间
    document.getElementById('setting-reminder-time').addEventListener('click', function () {
      var newTime = prompt('提醒时间 (HH:MM):', data.settings.reminderTime);
      if (newTime === null) return;
      newTime = newTime.trim();
      if (/^\d{1,2}:\d{2}$/.test(newTime)) {
        data.settings.reminderTime = newTime;
        saveData();
        renderSettings();
        showToast('已保存');
      } else {
        showToast('格式无效，请输入 HH:MM');
      }
    });

    // 货币符号
    document.getElementById('setting-currency-value').addEventListener('click', function () {
      var newSym = prompt('货币符号:', data.settings.currencySymbol);
      if (newSym === null) return;
      newSym = newSym.trim();
      if (newSym) {
        data.settings.currencySymbol = newSym;
        saveData();
        renderSettings();
        showToast('已保存');
      }
    });

    // 导出
    document.getElementById('setting-export').addEventListener('click', exportData);

    // 清除
    document.getElementById('setting-clear-data').addEventListener('click', clearAllData);

    // 确认对话框
    document.getElementById('confirm-yes').addEventListener('click', function () {
      if (typeof confirmCallback === 'function') confirmCallback();
      hideConfirm();
    });
    document.getElementById('confirm-no').addEventListener('click', hideConfirm);

    // 弹窗关闭按钮
    document.querySelectorAll('.modal-close').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var modalId = btn.dataset.close;
        if (modalId) closeModal(modalId);
      });
    });

    // 点击弹窗遮罩关闭
    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
          overlay.classList.remove('show');
        }
      });
    });

    // 窗口 resize 时重绘图表
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state.currentView === 'stats') renderStats();
      }, 200);
    });
  }

  // ============================================================
  // 账号同步模块
  // ============================================================

  var AUTH_KEY = 'jizhang_auth'; // { token, username, server }
  var isLoginMode = true; // true=登录, false=注册

  function getAuth() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { return null; }
  }
  function setAuth(auth) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  }
  function clearAuth() {
    localStorage.removeItem(AUTH_KEY);
  }

  function renderAccountUI() {
    var auth = getAuth();
    var loggedOut = document.getElementById('account-logged-out');
    var loggedIn = document.getElementById('account-logged-in');
    if (!loggedOut || !loggedIn) return;

    if (auth && auth.token) {
      loggedOut.style.display = 'none';
      loggedIn.style.display = 'block';
      document.getElementById('setting-username').textContent = auth.username;
      var serverEl = document.getElementById('setting-server-value');
      if (serverEl) serverEl.textContent = auth.server || '未设置';
    } else {
      loggedOut.style.display = 'block';
      loggedIn.style.display = 'none';
      var serverEl = document.getElementById('setting-server-value');
      var savedServer = localStorage.getItem('jizhang_server') || '未设置';
      if (serverEl) serverEl.textContent = savedServer;
    }
  }

  function openLoginModal() {
    isLoginMode = true;
    document.getElementById('login-modal-title').textContent = '登录';
    document.getElementById('login-submit').textContent = '登录';
    document.getElementById('login-switch-text').textContent = '没有账号？';
    document.getElementById('login-switch-link').textContent = '注册';
    document.getElementById('login-error').textContent = '';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    // 预填服务器地址
    var savedServer = localStorage.getItem('jizhang_server') || '';
    document.getElementById('login-server').value = savedServer;
    openModal('modal-login');
  }

  function toggleLoginMode(e) {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    document.getElementById('login-error').textContent = '';
    if (isLoginMode) {
      document.getElementById('login-modal-title').textContent = '登录';
      document.getElementById('login-submit').textContent = '登录';
      document.getElementById('login-switch-text').textContent = '没有账号？';
      document.getElementById('login-switch-link').textContent = '注册';
    } else {
      document.getElementById('login-modal-title').textContent = '注册';
      document.getElementById('login-submit').textContent = '注册';
      document.getElementById('login-switch-text').textContent = '已有账号？';
      document.getElementById('login-switch-link').textContent = '登录';
    }
  }

  function submitLogin() {
    var server = document.getElementById('login-server').value.trim();
    var username = document.getElementById('login-username').value.trim();
    var password = document.getElementById('login-password').value;
    var errorEl = document.getElementById('login-error');
    var btn = document.getElementById('login-submit');

    if (!server) { errorEl.textContent = '请输入服务器地址'; return; }
    if (!username) { errorEl.textContent = '请输入用户名'; return; }
    if (!password) { errorEl.textContent = '请输入密码'; return; }

    // 去掉末尾斜杠
    server = server.replace(/\/+$/, '');
    localStorage.setItem('jizhang_server', server);

    var endpoint = isLoginMode ? '/api/login' : '/api/register';
    btn.disabled = true;
    btn.textContent = '请稍候...';
    errorEl.textContent = '';

    fetch(server + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    })
    .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
    .then(function (result) {
      btn.disabled = false;
      btn.textContent = isLoginMode ? '登录' : '注册';
      if (!result.ok) {
        errorEl.textContent = result.data.error || '操作失败';
        return;
      }
      setAuth({ token: result.data.token, username: result.data.username, server: server });
      closeModal('modal-login');
      renderAccountUI();
      showToast((isLoginMode ? '登录' : '注册') + '成功');
      // 登录后自动同步
      syncData();
    })
    .catch(function (err) {
      btn.disabled = false;
      btn.textContent = isLoginMode ? '登录' : '注册';
      errorEl.textContent = '无法连接服务器，请检查地址和网络';
    });
  }

  function syncData() {
    var auth = getAuth();
    if (!auth || !auth.token || !auth.server) {
      showToast('请先登录');
      return;
    }

    var syncStatusEl = document.getElementById('setting-sync-status');
    if (syncStatusEl) syncStatusEl.textContent = '同步中...';

    fetch(auth.server + '/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + auth.token
      },
      body: JSON.stringify({ data: data })
    })
    .then(function (res) {
      if (res.status === 401) {
        clearAuth();
        renderAccountUI();
        showToast('登录已过期，请重新登录');
        throw new Error('unauthorized');
      }
      return res.json();
    })
    .then(function (result) {
      if (result.data) {
        // 用服务器合并后的数据替换本地数据
        data.transactions = result.data.transactions || data.transactions;
        data.categories = result.data.categories || data.categories;
        data.accounts = result.data.accounts || data.accounts;
        data.budgets = result.data.budgets || data.budgets;
        if (result.data.settings) data.settings = result.data.settings;
        saveData();
        // 刷新当前视图
        switchView(state.currentView);
      }
      if (syncStatusEl) syncStatusEl.textContent = '同步完成';
      showToast('数据同步成功');
      setTimeout(function () {
        if (syncStatusEl) syncStatusEl.textContent = '点击同步';
      }, 3000);
    })
    .catch(function (err) {
      if (err.message !== 'unauthorized') {
        if (syncStatusEl) syncStatusEl.textContent = '同步失败';
        showToast('同步失败，请检查网络');
        setTimeout(function () {
          if (syncStatusEl) syncStatusEl.textContent = '点击同步';
        }, 3000);
      }
    });
  }

  function logoutAccount() {
    showConfirm('退出登录', '退出后数据仍保留在本地，但不再同步。', function () {
      clearAuth();
      renderAccountUI();
      showToast('已退出登录');
    });
  }

  function openServerSetting() {
    var current = localStorage.getItem('jizhang_server') || '';
    var input = prompt('输入服务器地址\n例如: http://192.168.1.100:3210', current);
    if (input !== null) {
      input = input.trim().replace(/\/+$/, '');
      localStorage.setItem('jizhang_server', input || '');
      renderAccountUI();
    }
  }

  function bindAccountEvents() {
    var loginBtn = document.getElementById('setting-login');
    if (loginBtn) loginBtn.addEventListener('click', openLoginModal);

    var serverBtn = document.getElementById('setting-server');
    if (serverBtn) serverBtn.addEventListener('click', openServerSetting);

    var syncBtn = document.getElementById('setting-sync');
    if (syncBtn) syncBtn.addEventListener('click', syncData);

    var logoutBtn = document.getElementById('setting-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', logoutAccount);

    var submitBtn = document.getElementById('login-submit');
    if (submitBtn) submitBtn.addEventListener('click', submitLogin);

    var switchLink = document.getElementById('login-switch-link');
    if (switchLink) switchLink.addEventListener('click', toggleLoginMode);

    // 回车提交
    var pwdInput = document.getElementById('login-password');
    if (pwdInput) {
      pwdInput.addEventListener('keyup', function (e) {
        if (e.key === 'Enter') submitLogin();
      });
    }
  }

  // ============================================================
  // 初始化
  // ============================================================

  function init() {
    loadData();

    // 恢复上次视图
    var lastView = sessionStorage.getItem(SESSION_VIEW_KEY);
    if (lastView && ['record', 'bills', 'stats', 'settings'].indexOf(lastView) >= 0) {
      state.currentView = lastView;
    }

    // 初始化记账表单
    state.record.date = formatDate(new Date());
    state.record.accountId = getDefaultAccountId();

    bindEvents();
    bindAccountEvents();
    renderAccountUI();
    switchView(state.currentView);
  }

  // ============================================================
  // ANDROID BACK BUTTON / GESTURE
  // ============================================================

  function handleBack() {
    // 1. Close confirm dialog first
    var confirmEl = document.getElementById('modal-confirm');
    if (confirmEl && confirmEl.classList.contains('show')) {
      hideConfirm();
      return true;
    }
    // 2. Close any open modal overlay
    var modal = document.querySelector('.modal-overlay.show');
    if (modal) {
      modal.classList.remove('show');
      return true;
    }
    // 3. Navigate back to record (main) view if on another tab
    if (state.currentView !== 'record') {
      switchView('record');
      return true;
    }
    // 4. On main screen with nothing open — do nothing (don't exit)
    return false;
  }

  // Method 1: Capacitor native back button
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', function() {
        handleBack();
        // Never exit app — just ignore if nothing to go back to
      });
    }
  } catch(e) {}

  // Method 2: Browser popstate fallback (for Android WebView edge swipe)
  (function() {
    var _depth = 0;
    function pushState() { _depth++; history.pushState({d:_depth}, ''); }
    history.replaceState({d:0}, '');
    pushState();
    window.addEventListener('popstate', function() {
      handleBack();
      pushState();
    });
  })();

  // ============================================================
  // 给 AI 助手用的接口（ai-app.js 调用）：只读汇总 + 批量记账 + 撤销
  // ============================================================
  window.JZ = {
    today: function () { return formatDate(new Date()); },
    categories: function (type) {
      return data.categories.filter(function (c) { return !c.isDeleted && c.type === type; }).map(function (c) { return c.name; });
    },
    addMany: function (items) {
      var now = new Date().toISOString(), added = [];
      items.forEach(function (it) {
        var amt = Math.round(parseFloat(it.amount) * 100) / 100;
        if (!(amt > 0)) return;
        var type = it.type === 'income' ? 'income' : 'expense';
        var cat = data.categories.find(function (c) { return !c.isDeleted && c.type === type && c.name === it.category; }) ||
          data.categories.find(function (c) { return !c.isDeleted && c.type === type && c.name === '其他'; });
        if (!cat) return;
        var date = /^\d{4}-\d{2}-\d{2}$/.test(it.date || '') ? it.date : formatDate(new Date());
        var txn = { id: generateId() + added.length, amount: amt, type: type, categoryId: cat.id, accountId: getDefaultAccountId(),
          note: String(it.note || '').slice(0, 50), date: date, createdAt: now, updatedAt: now };
        data.transactions.push(txn);
        added.push({ id: txn.id, amount: amt, type: type, category: cat.icon + cat.name, note: txn.note, date: date });
      });
      saveData(); switchView(state.currentView);
      return added;
    },
    remove: function (ids) {
      data.transactions = data.transactions.filter(function (t) { return ids.indexOf(t.id) < 0; });
      saveData(); switchView(state.currentView);
    },
    summary: function () {
      var sym = data.settings.currencySymbol || '¥', now = new Date();
      function month(d) {
        var key = formatMonthKey(d), by = {}, inc = 0, exp = 0;
        data.transactions.forEach(function (t) {
          if (String(t.date).slice(0, 7) !== key) return;
          var c = getCategoryById(t.categoryId), n = c ? c.name : '其他';
          if (t.type === 'income') inc += t.amount; else { exp += t.amount; by[n] = (by[n] || 0) + t.amount; }
        });
        return formatMonth(d) + '：支出 ' + sym + exp.toFixed(2) + '，收入 ' + sym + inc.toFixed(2) + '\n  支出分类：' +
          (Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return k + ' ' + sym + by[k].toFixed(2); }).join('，') || '无');
      }
      var last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return '今天 ' + formatDate(now) + '\n' + month(now) + '\n' + month(last);
    }
  };

  // DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
