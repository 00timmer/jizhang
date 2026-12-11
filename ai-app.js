// 极简记账的 AI 助手：一句话记账 + 账单分析（共用组件见 ai.js）
(function () {
  var W = function () { return window.AIWidget; };
  function isEntry(q) { return /\d/.test(q) && !/[?？吗呢]|多少|怎么|哪|为什么|分析|比较|总结|建议/.test(q); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-jz-undo]');
    if (!b) return;
    window.JZ.remove(b.getAttribute('data-jz-undo').split(',').map(Number));
    b.outerHTML = '<span style="color:#999">已撤销</span>';
  });
  window.AI_APP = {
    app: 'jizhang', title: '记账助手', bottom: 84,
    placeholder: '一句话记账：午饭35，打车22，昨天工资8000',
    chips: [
      { label: '这个月钱花哪了', q: '这个月的钱主要花在哪？和上个月比怎么样？' },
      { label: '怎么省一点', q: '根据我这两个月的账单，哪里最容易省钱？给 3 条具体建议。' },
      { label: '一句话记账示例', q: '早餐12 地铁4 奶茶18' }
    ],
    context: function () { return window.JZ ? window.JZ.summary() : ''; },
    handle: function (q) {
      if (!isEntry(q) || !window.JZ) return null;
      var ctx = '今天 ' + JZ.today() + '\n支出分类: ' + JZ.categories('expense').join(',') + '\n收入分类: ' + JZ.categories('income').join(',');
      return W().ask('parse', q, ctx).then(function (a) {
        var list = W().parseJSON(a); if (!Array.isArray(list)) list = [list];
        var added = JZ.addMany(list);
        if (!added.length) return '没看出要记的金额，换个说法试试，比如“午饭35”。';
        return '已记 ' + added.length + ' 笔：<br>' + added.map(function (x) {
          return W().esc(x.date.slice(5) + ' ' + x.category + ' ' + (x.type === 'income' ? '+' : '-') + x.amount + (x.note ? '（' + x.note + '）' : ''));
        }).join('<br>') + '<br><button data-jz-undo="' + added.map(function (x) { return x.id; }).join(',') + '" style="margin-top:6px;border:1px solid #ccc;background:none;border-radius:8px;padding:3px 10px;cursor:pointer">撤销</button>';
      });
    }
  };
})();
